<?php

namespace App\Models\auth;

use App\Code\Services\Plan;
use App\Models\Classrooms;
use App\Models\Documents;
use App\Models\Licenses;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\HasApiTokens;

class Users extends Authenticatable
{
    use HasApiTokens, Notifiable;

    public const STATUS_PASSIVE = 0;
    public const STATUS_ACTIVE = 1;
    public const TYPE_TEACHER = 1;
    public const TYPE_ADMIN = 2;
    // The one ability of an admin panel token. The panel has its own sign-in: its tokens do
    // nothing in the app, and the app's tokens do nothing in the panel.
    public const PANEL = 'panel';

    protected $table = 'users';
    public $timestamps = false;

    protected $casts = [
        'status' => 'int',
        'type_id' => 'int',
        'password' => 'hashed',
        'classes_version' => 'int',
        'create_user_id' => 'int',
        'update_user_id' => 'int',
        'pro_until' => 'datetime',
        'pro_requested_date' => 'datetime',
        'last_login_date' => 'datetime',
        'last_seen_date' => 'datetime',
        'approve_date' => 'datetime',
        'create_date' => 'datetime',
        'update_date' => 'datetime',
    ];

    protected $hidden = ['password'];

    // type_id and status are left out on purpose: they are never set from a request.
    protected $fillable = ['name', 'email', 'password', 'langcode', 'plan', 'pro_until', 'create_date', 'create_ip'];

    public static function add(string $email, string $password, string $name, string $langcode): self
    {
        $user = new self([
            'email' => $email,
            'password' => $password,
            'name' => mb_substr(trim($name), 0, 80) ?: null,
            'langcode' => mb_substr($langcode, 0, 8) ?: 'en',
            'plan' => 'free',
            'create_date' => now(),
            'create_ip' => request()->ip(),
        ]);
        $user->status = self::STATUS_ACTIVE;
        $user->type_id = self::TYPE_TEACHER;
        $user->save();

        return $user;
    }

    // The one way a plan changes: the licence that was running is closed and, for Pro, a new
    // one is written. $source says who gave it: admin, hook or console.
    public function setPlan(string $plan, ?\DateTimeInterface $until, string $source, ?int $by = null, ?string $note = null): void
    {
        DB::transaction(function () use ($plan, $until, $source, $by, $note) {
            $this->licenses()->where('status', 1)->where(fn ($q) => $q->whereNull('end_date')->orWhere('end_date', '>', now()))
                ->update(['status' => 0, 'cancel_date' => now(), 'cancel_user_id' => $by]);
            $this->plan = $plan;
            $this->pro_until = $plan === 'pro' ? $until : null;
            $this->update_date = now();
            $this->update_user_id = $by;
            $this->save();
            if ($plan === 'pro') {
                $this->addLicense($source, $until, $by, $note);
            }
        });
    }

    // A bought or shared licence, beside whatever else is running: closing one later must not
    // take the others with it.
    public function grant(string $source, ?\DateTimeInterface $until, ?int $by = null, ?string $note = null): Licenses
    {
        return DB::transaction(function () use ($source, $until, $by, $note) {
            // Pro from before there were licences gets one, so that it is not lost.
            if ($this->isPro() && !$this->runningLicenses()->exists()) {
                $this->addLicense('admin', $this->pro_until, $by);
            }
            $license = $this->addLicense($source, $until, $by, $note);
            $this->refreshPlan($by);

            return $license;
        });
    }

    // Closes one licence; the account stays Pro while another one is running.
    public function revoke(Licenses $license, ?int $by = null): void
    {
        DB::transaction(function () use ($license, $by) {
            $license->forceFill(['status' => 0, 'cancel_date' => now(), 'cancel_user_id' => $by])->save();
            $this->refreshPlan($by);
        });
    }

    private function runningLicenses(): HasMany
    {
        return $this->licenses()->where('status', 1)->where(fn ($q) => $q->whereNull('end_date')->orWhere('end_date', '>', now()));
    }

    private function addLicense(string $source, ?\DateTimeInterface $until, ?int $by, ?string $note = null): Licenses
    {
        return $this->licenses()->create([
            'license_key' => Licenses::newKey(),
            'source' => $source,
            'start_date' => now(),
            'end_date' => $until,
            'status' => 1,
            'create_user_id' => $by,
            'create_date' => now(),
        // Only a licence given by hand has a reason.
        ] + ($note === null ? [] : ['note' => $note]));
    }

    // The account's plan follows the licences that are running.
    public function refreshPlan(?int $by): void
    {
        $running = $this->runningLicenses()->get();
        $this->plan = $running->isEmpty() ? 'free' : 'pro';
        $this->pro_until = $running->isEmpty() || $running->contains(fn (Licenses $l) => $l->end_date === null)
            ? null : $running->max('end_date');
        $this->update_date = now();
        $this->update_user_id = $by;
        $this->save();
    }

    public function licenses(): HasMany
    {
        return $this->hasMany(Licenses::class, 'user_id');
    }

    // The account and everything stored for it (documents and classes go by cascade).
    public function erase(): void
    {
        $this->tokens()->delete();
        DB::table('password_reset_tokens')->where('email', $this->email)->delete();
        Storage::disk('local')->deleteDirectory($this->avatarFolder());
        $this->delete();
    }

    // The profile picture is one file under avatars/<user>/. Its random name is what lets an
    // <img> ask for it without the token, and a new picture gets a new address.
    public function avatarFolder(): string
    {
        return "avatars/{$this->id}";
    }

    public function avatarUrl(): ?string
    {
        $file = Storage::disk('local')->files($this->avatarFolder())[0] ?? null;

        return $file === null ? null : "/avatar/{$this->id}/" . basename($file);
    }

    public function documents(): HasMany
    {
        return $this->hasMany(Documents::class, 'user_id');
    }

    // The teacher's classes, in the order the teacher keeps them.
    public function classrooms(): HasMany
    {
        return $this->hasMany(Classrooms::class, 'user_id')->orderBy('position');
    }

    // Whether this request came with an admin panel token.
    public function onPanel(): bool
    {
        return ($this->currentAccessToken()?->abilities ?? null) === [self::PANEL];
    }

    public function isAdmin(): bool
    {
        return (int) $this->type_id === self::TYPE_ADMIN;
    }

    // Pro counts while it has no end date or the end date is still ahead.
    public function isPro(): bool
    {
        return $this->plan === 'pro' && ($this->pro_until === null || $this->pro_until->isFuture());
    }

    public function planName(): string
    {
        return $this->isPro() ? 'pro' : 'free';
    }

    // The rules in force, from config/plans.php: Pro's for everyone while the plan is not enforced.
    public function planRules(): array
    {
        return config('plans.' . (Plan::full($this) ? 'pro' : 'free'));
    }

    // What the site needs to know about this account.
    public function toApi(): array
    {
        $rules = $this->planRules();

        return [
            'id' => $this->id,
            'email' => $this->email,
            'name' => $this->name,
            'avatar' => $this->avatarUrl(),
            'locale' => $this->langcode,
            'created_at' => $this->create_date?->toIso8601String(),
            'plan' => $this->planName(),
            'pro_until' => $this->isPro() ? $this->pro_until?->toIso8601String() : null,
            // Whether saving, pairing and several devices are open to this account now.
            'full' => Plan::full($this),
            'features' => $rules['features'],
            'limits' => $rules['limits'],
            'sync_keys' => $rules['sync_keys'],
            'is_admin' => $this->isAdmin(),
            'pro_requested' => !$this->isPro() && $this->pro_requested_date !== null,
        ];
    }
}
