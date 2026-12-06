<?php

return [
    // Where the site lives; used in e-mails.
    'site_url' => env('FTT_SITE_URL', 'https://teachertooly.com'),

    // Shared secret for POST /api/subscriptionhook/plan.
    'billing_secret' => env('FTT_BILLING_SECRET'),

    // Deploy webhook (/noktaupdate): the shared secret, and what runs when it is right.
    'deploy_secret' => env('FTT_DEPLOY_WEBHOOK_SECRET'),
    'deploy_command' => 'export PATH=$PATH:/usr/local/bin && sudo ' . escapeshellarg(base_path('update_project.sh')),

    // The WebSocket server (ftt:socket): where it listens, and the address devices use (behind
    // TLS a wss:// address that the web server passes on).
    'socket_host' => env('FTT_SOCKET_HOST', '127.0.0.1'),
    'socket_port' => (int) env('FTT_SOCKET_PORT', 8090),
    'socket_url' => env('FTT_SOCKET_URL', 'ws://127.0.0.1:8090'),

    // Where visitors are: trust the CDN's country headers (only behind such a CDN), and/or
    // a local GeoLite2-City database file.
    'geo_headers' => (bool) env('FTT_GEO_HEADERS', false),
    'geoip_database' => env('FTT_GEOIP_DATABASE', storage_path('app/GeoLite2-City.mmdb')),

    // How long usage logs (with IP addresses) are kept.
    'log_days' => (int) env('FTT_LOG_DAYS', 365),
];
