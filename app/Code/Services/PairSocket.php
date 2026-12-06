<?php

namespace App\Code\Services;

use App\Code\Tools\Settings;
use App\Models\PairDevices;
use App\Models\PairRooms;
use Illuminate\Support\Facades\DB;

// A small WebSocket server (RFC 6455) for paired devices. It carries no screen data: it
// only says "your room has something new" (its `seq`), and the device then asks pair/sync
// as usual. So the data keeps one path, with one set of checks.
//
// In:  {"device_id": "...", "secret": "..."}   once, right after connecting
// Out: {"ready": true}, then {"seq": 12} whenever the room changes
class PairSocket
{
    // PHP's stream_select cannot watch many more than this on Windows.
    private const MAX_CLIENTS = 200;
    private const MAX_INPUT = 4096;

    private array $clients = [];

    public function __construct(private \Closure $log)
    {
    }

    public function run(string $host, int $port): void
    {
        $server = @stream_socket_server("tcp://$host:$port", $code, $message);
        if (!$server) {
            throw new \RuntimeException("Cannot listen on $host:$port: $message");
        }
        ($this->log)("Listening on ws://$host:$port");

        $enabled = false;
        $checked = 0.0;
        while (true) {
            $read = array_merge([$server], array_column($this->clients, 'stream'));
            $write = $except = null;
            if (@stream_select($read, $write, $except, 0, 60000) === false) {
                usleep(150000);
                continue;
            }
            foreach ($read as $stream) {
                $stream === $server ? $this->accept($server) : $this->receive((int) $stream);
            }
            try {
                if (microtime(true) - $checked > 3) {
                    $checked = microtime(true);
                    $enabled = Settings::get('sync_method') === 'websocket';
                    $this->sweep($enabled);
                }
                $this->announce();
            } catch (\Throwable $th) {
                // The database went away for a moment: devices fall back to asking.
                ($this->log)($th->getMessage());
                DB::purge();
                sleep(1);
            }
        }
    }

    private function accept($server): void
    {
        $stream = @stream_socket_accept($server, 0);
        if (!$stream) {
            return;
        }
        if (count($this->clients) >= self::MAX_CLIENTS) {
            fclose($stream);

            return;
        }
        stream_set_blocking($stream, false);
        $this->clients[(int) $stream] = ['stream' => $stream, 'buffer' => '', 'open' => false, 'device' => null, 'room' => null, 'seq' => -1, 'since' => time()];
    }

    private function drop(int $id): void
    {
        if (isset($this->clients[$id])) {
            @fclose($this->clients[$id]['stream']);
            unset($this->clients[$id]);
        }
    }

    private function receive(int $id): void
    {
        if (!isset($this->clients[$id])) {
            return;
        }
        $client = &$this->clients[$id];
        $data = @fread($client['stream'], self::MAX_INPUT);
        if ($data === false || ($data === '' && feof($client['stream']))) {
            $this->drop($id);

            return;
        }
        $client['buffer'] .= $data;
        if (strlen($client['buffer']) > self::MAX_INPUT * 2) {
            $this->drop($id);

            return;
        }
        if (!$client['open']) {
            $this->handshake($id);

            return;
        }
        while (isset($this->clients[$id]) && ($frame = self::decode($client['buffer'])) !== null) {
            [$opcode, $payload] = $frame;
            if ($opcode === 9) {
                $this->write($id, self::encode($payload, 10));
            } elseif ($opcode === 1 && !$client['device']) {
                $this->join($id, $payload);
            } elseif ($opcode !== 10) {
                $this->drop($id);
            }
        }
    }

