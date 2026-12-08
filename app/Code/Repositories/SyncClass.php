<?php

namespace App\Code\Repositories;

use App\Code\Services\Plan;
use App\Code\Tools\Read;
use App\Code\Tools\ResultClass;
use App\Models\Documents;
use Illuminate\Support\Facades\DB;

// Keeping a teacher's things in step across devices. The site saves each thing under a key
// and sends the version it last saw; if another device saved in between, the answer is
// `conflict` with the newer copy, and the site decides what to keep.
class SyncClass extends Base
{
    private const KEY = '/^[a-z0-9][a-z0-9._-]{0,63}$/D';

    // Every document's key and version, without contents.
    public function api_list(): ResultClass
    {
        try {
            $documents = $this->user()->documents()->orderBy('key')->get();

            return $this->ok(['documents' => $documents->map->summary()->values()]);
        } catch (\Throwable $th) {
            return $this->error($th, 'SyncClass->api_list');
        }
    }

    // {key}
    public function api_get(): ResultClass
    {
        try {
            $document = $this->user()->documents()->where('key', (string) Read::get('key', ''))->first();

            return $document ? $this->ok(['document' => $document->toApi()]) : $this->fail('not_found');
        } catch (\Throwable $th) {
            return $this->error($th, 'SyncClass->api_get');
        }
    }

    // {key, data, encrypted?, base_version?}: base_version is 0 (or absent) for a new document.
    public function api_save(): ResultClass
    {
        try {
            if (!Plan::full($this->user())) {
                return $this->fail('pro_required');
            }
            $user = $this->user();
            $rules = $user->planRules();
            $key = (string) Read::get('key', '');
            $data = Read::raw('data');
            $base = (int) Read::get('base_version', 0);
            $encrypted = filter_var(Read::get('encrypted', false), FILTER_VALIDATE_BOOLEAN);

            if (!preg_match(self::KEY, $key)) {
                return $this->fail('bad_key');
            }
            if (is_array($rules['sync_keys']) && !in_array($key, $rules['sync_keys'], true)) {
                return $this->fail('pro_required', ['plan' => $user->planName()]);
            }
            if ($data === '') {
                return $this->fail('bad_request');
            }
            if (strlen($data) > $rules['max_document_bytes']) {
                return $this->fail('too_large', ['max_bytes' => $rules['max_document_bytes']]);
            }

            return DB::transaction(function () use ($user, $rules, $key, $data, $base, $encrypted) {
                $document = Documents::where('user_id', $user->id)->where('key', $key)->lockForUpdate()->first();
                if (!$document) {
                    if ($user->documents()->count() >= $rules['max_documents']) {
                        return $this->fail('too_many', ['max_documents' => $rules['max_documents']]);
                    }
                    $document = $user->documents()->create([
                        'key' => $key, 'data' => $data, 'encrypted' => $encrypted, 'version' => 1,
                        'create_date' => now(), 'update_date' => now(),
                    ]);
                } elseif ($base !== $document->version) {
                    return $this->fail('conflict', ['document' => $document->toApi()]);
                } else {
                    $document->update(['data' => $data, 'encrypted' => $encrypted, 'version' => $document->version + 1, 'update_date' => now()]);
                }

                return $this->ok(['document' => $document->summary()]);
            });
        } catch (\Throwable $th) {
            return $this->error($th, 'SyncClass->api_save');
        }
    }

    // {key}
    public function api_delete(): ResultClass
    {
        try {
            $this->user()->documents()->where('key', (string) Read::get('key', ''))->delete();

            return $this->ok();
        } catch (\Throwable $th) {
            return $this->error($th, 'SyncClass->api_delete');
        }
    }
}
