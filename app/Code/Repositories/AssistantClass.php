<?php

namespace App\Code\Repositories;

use Anthropic\Core\Exceptions\APIConnectionException;
use Anthropic\Core\Exceptions\APIStatusException;
use Anthropic\Core\Exceptions\RateLimitException;
use App\Code\Services\Assistant;
use App\Code\Services\Visibility;
use App\Code\Tools\ResultClass;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Validator;

// Drafts from the AI assistant, for a signed-in teacher. Nothing that is asked or answered is
// stored or logged here.
class AssistantClass extends Base
{
    private function limit(): string
    {
        return 'assistant:' . $this->user()->id;
    }

    public function api_info(): ResultClass
    {
        return $this->ok(['ready' => Assistant::ready() && Visibility::tool('aiassistant'), 'left' => RateLimiter::remaining($this->limit(), (int) config('project.ai_daily'))]);
    }

    // {task, topic?, source?, level?, language, count?, types?, difficulty?, words?, minutes?, agreed}
    public function api_draft(): ResultClass
    {
        try {
            if (!Assistant::ready() || !Visibility::tool('aiassistant')) {
                return $this->fail('tool_off');
            }
            $fromSource = ['simplify', 'summary', 'translate'];
            $validator = Validator::make(request()->all(), [
                'task' => ['required', 'in:' . implode(',', Assistant::TASKS)],
                'topic' => ['nullable', 'string', 'max:500', 'required_without:source'],
                'source' => ['nullable', 'string', 'max:' . Assistant::MAX_SOURCE, 'required_if:task,' . implode(',', $fromSource)],
                'level' => ['nullable', 'string', 'max:40'],
                'language' => ['required', 'string', 'max:40'],
                'count' => ['nullable', 'integer', 'min:1', 'max:20'],
                'types' => ['nullable', 'array', 'max:10'],
                'types.*' => ['in:' . implode(',', Assistant::TYPES)],
                'difficulty' => ['nullable', 'in:easy,medium,hard'],
                'words' => ['nullable', 'integer', 'min:50', 'max:800'],
                'minutes' => ['nullable', 'integer', 'min:10', 'max:180'],
                // The teacher has read that this text goes to an outside service.
                'agreed' => ['required', 'accepted'],
            ]);
            if ($validator->fails()) {
                return $this->fail('bad_request');
            }
            $input = $validator->validated();
            if (!RateLimiter::attempt($this->limit(), (int) config('project.ai_daily'), fn () => true, 86400)) {
                return $this->fail('limit');
            }
            $draft = Assistant::draft($input['task'], [
                'topic' => $input['topic'] ?? '', 'source' => $input['source'] ?? '', 'level' => $input['level'] ?? '', 'language' => $input['language'],
                'count' => (int) ($input['count'] ?? 5), 'types' => $input['types'] ?? ['choice'], 'difficulty' => $input['difficulty'] ?? 'medium',
                'words' => (int) ($input['words'] ?? 200), 'minutes' => (int) ($input['minutes'] ?? 40),
            ]);

            return $draft ? $this->ok($draft + ['left' => RateLimiter::remaining($this->limit(), (int) config('project.ai_daily'))]) : $this->fail('no_draft');
        } catch (RateLimitException | APIConnectionException) {
            return $this->fail('busy');
        } catch (APIStatusException $e) {
            // The status tells what is wrong with the key or the service; what was asked is not logged.
            report(new \RuntimeException("The AI service answered {$e->status}."));

            return $this->fail('busy');
        } catch (\Throwable $th) {
            return $this->error($th, 'AssistantClass->api_draft');
        }
    }
}
