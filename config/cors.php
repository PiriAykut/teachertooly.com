<?php

// The site runs on another domain than the API, so browsers need to be told it may call us.
// Sign-in uses bearer tokens, not cookies, so credentials are not shared.

return [
    'paths' => ['api/*'],
    'allowed_methods' => ['GET', 'POST', 'OPTIONS'],
    'allowed_origins' => array_values(array_filter(array_map('trim', explode(',', env(
        'FTT_ALLOWED_ORIGINS',
        'https://teachertooly.com,https://teachertooly.com,http://localhost:5173'
    ))))),
    'allowed_origins_patterns' => [],
    'allowed_headers' => ['Content-Type', 'X-Timezone', 'Authorization', 'Accept', 'X-Requested-With'],
    'exposed_headers' => [],
    'max_age' => 86400,
    'supports_credentials' => false,
];
