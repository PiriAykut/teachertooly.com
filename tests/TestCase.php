<?php

namespace Tests;

use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    // There is one database. The tests use only the tables that start with test_ (phpunit.xml),
    // made once by migrate, and every test is undone when it ends. migrate:fresh (what
    // RefreshDatabase runs) would drop the real tables too, so it is never used here.
    use DatabaseTransactions;

    private static bool $migrated = false;

    protected function setUp(): void
    {
        parent::setUp();

        if (config('database.connections.' . config('database.default') . '.prefix') !== 'test_') {
            $this->fail('Tests run only on the test_ tables: DB_PREFIX must be test_.');
        }
        if (!self::$migrated) {
            $this->artisan('migrate', ['--force' => true]);
            self::$migrated = true;
        }
    }
}
