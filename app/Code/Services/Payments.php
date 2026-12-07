<?php

namespace App\Code\Services;

use App\Code\Tools\Settings;

// The ways to pay and the bank account for transfers, as the admin set them.
// Card, Apple Pay and Google Pay have no provider yet: their orders wait like a transfer's.
// A provider's confirmation is to call OrderService::approve().
class Payments
{
    public const METHODS = ['apple_pay', 'google_pay', 'card', 'transfer'];
    public const BANK = ['bank_name', 'bank_holder', 'bank_iban', 'bank_note'];

    public static function enabled(): array
    {
        $saved = Settings::get('pay_methods');

        // Nothing saved yet: all of them. An empty choice is saved as "none".
        return $saved === null ? self::METHODS : array_values(array_intersect(self::METHODS, explode(',', $saved)));
    }

    public static function bank(): array
    {
        $bank = [];
        foreach (self::BANK as $name) {
            $bank[$name] = (string) Settings::get($name, '');
        }

        return $bank;
    }
}
