<?php

return [
    'name' => 'TeacherTooly',
    // The address search engines are to know the site by.
    'url' => rtrim((string) env('SEO_URL', 'https://teachertooly.com'), '/'),
    'slogan' => 'Everything a teacher needs. One place.',
    'description' => 'A free interactive smartboard for the classroom: draw, add notes and open timers, name pickers, polls, games and more. No sign-up needed.',
    'image' => '/banner.png',
    // The address shown to visitors (the app's copy is in resources/js/contact.js).
    'contact_email' => 'info@teachertooly.com',

    // Loaded on the live site only (APP_ENV=production). Leave a value empty to turn it off.
    'google_verification' => env('SEO_GOOGLE_VERIFICATION', 'kSqfU9m49ZqedOsdtqhhkvZF8lVVq6nTGG_ReplWyeA'),
    'adsense' => env('SEO_ADSENSE_CLIENT', 'ca-pub-1890076986755185'),
    'analytics_script' => env('SEO_ANALYTICS_SCRIPT', 'https://monstistics.com/ea98f91a-8fa8-4f46-ada9-4abd233e3830.js'),

    // Google Tag Manager container; empty turns it off.
    'gtm' => env('SEO_GTM_ID', 'GTM-TKR7WT5W'),

    'pro_url' => env('VITE_PRO_URL', ''),

    // The app's own addresses. `index` false: kept out of search results.
    'pages' => [
        // "/" is the landing page (SiteController::landing), not one of these.
        'board' => ['title' => 'Classroom smartboard', 'index' => true],
        'lab' => ['title' => 'TeacherTooly Lab: interactive maths, science and language tools', 'description' => 'Hands-on classroom tools to explore together: fractions, number lines, geometry, graphs, maps, circuits, phonics and more. Free, in the browser.', 'index' => true],
        'studio' => ['title' => 'TeacherTooly Studio: quizzes, worksheets and games', 'description' => 'Prepare quizzes, worksheets, exam papers, certificates, puzzles and team games, then play them on the board or print them.', 'index' => true],
        // Students join a live session here with its code.
        'join' => ['title' => 'Join a live session', 'index' => false],
        'privacy' => ['title' => 'Privacy', 'description' => 'What TeacherTooly stores, where it is stored and why.', 'index' => true],
        'licenses' => ['title' => 'Licences', 'description' => 'The open source software and artwork TeacherTooly uses.', 'index' => true],
        'pair' => ['title' => 'Pair devices', 'index' => false],
        'checkout' => ['title' => 'Payment', 'index' => false],
        'class' => ['title' => 'My classes', 'index' => false],
        'login' => ['title' => 'Sign in', 'index' => false],
        'register' => ['title' => 'Create an account', 'index' => false],
        'forgot-password' => ['title' => 'Forgot password', 'index' => false],
        'reset-password' => ['title' => 'Reset password', 'index' => false],
        'profile' => ['title' => 'Profile', 'index' => false],
        // Old short addresses: the app moves them to the board with that tool open.
        'classclock' => ['index' => false],
        'stopwatch' => ['index' => false],
        'timer' => ['index' => false],
        'randomnames' => ['index' => false],
        'soundrecording' => ['index' => false],
        'volumemeter' => ['index' => false],
    ],
];
