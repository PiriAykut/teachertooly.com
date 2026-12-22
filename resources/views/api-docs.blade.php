{{-- The documentation of the school package's REST API, in English or Turkish (?lang=tr).
     Keep it in step with routes/api/v1.php and SchoolApiClass. Every address is one entry of
     $endpoints and they are all drawn the same way. --}}
@php
    $x = fn (string $en, string $turkish) => $tr ? $turkish : $en;
    $name = config('seo.name');
    // While the packages are closed nothing here tells of buying one.
    $closed = \App\Code\Services\Plan::closed();
    $site = rtrim(config('seo.url'), '/');
    $base = "$site/api/v1";
    $url = "$site/api-docs";
    $title = $x('REST API documentation', 'REST API dokümantasyonu');
    $lead = $x(
        "Connect your school's own software to $name. Read and update class and student lists, and read attendance and analytics.",
        "Okulunuzun kendi yazılımını $name'ye bağlayın. Sınıf ve öğrenci listelerini okuyup güncelleyin, yoklama ve analiz bilgilerini alın."
    );

    $json = fn (array $data) => json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    $answer = fn (array $data) => $json(['status' => true, 'message' => '', 'data' => $data]);
    $curl = function (string $path, ?array $put = null) use ($base) {
        $lines = ['curl ' . ($put === null ? '' : '-X PUT ') . "\"$base$path\"", '-H "Authorization: Bearer $API_KEY"'];
        if ($put !== null) {
            $lines[] = '-H "Content-Type: application/json"';
            $lines[] = "-d '" . json_encode($put, JSON_UNESCAPED_UNICODE) . "'";
        }

        return implode(" \\\n  ", $lines);
    };

    $ada = ['number' => '12', 'name' => 'Ada Yılmaz'];
    $can = ['number' => null, 'name' => 'Can Demir'];
    $class = ['teacher_id' => 42, 'id' => '5a-2026', 'name' => '5-A', 'student_count' => 2, 'students' => [$ada, $can]];
    $sum = ['present' => 410, 'absent' => 22, 'late' => 18, 'rate' => 0.9511];

    $required = $x('required', 'zorunlu');
    $optional = $x('optional', 'isteğe bağlı');
    // [name, type, required?, what it is]
    $teacherId = ['teacher_id', $x('number', 'sayı'), true, $x('From the teacher list.', 'Öğretmen listesinden alınır.')];
    $classId = ['class_id', $x('text', 'metin'), true, $x('From the class list.', 'Sınıf listesinden alınır.')];
    $filters = [
        ['from', 'YYYY-MM-DD', false, $x('First day. Without it: 90 days up to <code>to</code>.', 'İlk gün. Verilmezse <code>to</code> tarihinden geriye 90 gün.')],
        ['to', 'YYYY-MM-DD', false, $x('Last day (included). Without it: today. A range is at most 366 days.', 'Son gün (dahil). Verilmezse bugün. Aralık en çok 366 gün olabilir.')],
        ['teacher_id', $x('number', 'sayı'), false, $x('Only this teacher.', 'Yalnızca bu öğretmen.')],
        ['class_id', $x('text', 'metin'), false, $x('Only this class. Send <code>teacher_id</code> with it.', 'Yalnızca bu sınıf. <code>teacher_id</code> ile birlikte gönderilir.')],
    ];
    $one = '/teachers/{teacher_id}/classes/{class_id}';

    $groups = [
        'teachers' => $x('Teachers', 'Öğretmenler'),
        'classes' => $x('Classes', 'Sınıflar'),
        'students' => $x('Students', 'Öğrenciler'),
        'reports' => $x('Attendance and analytics', 'Yoklama ve analiz'),
    ];

    $endpoints = [
        [
            'id' => 'list-teachers', 'group' => 'teachers', 'verb' => 'GET', 'path' => '/teachers',
            'title' => $x('List teachers', 'Öğretmenleri listele'),
            'about' => $x('The teachers in your package. Start here: the other addresses need a teacher’s <code>id</code>.', 'Paketinizdeki öğretmenler. Buradan başlayın: diğer adreslerde öğretmenin <code>id</code> değeri gerekir.'),
            'request' => $curl('/teachers'),
            'response' => $answer(['teachers' => [['id' => 42, 'email' => 'teacher@school.example', 'name' => 'Deniz Kaya']]]),
        ],
        [
            'id' => 'list-classes', 'group' => 'classes', 'verb' => 'GET', 'path' => '/classes',
            'title' => $x('List classes', 'Sınıfları listele'),
            'about' => $x('Every class in your package, with the number of students in each.', 'Paketinizdeki tüm sınıflar ve her birinin öğrenci sayısı.'),
            'query' => [['teacher_id', $x('number', 'sayı'), false, $x('Only this teacher’s classes.', 'Yalnızca bu öğretmenin sınıfları.')]],
            'request' => $curl('/classes?teacher_id=42'),
            'response' => $answer(['classes' => [['teacher_id' => 42, 'id' => '5a-2026', 'name' => '5-A', 'student_count' => 2]]]),
        ],
        [
            'id' => 'get-class', 'group' => 'classes', 'verb' => 'GET', 'path' => $one,
            'title' => $x('Get a class', 'Bir sınıfı getir'),
            'about' => $x('One class together with its students.', 'Bir sınıf, öğrencileriyle birlikte.'),
            'params' => [$teacherId, $classId],
            'request' => $curl('/teachers/42/classes/5a-2026'),
            'response' => $answer(['class' => $class]),
        ],
        [
            'id' => 'save-class', 'group' => 'classes', 'verb' => 'PUT', 'path' => $one,
            'title' => $x('Create or update a class', 'Sınıf oluştur veya güncelle'),
            'about' => $x('If the teacher has a class with this id it is updated (HTTP 200); otherwise it is created (HTTP 201).', 'Öğretmende bu kimlikte bir sınıf varsa güncellenir (HTTP 200), yoksa oluşturulur (HTTP 201).'),
            'params' => [$teacherId, ['class_id', $x('text', 'metin'), true, $x('For a new class you choose it: up to 32 letters, digits, <code>-</code> or <code>_</code>.', 'Yeni sınıfta siz belirlersiniz: en çok 32 harf, rakam, <code>-</code> veya <code>_</code>.')]],
            'body' => [
                ['name', $x('text', 'metin'), true, $x('Class name, up to 60 characters.', 'Sınıf adı, en çok 60 karakter.')],
                ['students', $x('list', 'liste'), false, $x('If sent, <b>replaces the whole student list</b>. If left out, students are not changed.', 'Gönderilirse <b>öğrenci listesinin tamamının yerine geçer</b>. Gönderilmezse öğrenciler değişmez.')],
            ],
            'request' => $curl('/teachers/42/classes/5a-2026', ['name' => '5-A', 'students' => [$ada, ['name' => 'Can Demir']]]),
            'response' => $answer(['created' => true, 'class' => $class]),
        ],
        [
            'id' => 'get-students', 'group' => 'students', 'verb' => 'GET', 'path' => "$one/students",
            'title' => $x('Get the student list', 'Öğrenci listesini getir'),
            'about' => $x('The students of a class, in the teacher’s order.', 'Bir sınıfın öğrencileri, öğretmenin sıraladığı düzende.'),
            'params' => [$teacherId, $classId],
            'request' => $curl('/teachers/42/classes/5a-2026/students'),
            'response' => $answer(['students' => [$ada, $can]]),
        ],
        [
            'id' => 'save-students', 'group' => 'students', 'verb' => 'PUT', 'path' => "$one/students",
            'title' => $x('Replace the student list', 'Öğrenci listesini değiştir'),
            'about' => $x('Writes the whole list of an existing class. To add one student, send the current students plus the new one.', 'Var olan bir sınıfın listesini baştan yazar. Tek öğrenci eklemek için mevcut öğrencilerle birlikte yenisini gönderin.'),
            'params' => [$teacherId, $classId],
            'body' => [
                ['students', $x('list', 'liste'), true, $x('Up to 500 students. An empty list <code>[]</code> removes them all.', 'En çok 500 öğrenci. Boş liste <code>[]</code> hepsini siler.')],
                ['students[].name', $x('text', 'metin'), true, $x('Student’s name. Number and name together: up to 120 characters.', 'Öğrencinin adı. Numara ile birlikte en çok 120 karakter.')],
                ['students[].number', $x('text', 'metin'), false, $x('School number, digits only.', 'Okul numarası, yalnızca rakam.')],
            ],
            'request' => $curl('/teachers/42/classes/5a-2026/students', ['students' => [$ada, ['name' => 'Can Demir']]]),
            'response' => $answer(['created' => false, 'class' => $class]),
        ],
        [
            'id' => 'attendance', 'group' => 'reports', 'verb' => 'GET', 'path' => '/attendance',
            'title' => $x('Attendance records', 'Yoklama kayıtları'),
            'about' => $x('Saved attendances, one record per class and day, newest first.', 'Kaydedilmiş yoklamalar; her sınıf ve gün için bir kayıt, en yeni en üstte.'),
            'query' => [...$filters,
                ['page', $x('number', 'sayı'), false, $x('Page number, from 1.', 'Sayfa numarası, 1’den başlar.')],
                ['per_page', $x('number', 'sayı'), false, $x('Records on a page: 100, at most 500.', 'Sayfadaki kayıt sayısı: 100, en çok 500.')],
            ],
            'request' => $curl('/attendance?from=2026-09-01&to=2026-12-31&teacher_id=42'),
            'response' => $answer(['from' => '2026-09-01', 'to' => '2026-12-31', 'page' => 1, 'pages' => 1, 'total' => 1, 'attendance' => [
                ['teacher_id' => 42, 'class_id' => '5a-2026', 'class_name' => '5-A', 'date' => '2026-12-09', 'records' => [$ada + ['status' => 'present'], $can + ['status' => 'late']]],
            ]]),
            'fields' => [
                ['records[].status', $x('<code>present</code> came, <code>absent</code> did not come, <code>late</code> came late.', '<code>present</code> geldi, <code>absent</code> gelmedi, <code>late</code> geç geldi.')],
                ['pages, total', $x('Number of pages and of records.', 'Toplam sayfa ve kayıt sayısı.')],
            ],
        ],
        [
            'id' => 'analytics', 'group' => 'reports', 'verb' => 'GET', 'path' => '/analytics',
            'title' => $x('Analytics', 'Analiz'),
            'about' => $x('Attendance, badges and aquarium food added up over a date range: in total, by day, by class and, for one class, by student.', 'Bir tarih aralığındaki yoklama, rozet ve akvaryum yemi toplamları: genel, gün gün, sınıf sınıf ve tek sınıf seçilince öğrenci öğrenci.'),
            'query' => $filters,
            'request' => $curl('/analytics?teacher_id=42&class_id=5a-2026&from=2026-09-01&to=2026-12-31'),
            'response' => $answer([
                'from' => '2026-09-01', 'to' => '2026-12-31',
                'totals' => ['teachers' => 1, 'classes' => 1, 'students' => 2],
                'attendance' => ['days' => 45] + $sum,
                'badges' => 130, 'food' => 260,
                'daily' => [['date' => '2026-12-09', 'present' => 1, 'absent' => 0, 'late' => 1, 'rate' => 1]],
                'classes' => [['teacher_id' => 42, 'class_id' => '5a-2026', 'name' => '5-A', 'student_count' => 2, 'attendance' => ['days' => 45] + $sum, 'badges' => 130, 'food' => 260]],
                'students' => [$ada + ['present' => 43, 'absent' => 1, 'late' => 1, 'rate' => 0.9778, 'badges' => 12, 'food' => 30]],
            ]),
            'fields' => [
                ['totals', $x('Number of teachers, classes and students now.', 'Şu anki öğretmen, sınıf ve öğrenci sayısı.')],
                ['attendance', $x('<code>days</code> is the number of attendances taken; the others count marks.', '<code>days</code> alınan yoklama sayısıdır; diğerleri işaret sayısıdır.')],
                ['rate', $x('Attendance rate from 0 to 1: (present + late) ÷ all marks. <code>0.95</code> means 95%. <code>null</code> if nothing was recorded.', 'Katılım oranı, 0 ile 1 arası: (geldi + geç) ÷ tüm işaretler. <code>0.95</code> = %95. Kayıt yoksa <code>null</code>.')],
                ['badges, food', $x('Badges given and aquarium food earned.', 'Verilen rozet ve kazanılan akvaryum yemi.')],
                ['daily', $x('The same numbers for each day.', 'Aynı sayıların gün gün dökümü.')],
                ['classes', $x('The same numbers for each class. <code>student_count</code> is <code>null</code> for a deleted class that still has records.', 'Aynı sayıların sınıf sınıf dökümü. Silinmiş ama kaydı duran sınıfta <code>student_count</code> <code>null</code> olur.')],
                ['students', $x('For each student. Only when <code>class_id</code> is sent.', 'Öğrenci öğrenci döküm. Yalnızca <code>class_id</code> gönderilince gelir.')],
            ],
        ],
    ];

    $errors = [
        ['401', 'invalid_key', $x('The key is missing, wrong or deleted.', 'Anahtar yok, yanlış ya da silinmiş.'), $x('Check the <code>Authorization</code> header, or create a new key.', '<code>Authorization</code> başlığını kontrol edin ya da yeni anahtar oluşturun.')],
        ['403', 'package_inactive', $x('Your school package has ended.', 'Kurumsal paketinizin süresi dolmuş.'), $x('Renew the package; the same key works again.', 'Paketi yenileyin; aynı anahtar yeniden çalışır.')],
        ['404', 'not_found', $x('No such class, or the teacher is not in your package.', 'Sınıf yok ya da öğretmen paketinizde değil.'), $x('Get the ids from the teacher and class lists.', 'Kimlikleri öğretmen ve sınıf listelerinden alın.')],
        ['422', 'bad_request', $x('A field or parameter is not acceptable.', 'Bir alan ya da parametre geçersiz.'), $x('Compare your request with the tables on this page.', 'İsteğinizi bu sayfadaki tablolarla karşılaştırın.')],
        ['422', 'too_large', $x('The student list is too long.', 'Öğrenci listesi çok uzun.'), $x('At most 20,000 characters in all; split the class.', 'Toplam en çok 20.000 karakter; sınıfı bölün.')],
        ['422', 'too_many', $x('The teacher already has 100 classes.', 'Öğretmenin zaten 100 sınıfı var.'), $x('Update an existing class instead.', 'Var olan bir sınıfı güncelleyin.')],
        ['429', '—', $x('Too many requests (over 120 a minute).', 'Çok fazla istek (dakikada 120’den fazla).'), $x('Wait as long as the <code>Retry-After</code> header says.', '<code>Retry-After</code> başlığındaki süre kadar bekleyin.')],
        ['500', 'failed', $x('Something went wrong on our side.', 'Bizim tarafımızda bir hata oluştu.'), $x('Try again later; write to us if it continues.', 'Daha sonra tekrar deneyin; sürerse bize yazın.')],
    ];

    // The first call in the languages schools use most.
    $samples = [
        'cURL' => "export API_KEY=\"ttk_...\"\n\n" . $curl('/teachers'),
        'PHP' => "<?php\n\$ch = curl_init('$base/teachers');\ncurl_setopt_array(\$ch, [\n    CURLOPT_RETURNTRANSFER => true,\n    CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . getenv('API_KEY')],\n]);\n\$answer = json_decode(curl_exec(\$ch), true);\nprint_r(\$answer['data']['teachers']);",
        'Python' => "import os, requests\n\nanswer = requests.get(\n    \"$base/teachers\",\n    headers={\"Authorization\": f\"Bearer {os.environ['API_KEY']}\"},\n    timeout=30,\n)\nanswer.raise_for_status()\nprint(answer.json()[\"data\"][\"teachers\"])",
        'JavaScript' => "// Node.js 18+\nconst answer = await fetch(\"$base/teachers\", {\n  headers: { Authorization: `Bearer \${process.env.API_KEY}` },\n});\nconst { data } = await answer.json();\nconsole.log(data.teachers);",
    ];
