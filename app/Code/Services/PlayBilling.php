<?php

namespace App\Code\Services;

use App\Models\Licenses;
use App\Models\StorePurchases;
use App\Models\auth\Users;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

// Pro bought as a Google Play subscription. The app sends the purchase token; the answer of
// Google's own API, never the app's word, decides what the account gets. Each purchase keeps
// one licence (source "play") whose end follows the subscription's.
class PlayBilling
{
    private const API = 'https://androidpublisher.googleapis.com/androidpublisher/v3';

    // The states in which Play lets the subscriber use what was bought: a cancelled one still
    // runs until its end, a payment in trouble gets a period of grace.
    public const ENTITLED = ['SUBSCRIPTION_STATE_ACTIVE', 'SUBSCRIPTION_STATE_CANCELED', 'SUBSCRIPTION_STATE_IN_GRACE_PERIOD'];

    public static function configured(): bool
    {
        return (string) config('project.play_service_account') !== '' && is_file((string) config('project.play_service_account'));
    }

    // The subscriptions that may be sold (their ids in Play Console).
    public static function products(): array
    {
        return array_values(array_filter(array_map('trim', explode(',', (string) config('project.play_products')))));
    }

    // What the app gives Play with a purchase, so a token cannot be claimed by another account.
    // Play allows 64 characters.
    public static function accountId(Users $user): string
    {
        return hash_hmac('sha256', (string) $user->id, (string) config('app.key'));
    }

    // What matters in Google's answer (purchases.subscriptionsv2).
    public static function interpret(array $data): array
    {
        $state = (string) ($data['subscriptionState'] ?? '');
        $line = collect($data['lineItems'] ?? [])->filter(fn ($item) => isset($item['expiryTime']))->sortByDesc('expiryTime')->first() ?? [];
        $expires = isset($line['expiryTime']) ? Carbon::parse($line['expiryTime'])->utc() : null;

        return [
            'state' => $state,
            'entitled' => in_array($state, self::ENTITLED, true) && $expires !== null && $expires->isFuture(),
            'expires' => $expires,
            'product' => $line['productId'] ?? null,
            'order' => $data['latestOrderId'] ?? null,
            'account' => $data['externalAccountIdentifiers']['obfuscatedExternalAccountId'] ?? null,
            'acknowledged' => ($data['acknowledgementState'] ?? '') === 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED',
        ];
    }

    public static function fetch(string $token): array
    {
        $answer = Http::withToken(self::accessToken())->acceptJson()->timeout(10)
            ->get(self::API . '/applications/' . config('project.play_package') . '/purchases/subscriptionsv2/tokens/' . rawurlencode($token));
        // Google does not know this token.
        if (in_array($answer->status(), [400, 404, 410], true)) {
            throw new \DomainException('invalid_purchase');
        }
        $answer->throw();

        return $answer->json() ?? [];
    }

    // Play wants a purchase acknowledged within three days, or it is refunded.
    public static function acknowledge(string $product, string $token): void
    {
        Http::withToken(self::accessToken())->timeout(10)->withBody('{}', 'application/json')
            ->post(self::API . '/applications/' . config('project.play_package') . "/purchases/subscriptions/{$product}/tokens/" . rawurlencode($token) . ':acknowledge')
            ->throw();
    }

    // Puts the purchase on the account and its licence in step with it: opened or lengthened
    // while the subscription is in force, closed when it is not.
    public static function apply(Users $user, string $token, array $purchase): StorePurchases
    {
        return DB::transaction(function () use ($user, $token, $purchase) {
            $hash = hash('sha256', $token);
            $row = StorePurchases::where('token_hash', $hash)->lockForUpdate()->first();
            if ($row && (int) $row->user_id !== (int) $user->id) {
                throw new \DomainException('purchase_taken');
            }
            $row ??= new StorePurchases(['user_id' => $user->id, 'platform' => 'play', 'token_hash' => $hash, 'token' => $token, 'create_date' => now()]);
            $row->fill(['product_id' => $purchase['product'], 'state' => $purchase['state'], 'order_id' => $purchase['order'], 'expires_at' => $purchase['expires'], 'update_date' => now()]);
            $license = $row->license_id ? Licenses::find($row->license_id) : null;
            if ($purchase['entitled']) {
                if (!$license) {
                    $row->license_id = $user->grant('play', $purchase['expires'])->id;
                } elseif ($license->status !== 1 || $license->end_date?->ne($purchase['expires'])) {
                    $license->forceFill(['status' => 1, 'cancel_date' => null, 'end_date' => $purchase['expires']])->save();
                    $user->refreshPlan(null);
                }
            } elseif ($license && $license->status === 1) {
                $user->revoke($license);
            }
            $row->save();

            return $row;
        });
    }

    // Google's token for the service account, kept most of its hour.
    private static function accessToken(): string
    {
        return Cache::remember('play-billing-token', 3000, function () {
            $account = json_decode((string) file_get_contents((string) config('project.play_service_account')), true, flags: JSON_THROW_ON_ERROR);
            $b64 = fn (string $text) => rtrim(strtr(base64_encode($text), '+/', '-_'), '=');
            $head = $b64(json_encode(['alg' => 'RS256', 'typ' => 'JWT']));
            $body = $b64(json_encode([
                'iss' => $account['client_email'], 'scope' => 'https://www.googleapis.com/auth/androidpublisher',
                'aud' => 'https://oauth2.googleapis.com/token', 'iat' => time(), 'exp' => time() + 3300,
            ]));
            openssl_sign("{$head}.{$body}", $signature, $account['private_key'], OPENSSL_ALGO_SHA256);
            $answer = Http::asForm()->timeout(10)->post('https://oauth2.googleapis.com/token', [
                'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer', 'assertion' => "{$head}.{$body}." . $b64($signature),
            ])->throw();

            return (string) $answer->json('access_token');
        });
    }
}
