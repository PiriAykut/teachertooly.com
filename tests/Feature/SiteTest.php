<?php

namespace Tests\Feature;

use Tests\TestCase;

class SiteTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
    }

    public function test_the_deploy_webhook_needs_the_secret(): void
    {
        config(['project.deploy_secret' => 'right-secret', 'project.deploy_command' => 'echo deployed']);
        $this->post('/noktaupdate')->assertForbidden();
        $this->post('/noktaupdate', ['token' => 'wrong'])->assertForbidden();
        $this->post('/noktaupdate', [], ['X-Deploy-Token' => 'wrong'])->assertForbidden();
        $this->post('/noktaupdate', ['token' => 'right-secret'])->assertOk()->assertSee('OK');
        $this->post('/noktaupdate', [], ['X-Deploy-Token' => 'right-secret'])->assertOk();

        config(['project.deploy_secret' => '']);
        $this->post('/noktaupdate', ['token' => ''])->assertForbidden();
    }

    public function test_the_app_page_carries_its_seo_tags(): void
    {
        $this->get('/')->assertOk()
            ->assertSee('<link rel="canonical" href="https://teachertooly.com/"', false)
            ->assertSee('application/ld+json', false)
            ->assertSee('/tools/name-picker', false)
            ->assertSee('data-contact', false)
            ->assertDontSee('id="root"', false);
        $this->get('/board')->assertOk()->assertSee('id="root"', false)
            ->assertSee('<link rel="canonical" href="https://teachertooly.com/board"', false);
        $this->get('/about?lang=tr')->assertRedirect('/?lang=tr');
        $this->get('/smartboard')->assertRedirect('/board');
        $this->get('/login')->assertOk()->assertSee('noindex', false);
        $this->get('/no-such-page')->assertNotFound()->assertSee('id="root"', false);
        $this->getJson('/api/no-such-address')->assertNotFound()->assertDontSee('id="root"', false);
    }

    public function test_tool_pages_and_the_sitemap(): void
    {
        $this->get('/tools')->assertOk()->assertSee('Name Picker');
        $this->get('/tools/name-picker')->assertOk()
            ->assertSee('href="/board?tool=randomnames"', false)
            ->assertSee('BreadcrumbList', false);
        $this->get('/tools/nothing')->assertNotFound();
        $this->get('/sitemap.xml')->assertOk()
            ->assertSee('<loc>https://teachertooly.com/tools/name-picker</loc>', false)
            ->assertSee('<loc>https://teachertooly.com/delete-account</loc>', false)
            ->assertDontSee('/login', false);

        // Every language's address is listed, and the file is well-formed XML.
        $xml = simplexml_load_string($this->get('/sitemap.xml')->getContent());
        $this->assertNotFalse($xml);
        $listed = [];
        foreach ($xml->url as $url) {
            $listed[] = (string) $url->loc;
        }
        $this->assertContains('https://teachertooly.com/?lang=tr', $listed);
        $this->assertContains('https://teachertooly.com/tools/name-picker?lang=ja', $listed);
        $this->assertNotContains('https://teachertooly.com/privacy?lang=tr', $listed);
        $this->assertSame($listed, array_unique($listed));
    }

    // The landing page is plain Blade in every language of the app.
    public function test_the_landing_page_is_plain_blade_and_translated(): void
    {
        $this->get('/')->assertOk()
            ->assertSee('<html lang="en" dir="ltr">', false)
            ->assertSee('Your second screen')
            ->assertSee('<link rel="alternate" hreflang="tr" href="https://teachertooly.com/?lang=tr">', false)
            ->assertDontSee('id="root"', false);
        $this->get('/?lang=tr')->assertSee('İkinci ekranınız')
            ->assertSee('<link rel="canonical" href="https://teachertooly.com/?lang=tr">', false);
        $this->get('/?lang=ar')->assertSee('dir="rtl"', false);
        $this->get('/?lang=zz')->assertSee('<html lang="en"', false);

        // No key is shown instead of its text, in any language.
        foreach (array_keys(json_decode(file_get_contents(resource_path('seo/landing.json')), true)['languages']) as $lang) {
            $html = $this->get("/?lang=$lang")->assertOk()->getContent();
            $this->assertDoesNotMatchRegularExpression('/>\s*(about|land|plans|updates|price|pro|tool|dock|acct|auth)\.[a-z0-9.\-]+\s*</i', $html, $lang);
        }
    }

    public function test_tool_pages_are_translated_and_keep_the_language(): void
    {
        $this->get('/tools?lang=tr')->assertOk()
            ->assertSee('<html lang="tr" dir="ltr">', false)
            ->assertSee('İsim Seçici')
            ->assertSee('href="/tools/name-picker?lang=tr"', false);
        $this->get('/tools/name-picker?lang=tr')->assertOk()
            ->assertSee('<link rel="canonical" href="https://teachertooly.com/tools/name-picker?lang=tr">', false)
            ->assertSee('hreflang="de" href="https://teachertooly.com/tools/name-picker?lang=de"', false)
            ->assertSee('İsim Seçici aracını aç');
        $this->get('/tools/name-picker?lang=ur')->assertSee('dir="rtl"', false);

        $data = json_decode(file_get_contents(resource_path('seo/landing.json')), true);
        $tools = json_decode(file_get_contents(resource_path('seo/tools.json')), true);
        // Every page in every language, with no key left where its text should be.
        foreach (array_keys($data['languages']) as $lang) {
            foreach (array_merge([''], array_map(fn ($tool) => '/' . $tool['slug'], array_merge(...array_column($tools, 'tools')))) as $path) {
                $html = $this->get("/tools$path?lang=$lang")->assertOk()->getContent();
                $this->assertDoesNotMatchRegularExpression('/(>|content=")\s*(about|tool|dock|seo)\.[a-zA-Z0-9.]+\s*[<"]/', $html, "$lang $path");
            }
        }
    }

    public function test_the_account_deletion_page_is_public(): void
    {
        $this->get('/delete-account')->assertOk()
            ->assertSee('TeacherTooly')->assertSee('Delete account')->assertSee('Hesabı sil')
            ->assertSee('mailto:' . config('seo.contact_email'), false);
    }
}
