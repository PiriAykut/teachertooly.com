<?php

namespace App\Console\Commands;

use App\Code\Services\PairSocket;
use Illuminate\Console\Command;

class Socket extends Command
{
    protected $signature = 'ftt:socket {--host=} {--port=}';

    protected $description = 'Run the WebSocket server for paired devices (keep it running)';

    public function handle(): int
    {
        $host = (string) ($this->option('host') ?: config('project.socket_host'));
        $port = (int) ($this->option('port') ?: config('project.socket_port'));
        (new PairSocket(fn (string $line) => $this->line($line)))->run($host, $port);

        return self::SUCCESS;
    }
}
