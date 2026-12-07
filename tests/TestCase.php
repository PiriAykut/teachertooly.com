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

    // The tables are made before the transaction of the test begins: in MySQL, creating a table
    // saves whatever is open, and the first test's rows would stay behind.
    protected function setUpTraits()
    {
        // Checked first: nothing may touch the database without the prefix.
        if (config('database.connections.' . config('database.default') . '.prefix') !== 'test_') {
            $this->fail('Tests run only on the test_ tables: DB_PREFIX must be test_.');
        }
        if (!self::$migrated) {
            $this->artisan('migrate', ['--force' => true])->run();
            self::$migrated = true;
        }

        return parent::setUpTraits();
    }
}
