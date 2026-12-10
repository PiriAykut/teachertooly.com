<?php

namespace App\Code\Repositories;

use App\Code\Services\ClientTime;
use App\Code\Tools\Read;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Validator;

// The days an analysis is asked for ({from?, to?}), on the clock of whoever is looking.
// One day is drawn by the hour, up to three months by the day, more by month.
trait RangeTrait
{
    private function filtersValid(): bool
    {
        return Validator::make(request()->all(), [
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date'],
        ])->passes();
    }

    // The asked days, from the first moment to the last, as UTC times.
    private function range(): array
    {
        $zone = ClientTime::zone();

        return [
            Carbon::parse(Read::get('from', now($zone)->subDays(29)->toDateString()), $zone)->startOfDay()->utc(),
            Carbon::parse(Read::get('to', now($zone)->toDateString()), $zone)->endOfDay()->utc(),
        ];
    }

    // SQL for create_date on the reader's clock. The offsets come from PHP, so the database
    // needs no time zone tables, and summer time changes inside the span are kept.
    private function localDate(?array $span = null): string
    {
        [$from, $to] = $span ?? $this->range();
        $changes = (new \DateTimeZone(ClientTime::zone()))->getTransitions($from->getTimestamp(), max($from->getTimestamp(), $to->getTimestamp())) ?: [['offset' => 0]];
        $minutes = (string) intdiv($changes[0]['offset'], 60);
        if (count($changes) > 1) {
            $cases = '';
            foreach (array_reverse(array_slice($changes, 1)) as $change) {
                $cases .= " when create_date >= '" . gmdate('Y-m-d H:i:s', $change['ts']) . "' then " . intdiv($change['offset'], 60);
            }
            $minutes = "(case$cases else $minutes end)";
        }

        return "date_add(create_date, interval $minutes minute)";
    }

    // How finely the asked range is drawn.
    private function unit(): string
    {
        $zone = ClientTime::zone();
        [$from, $to] = $this->range();
        $days = (int) $from->copy()->setTimezone($zone)->startOfDay()->diffInDays($to->copy()->setTimezone($zone)->startOfDay());

        return $days < 1 ? 'hour' : ($days <= 92 ? 'day' : 'month');
    }

    // SQL naming the hour (0-23), day (2026-12-07) or month (2026-12) of a row.
    private function bucket(): string
    {
        $local = $this->localDate();

        return match ($this->unit()) {
            'hour' => "hour($local)",
            'day' => "date($local)",
            default => "date_format($local, '%Y-%m')",
        };
    }
}