    private function handshake(int $id): void
    {
        $request = $this->clients[$id]['buffer'];
        if (!str_contains($request, "\r\n\r\n")) {
            return;
        }
        preg_match('/^Sec-WebSocket-Key:\s*(\S+)/mi', $request, $key);
        preg_match('/^Origin:\s*(\S+)/mi', $request, $origin);
        // Browsers say where they come from: only the site's own pages are let in.
        if (!$key || ($origin && !in_array($origin[1], config('cors.allowed_origins'), true))) {
            $this->drop($id);

            return;
        }
        $accept = base64_encode(sha1($key[1] . '258EAFA5-E914-47DA-95CA-C5AB0DC85B11', true));
        $this->clients[$id]['open'] = true;
        $this->clients[$id]['buffer'] = '';
        $this->write($id, "HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: $accept\r\n\r\n");
    }

    private function join(int $id, string $payload): void
    {
        $body = json_decode($payload, true);
        $device = is_array($body) && is_string($body['device_id'] ?? null) && is_string($body['secret'] ?? null)
            ? PairDevices::where('device_key', $body['device_id'])->where('secret_hash', hash('sha256', $body['secret']))->where('status', 1)->first()
            : null;
        if (!$device || Settings::get('sync_method') !== 'websocket') {
            $this->drop($id);

            return;
        }
        $this->clients[$id]['device'] = $device->id;
        $this->clients[$id]['room'] = $device->room_id;
        $this->write($id, self::encode(json_encode(['ready' => true])));
    }

    // Drops those who never said who they are, were removed, or when sockets are turned off.
    private function sweep(bool $enabled): void
    {
        $joined = array_filter(array_column($this->clients, 'device'));
        $members = $joined ? PairDevices::whereIn('id', $joined)->where('status', 1)->pluck('id')->flip() : collect();
        foreach ($this->clients as $id => $client) {
            if (!$enabled || (!$client['device'] && time() - $client['since'] > 5) || ($client['device'] && !$members->has($client['device']))) {
                $this->drop($id);
            }
        }
    }

    private function announce(): void
    {
        $rooms = array_unique(array_filter(array_column($this->clients, 'room')));
        if (!$rooms) {
            return;
        }
        $seqs = PairRooms::whereIn('id', $rooms)->pluck('seq', 'id');
        foreach ($this->clients as $id => $client) {
            $seq = $client['room'] ? $seqs[$client['room']] ?? null : null;
            if ($seq !== null && (int) $seq !== $client['seq']) {
                $this->clients[$id]['seq'] = (int) $seq;
                $this->write($id, self::encode(json_encode(['seq' => (int) $seq])));
            }
        }
    }

    private function write(int $id, string $data): void
    {
        // Messages are tiny: one that does not fit means the other side stopped reading.
        if (isset($this->clients[$id]) && @fwrite($this->clients[$id]['stream'], $data) !== strlen($data)) {
            $this->drop($id);
        }
    }

    // A short unmasked frame, as a server sends it.
    public static function encode(string $payload, int $opcode = 1): string
    {
        $length = strlen($payload);

        return chr(0x80 | $opcode) . ($length < 126 ? chr($length) : chr(126) . pack('n', $length)) . $payload;
    }

    // Takes one masked frame off the buffer: [opcode, payload], or null while incomplete.
    // Anything a device never sends (fragments, huge or unmasked frames) comes out as a close.
    public static function decode(string &$buffer): ?array
    {
        if (strlen($buffer) < 2) {
            return null;
        }
        $first = ord($buffer[0]);
        $second = ord($buffer[1]);
        $length = $second & 0x7F;
        if (!($first & 0x80) || !($second & 0x80) || $length === 127) {
            $buffer = '';

            return [8, ''];
        }
        $start = 2;
        if ($length === 126) {
            if (strlen($buffer) < 4) {
                return null;
            }
            $length = unpack('n', substr($buffer, 2, 2))[1];
            $start = 4;
        }
        if (strlen($buffer) < $start + 4 + $length) {
            return null;
        }
        $mask = substr($buffer, $start, 4);
        $payload = substr($buffer, $start + 4, $length);
        for ($i = 0; $i < $length; $i++) {
            $payload[$i] = $payload[$i] ^ $mask[$i % 4];
        }
        $buffer = (string) substr($buffer, $start + 4 + $length);

        return [$first & 0x0F, $payload];
    }
}
