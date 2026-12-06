<?php

// What each plan may do. The site reads this from GET /api/me and shows or locks features
// accordingly, so changing a limit here changes it everywhere; nothing else needs editing.
// A limit of null means "no limit".

return [
    'free' => [
        'features' => [
            // Every account keeps its settings, classroom tools and game lists in step.
            'sync' => true,
        ],
        'limits' => [
            'boards' => 1,
            'class_lists' => 1,
            'seating_plans' => 1,
            'game_words' => 8,
            'saved_game_sets' => 0,
        ],
        // The three groups the site syncs.
        'sync_keys' => ['settings', 'classroom', 'games'],
        'max_documents' => 3,
        'max_document_bytes' => 64 * 1024,
    ],

    'pro' => [
        'features' => [
            'sync' => true,
        ],
        'limits' => [
            'boards' => null,
            'class_lists' => null,
            'seating_plans' => null,
            'game_words' => null,
            'saved_game_sets' => null,
        ],
        // null: any key that passes the key pattern.
        'sync_keys' => null,
        'max_documents' => 200,
        'max_document_bytes' => 2 * 1024 * 1024,
    ],
];
