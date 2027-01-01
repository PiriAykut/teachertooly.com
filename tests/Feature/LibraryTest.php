<?php

namespace Tests\Feature;

use App\Code\Services\Assistant;
use App\Models\auth\Users;
use GuzzleHttp\Client as Guzzle;
use GuzzleHttp\Handler\MockHandler;
use GuzzleHttp\HandlerStack;
use GuzzleHttp\Middleware;
use GuzzleHttp\Psr7\Response;
use Tests\TestCase;

// The material library and the AI assistant.
class LibraryTest extends TestCase
{
    private array $material = ['tool' => 'quiz', 'title' => 'Kesirler', 'data' => ['questions' => []], 'visibility' => 'private'];

    protected function tearDown(): void
    {
        Assistant::$http = null;
        parent::tearDown();
    }

    private function user(string $email, bool $admin = false): Users
    {
        $user = Users::add($email, 'gizli-sifre', '', 'tr');
        $user->type_id = $admin ? Users::TYPE_ADMIN : Users::TYPE_TEACHER;
        $user->save();

        return $user;
    }

    private function as(?Users $user, string $path, array $body = [])
    {
        $this->app['auth']->forgetGuards();
        $this->withHeaders(['Authorization' => '']);

        return ($user ? $this->withToken($user->createToken('test', str_starts_with($path, 'admin/') ? [Users::PANEL] : ['*'])->plainTextToken) : $this)->postJson("/api/$path", $body);
    }

    public function test_materials_are_private_until_shared_and_listed_after_a_look(): void
    {
        [$ayse, $can, $admin] = [$this->user('ayse@example.com'), $this->user('can@example.com'), $this->user('yonetici@example.com', true)];
        $this->as(null, 'library/save', $this->material)->assertJsonPath('message', 'login_required');
        $uid = $this->as($ayse, 'library/save', $this->material)->assertJsonPath('data.visibility', 'private')->json('data.uid');
        $this->as($can, 'library/get', ['uid' => $uid])->assertJsonPath('message', 'not_found');
        $this->as($can, 'library/save', ['uid' => $uid] + $this->material)->assertJsonPath('message', 'not_found');
        $this->as($can, 'library/delete', ['uid' => $uid]);
        $this->as($ayse, 'library/get', ['uid' => $uid])->assertJsonPath('status', true);

        // Sharing needs a word on whose work it is.
        $shared = ['uid' => $uid, 'visibility' => 'link'] + $this->material;
        $this->as($ayse, 'library/save', $shared)->assertJsonPath('message', 'bad_request');
        $this->as($ayse, 'library/save', $shared + ['rights' => true])->assertJsonPath('status', true);
        $this->as(null, 'library/get', ['uid' => $uid, 'copy' => 1])->assertJsonPath('data.title', 'Kesirler');
        $this->assertSame([], $this->as(null, 'library/list')->json('data.items'));

        $this->as($ayse, 'library/save', ['visibility' => 'public', 'rights' => true] + $shared)->assertJsonPath('data.review', 'waiting');
        $this->as(null, 'library/get', ['uid' => $uid])->assertJsonPath('message', 'not_found');
        $this->as($admin, 'admin/materials', ['state' => 'waiting'])->assertJsonPath('data.items.0.uid', $uid);
        $this->as($admin, 'admin/material_review', ['uid' => $uid, 'review' => 'approved'])->assertJsonPath('status', true);
        $this->as(null, 'library/list', ['query' => 'kesir'])->assertJsonPath('data.items.0.uid', $uid)->assertJsonPath('data.items.0.copies', 1)->assertJsonMissing(['email' => 'ayse@example.com']);
        $this->assertSame([], $this->as(null, 'library/list', ['query' => '100%'])->json('data.items'));

        $this->as(null, 'library/report', ['uid' => $uid, 'reason' => 'Yanlış bilgi'])->assertJsonPath('status', true);
        $this->as($admin, 'admin/materials', ['state' => 'reported'])->assertJsonPath('data.items.0.reports.0', 'Yanlış bilgi');
        // A change is looked at again.
        $this->as($ayse, 'library/save', ['title' => 'Yeni', 'visibility' => 'public', 'rights' => true] + $shared)->assertJsonPath('data.review', 'waiting');
        $this->assertSame([], $this->as(null, 'library/list')->json('data.items'));
    }