@endphp
<!DOCTYPE html>
<html lang="{{ $tr ? 'tr' : 'en' }}">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $title }} | {{ $name }}</title>
    <meta name="description" content="{{ $lead }}">
    <link rel="canonical" href="{{ $url . ($tr ? '?lang=tr' : '') }}">
    <link rel="alternate" hreflang="en" href="{{ $url }}">
    <link rel="alternate" hreflang="tr" href="{{ $url }}?lang=tr">
    <link rel="icon" href="/favicon.ico" sizes="48x48">
    <link rel="icon" type="image/svg+xml" href="/icon.svg">
    <style>
        :root { --ink: #0f172a; --text: #334155; --soft: #64748b; --line: #e2e8f0; --tint: #f8fafc; --blue: #1d5fd1; --blue-tint: #eef4fe; }
        * { box-sizing: border-box; }
        html { scroll-behavior: smooth; }
        @media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
        body { margin: 0; font-family: Lexend, system-ui, sans-serif; line-height: 1.6; color: var(--text); background: #fff; }
        a { color: var(--blue); text-underline-offset: 3px; }
        h1, h2, h3, h4 { color: var(--ink); line-height: 1.3; }
        h1 { font-size: 2rem; margin: 0 0 .5rem; }
        h2 { font-size: 1.45rem; margin: 3.5rem 0 1rem; }
        h3 { font-size: 1.15rem; margin: 0; }
        h4 { font-size: .85rem; margin: 1.25rem 0 .4rem; text-transform: uppercase; letter-spacing: .04em; color: var(--soft); }
        section, article, h2 { scroll-margin-top: 4.5rem; }
        code { font-family: ui-monospace, Consolas, monospace; font-size: .88em; background: #f1f5f9; border-radius: .3rem; padding: .08rem .3rem; overflow-wrap: anywhere; }

        .top { position: sticky; top: 0; z-index: 2; display: flex; justify-content: space-between; align-items: center; gap: 1rem; padding: .75rem 1.25rem; background: #fff; border-bottom: 1px solid var(--line); font-weight: 600; }
        .top a { text-decoration: none; }
        .top span { color: var(--soft); font-weight: 400; margin-left: .5rem; }
        .page { display: grid; grid-template-columns: 16rem minmax(0, 1fr); gap: 2.5rem; max-width: 76rem; margin: 0 auto; padding: 0 1.25rem; }
        .side { position: sticky; top: 3.5rem; align-self: start; max-height: calc(100vh - 3.5rem); overflow-y: auto; padding: 1.25rem 0 2rem; font-size: .9rem; }
        .side summary { display: none; }
        .side p { margin: 1.1rem 0 .25rem; font-size: .75rem; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; color: var(--soft); }
        .side a { display: flex; align-items: center; gap: .5rem; padding: .28rem .5rem; border-radius: .4rem; color: var(--text); text-decoration: none; }
        .side a:hover { background: var(--tint); }
        .side a[aria-current] { background: var(--blue-tint); color: var(--blue); font-weight: 600; }
        main { min-width: 0; padding: 2rem 0 4rem; }
        .lead { font-size: 1.08rem; max-width: 42rem; }

        .verb { flex: none; display: inline-block; min-width: 2.7rem; text-align: center; font-family: ui-monospace, Consolas, monospace; font-size: .7rem; font-weight: 700; line-height: 1.7; border-radius: .3rem; padding: 0 .35rem; background: #dbeafe; color: #1e40af; }
        .verb[data-verb="PUT"] { background: #fef3c7; color: #92400e; }

        .steps { list-style: none; padding: 0; margin: 0; counter-reset: step; }
        .steps > li { position: relative; padding: 0 0 1.25rem 2.75rem; counter-increment: step; }
        .steps > li::before { content: counter(step); position: absolute; left: 0; top: 0; display: grid; place-items: center; width: 1.8rem; height: 1.8rem; border-radius: 50%; background: var(--blue); color: #fff; font-weight: 700; font-size: .9rem; }
        .steps b { color: var(--ink); }

        .note { background: var(--blue-tint); border-left: 4px solid var(--blue); border-radius: .4rem; padding: .75rem 1rem; margin: 1rem 0; }
        .note[data-warn] { background: #fffbeb; border-color: #d97706; }

        .table { overflow-x: auto; border: 1px solid var(--line); border-radius: .6rem; }
        table { border-collapse: collapse; width: 100%; font-size: .9rem; }
        th, td { text-align: left; vertical-align: top; padding: .55rem .8rem; border-bottom: 1px solid var(--line); }
        th { background: var(--tint); color: var(--soft); font-size: .78rem; text-transform: uppercase; letter-spacing: .04em; }
        tr:last-child td { border-bottom: 0; }
        td:first-child { white-space: nowrap; }
        td code { overflow-wrap: normal; }
        .req { display: block; font-size: .75rem; color: var(--soft); }
        .req[data-required] { color: #b91c1c; font-weight: 600; }

        .endpoint { border: 1px solid var(--line); border-radius: .8rem; padding: 1.25rem; margin-bottom: 1.5rem; }
        .path { display: flex; align-items: center; gap: .6rem; margin: .6rem 0; padding: .5rem .7rem; background: var(--tint); border: 1px solid var(--line); border-radius: .5rem; direction: ltr; }
        .path code { background: none; padding: 0; color: var(--ink); }

        .code { position: relative; border-radius: .6rem; background: var(--ink); direction: ltr; }
        .code pre { margin: 0; padding: .9rem 1rem; overflow: auto; max-height: 26rem; color: #e2e8f0; font-size: .8rem; line-height: 1.55; }
        .code code { background: none; padding: 0; font-size: inherit; overflow-wrap: normal; }
        .code-bar { display: flex; justify-content: space-between; align-items: center; gap: .5rem; padding: .35rem .5rem .35rem 1rem; border-bottom: 1px solid #1e293b; color: #94a3b8; font-size: .78rem; font-weight: 600; }
        button { font: inherit; cursor: pointer; }
        .copy { background: #1e293b; color: #e2e8f0; border: 0; border-radius: .35rem; padding: .15rem .6rem; font-size: .75rem; }
        .copy:hover { background: #334155; }
        .tabs { display: flex; flex-wrap: wrap; gap: .25rem; margin-bottom: .5rem; }
        .tabs button { background: #fff; border: 1px solid var(--line); border-radius: .4rem; padding: .25rem .8rem; font-size: .85rem; color: var(--text); }
        .tabs button[aria-selected="true"] { background: var(--ink); border-color: var(--ink); color: #fff; }
        details.sample { margin-top: .75rem; }
        details.sample summary { cursor: pointer; font-weight: 600; color: var(--blue); margin-bottom: .5rem; }
        footer { display: flex; flex-wrap: wrap; gap: 1.5rem; border-top: 1px solid var(--line); margin-top: 3rem; padding-top: 1rem; font-size: .9rem; }
        footer .copyright { flex-basis: 100%; margin: 0; text-align: center; opacity: .65; }

        @media (max-width: 56rem) {
            .page { display: block; }
            .side { position: static; max-height: none; padding: 1rem 0 0; }
            .side summary { display: list-item; cursor: pointer; font-weight: 600; padding: .6rem .8rem; border: 1px solid var(--line); border-radius: .5rem; }
            .endpoint { padding: 1rem; }
            /* No room for columns: each row becomes a small block. */
            table, tbody, tr, td { display: block; }
            thead { display: none; }
            tr { padding: .55rem .8rem; border-bottom: 1px solid var(--line); }
            tr:last-child { border-bottom: 0; }
            td { padding: .1rem 0; border: 0; overflow-wrap: anywhere; }
            td:first-child { white-space: normal; }
            td code { overflow-wrap: anywhere; }
            .req { display: inline; margin-left: .5rem; }
        }
    </style>
</head>
<body>
<header class="top">
    <div><a href="/{{ $tr ? '?lang=tr' : '' }}">{{ $name }}</a><span>API v1</span></div>
    <a href="{{ $tr ? '/api-docs' : '/api-docs?lang=tr' }}" hreflang="{{ $tr ? 'en' : 'tr' }}">{{ $tr ? 'English' : 'Türkçe' }}</a>
</header>

<div class="page">
    <details class="side" open>
        <summary>{{ $x('Contents', 'İçindekiler') }}</summary>
        <nav aria-label="{{ $x('Contents', 'İçindekiler') }}">
            <p>{{ $x('Start', 'Başlangıç') }}</p>
            <a href="#overview">{{ $x('Overview', 'Genel bakış') }}</a>
            <a href="#start">{{ $x('Quick start', 'Hızlı başlangıç') }}</a>
            <a href="#basics">{{ $x('Basics', 'Temel kurallar') }}</a>
            @foreach ($groups as $group => $label)
            <p>{{ $label }}</p>
            @foreach ($endpoints as $e)
            @if ($e['group'] === $group)
            <a href="#{{ $e['id'] }}"><span class="verb" data-verb="{{ $e['verb'] }}">{{ $e['verb'] }}</span>{{ $e['title'] }}</a>
            @endif
            @endforeach
            @endforeach
            <p>{{ $x('Help', 'Yardım') }}</p>
            <a href="#errors">{{ $x('Errors', 'Hata kodları') }}</a>
        </nav>
    </details>

    <main>
        <section id="overview">
            <h1>{{ $title }}</h1>
            <p class="lead">{{ $lead }} @unless ($closed){{ $x('Included in the school package.', 'Kurumsal pakete dahildir.') }}@endunless</p>
            <div class="table">
                <table>
                    <thead><tr><th>{{ $x('What you want to do', 'Yapmak istediğiniz') }}</th><th>{{ $x('Address', 'Adres') }}</th></tr></thead>
                    <tbody>
                    @foreach ($endpoints as $e)
                        <tr>
                            <td><a href="#{{ $e['id'] }}">{{ $e['title'] }}</a></td>
                            <td><span class="verb" data-verb="{{ $e['verb'] }}">{{ $e['verb'] }}</span> <code>{{ $e['path'] }}</code></td>
                        </tr>
                    @endforeach
                    </tbody>
                </table>
            </div>
        </section>

        <section id="start">
            <h2>{{ $x('Quick start', 'Hızlı başlangıç') }}</h2>
            <ol class="steps">
                @unless ($closed)
                <li><b>{{ $x('Get the school package', 'Kurumsal paketi alın') }}</b><br>
                    {!! $x('Buy the <a href="/#plans">school package</a> and add your teachers’ e-mail addresses on your <a href="/profile">profile</a>.', '<a href="/?lang=tr#plans">Kurumsal paketi</a> alın ve <a href="/profile">profilinizde</a> öğretmenlerinizin e-posta adreslerini ekleyin.') !!}</li>
                @endunless
                <li><b>{{ $x('Create an API key', 'API anahtarı oluşturun') }}</b><br>
                    {!! $x('On your profile, open the <b>REST API</b> card and create a key. Copy it right away: it is shown only once.', 'Profilinizdeki <b>REST API</b> kartından anahtar oluşturun. Hemen kopyalayın: yalnızca bir kez gösterilir.') !!}</li>
                <li><b>{{ $x('Make your first request', 'İlk isteğinizi gönderin') }}</b><br>
                    {!! $x('This lists your teachers. Keep the key in an environment variable called <code>API_KEY</code>.', 'Bu istek öğretmenlerinizi listeler. Anahtarı <code>API_KEY</code> adlı bir ortam değişkeninde tutun.') !!}
                    <div class="tabs" role="tablist">
                        @foreach ($samples as $label => $sample)
                        <button type="button" role="tab" aria-selected="{{ $loop->first ? 'true' : 'false' }}" data-tab="{{ $loop->index }}">{{ $label }}</button>
                        @endforeach
                    </div>
                    @foreach ($samples as $label => $sample)
                    <div class="code" role="tabpanel" data-panel="{{ $loop->index }}" @if (!$loop->first) hidden @endif>
                        <div class="code-bar"><span>{{ $label }}</span><button type="button" class="copy">{{ $x('Copy', 'Kopyala') }}</button></div>
                        <pre><code>{{ $sample }}</code></pre>
                    </div>
                    @endforeach
                </li>
                <li><b>{{ $x('Use the ids', 'Kimlikleri kullanın') }}</b><br>
                    {!! $x('Take a teacher’s <code>id</code>, <a href="#list-classes">list their classes</a>, then read or update a class.', 'Bir öğretmenin <code>id</code> değerini alın, <a href="#list-classes">sınıflarını listeleyin</a>, sonra sınıfı okuyun veya güncelleyin.') !!}</li>
            </ol>
        </section>

        <section id="basics">
            <h2>{{ $x('Basics', 'Temel kurallar') }}</h2>
            <div class="table">
                <table>
                    <tbody>
                        <tr><td>{{ $x('Base address', 'Temel adres') }}</td><td><code>{{ $base }}</code></td></tr>
                        <tr><td>{{ $x('Authentication', 'Kimlik doğrulama') }}</td><td><code>Authorization: Bearer ttk_...</code></td></tr>
                        <tr><td>{{ $x('Data format', 'Veri biçimi') }}</td><td>{!! $x('JSON. Send <code>Content-Type: application/json</code> with PUT.', 'JSON. PUT isteklerinde <code>Content-Type: application/json</code> gönderin.') !!}</td></tr>
                        <tr><td>{{ $x('Dates', 'Tarihler') }}</td><td><code>YYYY-MM-DD</code> ({{ $x('for example', 'örnek') }} <code>2026-09-01</code>)</td></tr>
                        <tr><td>{{ $x('Limit', 'Sınır') }}</td><td>{{ $x('120 requests a minute per key', 'Anahtar başına dakikada 120 istek') }}</td></tr>
                    </tbody>
                </table>
            </div>
            <h4>{{ $x('Every answer looks like this', 'Her yanıt bu biçimdedir') }}</h4>
            <div class="code"><pre><code>{ "status": true,  "message": "",          "data": { ... } }   // {{ $x('success', 'başarılı') }}
{ "status": false, "message": "not_found", "data": null }      // {{ $x('error', 'hata') }}</code></pre></div>
            <h4>{{ $x('What the key can reach', 'Anahtar nelere erişir') }}</h4>
            <ul>
                <li>{{ $x('Every teacher who holds a place in your package now. Removed teachers, and those who have not signed up yet, are not included.', 'Paketinizde şu anda yeri olan tüm öğretmenler. Çıkardığınız ya da henüz kayıt olmamış öğretmenler dahil değildir.') }}</li>
                <li>{{ $x('To include your own classes, add your own e-mail address to the list.', 'Kendi sınıflarınız da görünsün istiyorsanız kendi e-posta adresinizi de listeye ekleyin.') }}</li>
                <li>{{ $x('It stops working when the package ends, and works again when you renew.', 'Paket bitince çalışmaz, yenileyince yeniden çalışır.') }}</li>
            </ul>
            <p class="note" data-warn>{{ $x(
                'The key gives access to student names. Use it only on your server, never in a web page or mobile app. If it may have leaked, delete it on your profile. You can have up to 5 keys.',
                'Anahtar öğrenci adlarına erişim verir. Yalnızca sunucunuzda kullanın; web sayfasına veya mobil uygulamaya koymayın. Sızmış olabilirse profilinizden silin. En çok 5 anahtarınız olabilir.'
            ) }}</p>
        </section>

        @foreach ($groups as $group => $label)
        <h2>{{ $label }}</h2>
        @if ($group === 'classes')
        <p>{{ $x('A class id is unique only for its own teacher, so a class is always addressed with both the teacher id and the class id.', 'Sınıf kimliği yalnızca kendi öğretmeni için tekildir; bu yüzden sınıf her zaman öğretmen kimliği ve sınıf kimliği ile birlikte belirtilir.') }}</p>
        @endif
        @if ($group === 'students')
        <p class="note">{{ $x(
            'The teacher sees your change the next time the app is opened or reloaded. If the teacher saves from a screen that was already open, that later save replaces yours.',
            'Öğretmen değişikliğinizi uygulamayı bir sonraki açışında ya da yenilediğinde görür. O sırada açık olan bir ekrandan kayıt yaparsa, sonraki o kayıt sizinkinin yerine geçer.'
        ) }}</p>
        @endif
        @foreach ($endpoints as $e)
        @continue($e['group'] !== $group)
        <article class="endpoint" id="{{ $e['id'] }}">
            <h3>{{ $e['title'] }}</h3>
            <div class="path"><span class="verb" data-verb="{{ $e['verb'] }}">{{ $e['verb'] }}</span><code>/api/v1{{ $e['path'] }}</code></div>
            <p>{!! $e['about'] !!}</p>

            @foreach (['params' => $x('Address parts', 'Adresteki değerler'), 'query' => $x('Filters (query string)', 'Filtreler (sorgu parametreleri)'), 'body' => $x('Body (JSON)', 'Gövde (JSON)')] as $kind => $heading)
            @isset($e[$kind])
            <h4>{{ $heading }}</h4>
            <div class="table">
                <table>
                    <thead><tr><th>{{ $x('Name', 'Ad') }}</th><th>{{ $x('Type', 'Tür') }}</th><th>{{ $x('Description', 'Açıklama') }}</th></tr></thead>
                    <tbody>
                    @foreach ($e[$kind] as [$field, $type, $must, $text])
                        <tr>
                            <td><code>{{ $field }}</code><span class="req" @if ($must) data-required @endif>{{ $must ? $required : $optional }}</span></td>
                            <td>{{ $type }}</td>
                            <td>{!! $text !!}</td>
                        </tr>
                    @endforeach
                    </tbody>
                </table>
            </div>
            @endisset
            @endforeach

            <h4>{{ $x('Example request', 'Örnek istek') }}</h4>
            <div class="code">
                <div class="code-bar"><span>cURL</span><button type="button" class="copy">{{ $x('Copy', 'Kopyala') }}</button></div>
                <pre><code>{{ $e['request'] }}</code></pre>
            </div>

            <details class="sample" @if ($e['verb'] === 'GET') open @endif>
                <summary>{{ $x('Example response', 'Örnek yanıt') }}</summary>
                <div class="code">
                    <div class="code-bar"><span>JSON</span><button type="button" class="copy">{{ $x('Copy', 'Kopyala') }}</button></div>
                    <pre><code>{{ $e['response'] }}</code></pre>
                </div>
            </details>

            @isset($e['fields'])
            <h4>{{ $x('Fields in the response', 'Yanıttaki alanlar') }}</h4>
            <div class="table">
                <table>
                    <tbody>
                    @foreach ($e['fields'] as [$field, $text])
                        <tr><td><code>{{ $field }}</code></td><td>{!! $text !!}</td></tr>
                    @endforeach
                    </tbody>
                </table>
            </div>
            @endisset
        </article>
        @endforeach
        @endforeach

        <section id="errors">
            <h2>{{ $x('Errors', 'Hata kodları') }}</h2>
            <div class="table">
                <table>
                    <thead><tr><th>HTTP / <code>message</code></th><th>{{ $x('Why', 'Neden') }}</th><th>{{ $x('What to do', 'Ne yapmalı') }}</th></tr></thead>
                    <tbody>
                    @foreach ($errors as [$status, $code, $why, $fix])
                        <tr><td><b>{{ $status }}</b> <code>{{ $code }}</code></td><td>{{ $why }}</td><td>{!! $fix !!}</td></tr>
                    @endforeach
                    </tbody>
                </table>
            </div>
        </section>

        <footer>
            <a href="/{{ $tr ? '?lang=tr' : '' }}">{{ $name }}</a>
            <a href="/privacy">{{ $x('Privacy', 'Gizlilik') }}</a>
            <a href="mailto:{{ config('seo.contact_email') }}">{{ config('seo.contact_email') }}</a>
            <p class="copyright">&copy; 2026 Nokta Parantez</p>
        </footer>
    </main>
</div>

<script>
    (function () {
        var all = function (selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); };
        var copied = @json($x('Copied', 'Kopyalandı'));

        all('.copy').forEach(function (button) {
            var label = button.textContent;
            button.addEventListener('click', function () {
                if (!navigator.clipboard) return;
                navigator.clipboard.writeText(button.closest('.code').querySelector('pre').textContent).then(function () {
                    button.textContent = copied;
                    setTimeout(function () { button.textContent = label; }, 1500);
                });
            });
        });

        all('[data-tab]').forEach(function (tab) {
            tab.addEventListener('click', function () {
                all('[data-tab]').forEach(function (other) { other.setAttribute('aria-selected', other === tab ? 'true' : 'false'); });
                all('[data-panel]').forEach(function (panel) { panel.hidden = panel.dataset.panel !== tab.dataset.tab; });
            });
        });

        // On a narrow screen the contents start closed and close again after a choice.
        var side = document.querySelector('.side');
        var narrow = window.matchMedia('(max-width: 56rem)');
        var fit = function () { side.open = !narrow.matches; };
        narrow.addEventListener('change', fit);
        fit();
        side.addEventListener('click', function (event) { if (narrow.matches && event.target.closest('a')) side.open = false; });

        // The contents mark the part being read: the last one whose top has passed the bar.
        var links = all('a', side);
        var mark = function () {
            var current = links[0];
            links.forEach(function (link) {
                var part = document.querySelector(link.getAttribute('href'));
                if (part && part.getBoundingClientRect().top < 120) current = link;
            });
            links.forEach(function (link) {
                if (link === current) link.setAttribute('aria-current', 'location');
                else link.removeAttribute('aria-current');
            });
        };
        window.addEventListener('scroll', mark, { passive: true });
        mark();
    })();
</script>
</body>
</html>
