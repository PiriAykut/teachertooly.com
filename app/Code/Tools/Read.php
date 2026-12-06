<?php

namespace App\Code\Tools;

class Read
{
    // A value from the request; strings come trimmed. Values are never rewritten.
    public static function get(string $name, $default = null)
    {
        $value = request()->input($name);
        if (is_string($value)) {
            $value = trim($value);
        }

        return $value === null || $value === '' ? $default : $value;
    }

    public static function has(string $name): bool
    {
        return request()->has($name);
    }

    // Not trimmed here: passwords and synced contents.
    public static function raw(string $name): string
    {
        $value = request()->input($name);

        return is_string($value) ? $value : '';
    }

    public static function email(): string
    {
        return mb_strtolower(trim(self::raw('email')));
    }
}
