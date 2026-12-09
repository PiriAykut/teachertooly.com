<?php

namespace App\Code\Services;

use GeoIp2\Database\Reader;

// Where a request comes from and on what kind of device. No address is sent to an outside
// service. Country and city come, in this order, from the CDN's headers (when trusted),
// a local GeoLite2-City database, or, country only, the device's time zone.
class ClientOrigin
{
    public static function place(?string $ip, ?string $timezone): array
    {
        $place = ['country_code' => null, 'region' => null, 'city' => null, 'geo_source' => null];

        if (config('project.geo_headers')) {
            $country = strtoupper((string) request()->header('CF-IPCountry'));
            if (preg_match('/^[A-Z]{2}$/D', $country) && $country !== 'XX') {
                return [
                    'country_code' => $country,
                    'region' => mb_substr((string) request()->header('CF-Region'), 0, 80) ?: null,
                    'city' => mb_substr((string) request()->header('CF-IPCity'), 0, 80) ?: null,
                    'geo_source' => 'header',
                ];
            }
        }

        $database = config('project.geoip_database');
        if ($ip && $database && is_file($database) && class_exists(Reader::class)) {
            try {
                $record = (new Reader($database))->city($ip);

                return [
                    'country_code' => $record->country->isoCode,
                    'region' => $record->mostSpecificSubdivision->name,
                    'city' => $record->city->name,
                    'geo_source' => 'database',
                ];
            } catch (\Throwable) {
                // A local or unknown address.
            }
        }

        if ($timezone && in_array($timezone, timezone_identifiers_list(\DateTimeZone::ALL_WITH_BC), true)) {
            $location = (new \DateTimeZone($timezone))->getLocation();
            if ($location && preg_match('/^[A-Z]{2}$/D', $location['country_code'])) {
                $place['country_code'] = $location['country_code'];
                $place['geo_source'] = 'timezone';
            }
        }

        return $place;
    }

    // web, or the app's own user agent: "TeacherTooly (Android 15)", "TeacherTooly (iPhone 18)".
    public static function platform(?string $agent = null): string
    {
        $agent ??= (string) request()->userAgent();
        if (!str_starts_with($agent, 'TeacherTooly (')) {
            return 'web';
        }

        return preg_match('/^TeacherTooly \((iPhone|iPad|iOS)/', $agent) ? 'ios' : 'android';
    }

    public static function device(string $agent): array
    {
        $first = function (array $patterns) use ($agent) {
            foreach ($patterns as $name => $pattern) {
                if (preg_match($pattern, $agent)) {
                    return $name;
                }
            }

            return 'Other';
        };

        return [
            'device' => preg_match('/iPad|Tablet|Android(?!.*Mobile)/i', $agent) ? 'tablet' : (preg_match('/Mobi|iPhone/i', $agent) ? 'mobile' : 'desktop'),
            'browser' => $first(['Edge' => '/Edg/', 'Opera' => '/OPR|Opera/', 'Samsung' => '/SamsungBrowser/', 'Firefox' => '/Firefox|FxiOS/', 'Chrome' => '/Chrome|CriOS/', 'Safari' => '/Safari/']),
            'os' => $first(['Windows' => '/Windows/', 'Android' => '/Android/', 'iOS' => '/iPhone|iPad|iPod/', 'macOS' => '/Mac OS X/', 'ChromeOS' => '/CrOS/', 'Linux' => '/Linux/']),
        ];
    }
}