    /** @var array<int, array{request: \Psr\Http\Message\RequestInterface}> */
    private array $asked = [];

    private function service(array ...$answers): void
    {
        config(['project.ai_key' => 'test-anahtari', 'project.ai_daily' => 3]);
        $stack = HandlerStack::create(new MockHandler(array_map(fn (array $answer) => new Response($answer[0], ['Content-Type' => 'application/json'], json_encode($answer[1])), $answers)));
        $stack->push(Middleware::history($this->asked));
        Assistant::$http = new Guzzle(['handler' => $stack, 'http_errors' => false]);
    }

    private function answer(array $draft, string $stop = 'end_turn'): array
    {
        return [200, ['id' => 'msg_1', 'type' => 'message', 'role' => 'assistant', 'model' => 'claude-opus-5-6', 'content' => [['type' => 'text', 'text' => json_encode($draft), 'citations' => null]],
            'stop_reason' => $stop, 'stop_sequence' => null, 'usage' => ['input_tokens' => 1, 'output_tokens' => 1]]];
    }

    public function test_the_assistant_is_absent_without_a_key(): void
    {
        config(['project.ai_key' => null]);
        $this->postJson('/api/plans/visibility')->assertJsonPath('data.ai', false);
        $this->as($this->user('ayse@example.com'), 'assistant/draft', ['task' => 'questions', 'topic' => 'Su', 'language' => 'Türkçe', 'agreed' => true])->assertJsonPath('message', 'tool_off');
        $this->as(null, 'assistant/draft')->assertJsonPath('message', 'login_required');
    }

    public function test_drafts_are_checked_and_counted(): void
    {
        $question = ['text' => 'Su kaç derecede kaynar?', 'options' => [], 'correct' => [], 'answers' => [], 'explanation' => ''];
        $this->service(
            $this->answer(['title' => 'Su', 'questions' => [
                ['type' => 'number', 'answers' => ['100']] + $question,
                ['type' => 'choice', 'options' => ['50', '100'], 'correct' => [1]] + $question,
                // Can't be marked: no such option, no number.
                ['type' => 'choice', 'options' => ['50', '100'], 'correct' => [7]] + $question,
                ['type' => 'number', 'answers' => ['yüz']] + $question,
            ]]),
            $this->answer(['title' => 'x'], 'refusal'),
            [401, ['type' => 'error', 'error' => ['type' => 'authentication_error', 'message' => 'x']]],
        );
        $ayse = $this->user('ayse@example.com');
        $body = ['task' => 'questions', 'topic' => 'Su', 'language' => 'Türkçe', 'agreed' => true];
        $this->as($ayse, 'assistant/draft', ['agreed' => false] + $body)->assertJsonPath('message', 'bad_request');
        $this->as($ayse, 'assistant/draft', ['task' => 'summary'] + $body)->assertJsonPath('message', 'bad_request');
        $draft = $this->as($ayse, 'assistant/draft', $body)->assertJsonPath('status', true)->assertJsonPath('data.left', 2);
        $this->assertSame(['number', 'choice'], collect($draft->json('data.questions'))->pluck('type')->all());
        $this->as($ayse, 'assistant/draft', $body)->assertJsonPath('message', 'no_draft');
        $this->as($ayse, 'assistant/draft', $body)->assertJsonPath('message', 'busy');
        $this->as($ayse, 'assistant/draft', $body)->assertJsonPath('message', 'limit');
        $sent = (string) $this->asked[0]['request']->getBody();
        $this->assertStringNotContainsString('ayse@example.com', $sent);
        $this->assertSame('claude-opus-5-6', json_decode($sent, true)['model']);
        $this->assertSame('json_schema', json_decode($sent, true)['output_config']['format']['type']);
    }
}
