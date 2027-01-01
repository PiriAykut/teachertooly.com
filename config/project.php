<?php

return [
    // Proxies whose forwarded client address is believed (comma separated, or * for whoever
    // calls). Without TRUSTED_PROXIES: Cloudflare's published ranges (cloudflare.com/ips).
    'trusted_proxies' => env('TRUSTED_PROXIES') ?: implode(',', [
        '173.245.48.0/20', '103.21.244.0/22', '103.22.200.0/22', '103.31.4.0/22', '141.101.64.0/18',
        '108.162.192.0/18', '190.93.240.0/20', '188.114.96.0/20', '197.234.240.0/22', '198.41.128.0/17',
        '162.158.0.0/15', '104.16.0.0/13', '104.24.0.0/14', '172.64.0.0/13', '131.0.72.0/22',
        '2400:cb00::/32', '2606:4700::/32', '2803:f800::/32', '2405:b500::/32', '2405:8100::/32',
        '2a06:98c0::/29', '2c0f:f248::/32',
    ]),

    // Where the site lives; used in e-mails.
    'site_url' => env('FTT_SITE_URL', 'https://teachertooly.com'),

    // Shared secret for POST /api/subscriptionhook/plan.
    'billing_secret' => env('FTT_BILLING_SECRET'),

    // Pro bought in the Android app (Google Play). The service account's key file (JSON, kept
    // outside the web root) lets the server ask Play about a purchase; the secret goes in the
    // address of Play's notices (/api/playhook/notify?secret=...); products are the
    // subscription ids made in Play Console. Empty keeps in-app buying closed.
    'play_package' => env('FTT_PLAY_PACKAGE', 'com.noktaparantez.teachertooly'),
    'play_service_account' => env('FTT_PLAY_SERVICE_ACCOUNT'),
    'play_secret' => env('FTT_PLAY_SECRET'),
    'play_products' => env('FTT_PLAY_PRODUCTS', 'pro'),

    // "Sign in with Google": the OAuth client ID (Google Cloud Console > Credentials > OAuth client
    // ID, type Web, with the site's address among the authorized JavaScript origins). Empty
    // hides the button and closes /api/auth/google.
    'google_client_id' => env('FTT_GOOGLE_CLIENT_ID'),

    // Deploy webhook (/noktaupdate): the shared secret, and what runs when it is right.
    'deploy_secret' => env('FTT_DEPLOY_WEBHOOK_SECRET'),
    'deploy_command' => 'export PATH=$PATH:/usr/local/bin && sudo ' . escapeshellarg(base_path('update_project.sh')),

    // Server problems are mailed to the admins (App\Code\Services\ProblemAlert): the same one at
    // most every alert_minutes, and at most alert_per_hour in all. alert_emails (comma separated)
    // also get them, for when the database is the problem and the admins cannot be read.
    'alert_emails' => env('FTT_ALERT_EMAILS', ''),
    'alert_minutes' => (int) env('FTT_ALERT_MINUTES', 30),
    'alert_per_hour' => (int) env('FTT_ALERT_PER_HOUR', 6),
    // Kept in files, not the database: it has to work when the database does not.
    'alert_cache' => env('FTT_ALERT_CACHE', 'file'),

    // The WebSocket server (ftt:socket): where it listens, and the address devices use (behind
    // TLS a wss:// address that the web server passes on).
    'socket_host' => env('FTT_SOCKET_HOST', '127.0.0.1'),
    'socket_port' => (int) env('FTT_SOCKET_PORT', 8090),
    'socket_url' => env('FTT_SOCKET_URL', 'ws://127.0.0.1:8090'),

    // The AI assistant in Studio: the key (platform.claude.com) stays on the server. Empty hides the
    // assistant everywhere. ai_daily: requests one teacher may make in a day.
    'ai_key' => env('ANTHROPIC_API_KEY'),
    'ai_model' => env('FTT_AI_MODEL', 'claude-opus-5-6'),
    'ai_daily' => (int) env('FTT_AI_DAILY', 30),

    // Where visitors are: trust the CDN's country headers (only behind such a CDN), and/or
    // a local GeoLite2-City database file.
    'geo_headers' => (bool) env('FTT_GEO_HEADERS', false),
    'geoip_database' => env('FTT_GEOIP_DATABASE', storage_path('app/GeoLite2-City.mmdb')),

    // How long usage logs (with IP addresses) are kept.
    'log_days' => (int) env('FTT_LOG_DAYS', 365),
];
