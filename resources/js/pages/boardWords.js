// The words inside the chart, formula and document tools, kept beside them.

const en = {
  bar: "Bars", line: "Line", pie: "Pie", func: "Function", title: "Title", data: "Data, one per line", dataPlaceholder: "Monday: 12\nTuesday: 18\nWednesday: 9",
  funcs: "Functions of x, one per line", funcsPlaceholder: "y = x^2 - 4\ny = 2x + 1", show: "Show", edit: "Edit", other: "Other", range: "x range",
  badFunc: "Cannot draw: {line}", needData: "Write at least one line like “Apples: 5”. Negative values are not shown in a pie.",
  formulas: "Formulas, one per line", formulasPlaceholder: "x = (-b +- sqrt(b^2 - 4ac)) / (2a)\nA = pi r^2", mathHint: "Use ^ for powers, / for fractions, sqrt( ), root(3, x), pi, <=, >=, +-.",
  step: "Step by step", all: "All", prev: "Back", next: "Next",
  pick: "Open a file", note: "Shows text, pictures and tables. Animations, charts and special effects are not shown; for an exact copy, save as PDF.",
  opening: "Opening…", bad: "This file could not be opened.", old: "Old .ppt, .doc and .xls files are not supported. Save it as .pptx, .docx or .xlsx.", big: "The file is larger than 20 MB.",
  another: "Open another file", slide: "Slide {n} of {all}", bigger: "Bigger", smaller: "Smaller", sheet: "Sheet", cut: "Only the first {n} rows are shown.", missing: "This file is not on this device.", full: "Full screen",
  only: "This tool opens {ext} files only.", forSlides: "Presentation, slide by slide", forDoc: "Text document, as a reading page", forSheets: "Tables, sheet by sheet", slideWord: "Slide",
  locked: "This file has a password. Remove it and save again.", unsupported: "Chart or diagram: not shown here",
  reading: "Reading the file", sending: "Sending to paired devices", getting: "Downloading the file",
};

const tr = {
  bar: "Sütun", line: "Çizgi", pie: "Daire", func: "Fonksiyon", title: "Başlık", data: "Veriler, her satıra bir tane", dataPlaceholder: "Pazartesi: 12\nSalı: 18\nÇarşamba: 9",
  funcs: "x'e bağlı fonksiyonlar, her satıra bir tane", funcsPlaceholder: "y = x^2 - 4\ny = 2x + 1", show: "Göster", edit: "Düzenle", other: "Diğer", range: "x aralığı",
  badFunc: "Çizilemiyor: {line}", needData: "En az bir satır yazın, örneğin “Elma: 5”. Daire grafikte eksi değerler gösterilmez.",
  formulas: "İfadeler, her satıra bir tane", formulasPlaceholder: "x = (-b +- sqrt(b^2 - 4ac)) / (2a)\nA = pi r^2", mathHint: "Üs için ^, kesir için /, sqrt( ), root(3, x), pi, <=, >=, +- kullanın.",
  step: "Adım adım", all: "Hepsi", prev: "Geri", next: "İleri",
  pick: "Dosya aç", note: "Yazı, resim ve tablolar gösterilir. Animasyonlar, grafikler ve özel efektler gösterilmez; birebir görünüm için PDF olarak kaydedin.",
  opening: "Açılıyor…", bad: "Bu dosya açılamadı.", old: "Eski .ppt, .doc ve .xls dosyaları desteklenmiyor. .pptx, .docx veya .xlsx olarak kaydedin.", big: "Dosya 20 MB'tan büyük.",
  another: "Başka dosya aç", slide: "{all} slayttan {n}.", bigger: "Büyüt", smaller: "Küçült", sheet: "Sayfa", cut: "Yalnızca ilk {n} satır gösteriliyor.", missing: "Bu dosya bu cihazda yok.", full: "Tam ekran",
  only: "Bu araç yalnızca {ext} dosyası açar.", forSlides: "Sunum: slayt slayt gösterilir", forDoc: "Yazı belgesi: okuma sayfası olarak", forSheets: "Tablo: sayfa sayfa gösterilir", slideWord: "Slayt",
  locked: "Bu dosya şifreli. Şifresini kaldırıp yeniden kaydedin.", unsupported: "Grafik veya diyagram: burada gösterilemiyor",
  reading: "Dosya okunuyor", sending: "Eşleşen cihazlara gönderiliyor", getting: "Dosya indiriliyor",
};

const es = {
  bar: "Barras", line: "Línea", pie: "Sectores", func: "Función", title: "Título", data: "Datos, uno por línea", dataPlaceholder: "Lunes: 12\nMartes: 18\nMiércoles: 9",
  funcs: "Funciones de x, una por línea", funcsPlaceholder: "y = x^2 - 4\ny = 2x + 1", show: "Mostrar", edit: "Editar", other: "Otros", range: "Intervalo de x",
  badFunc: "No se puede dibujar: {line}", needData: "Escribe al menos una línea como “Manzanas: 5”. Los sectores no muestran valores negativos.",
  formulas: "Fórmulas, una por línea", formulasPlaceholder: "x = (-b +- sqrt(b^2 - 4ac)) / (2a)\nA = pi r^2", mathHint: "Usa ^ para potencias, / para fracciones, sqrt( ), root(3, x), pi, <=, >=, +-.",
  step: "Paso a paso", all: "Todo", prev: "Atrás", next: "Siguiente",
  pick: "Abrir un archivo", note: "Muestra texto, imágenes y tablas. No muestra animaciones, gráficos ni efectos; para una copia exacta, guárdalo como PDF.",
  opening: "Abriendo…", bad: "No se pudo abrir este archivo.", old: "Los archivos antiguos .ppt, .doc y .xls no se admiten. Guárdalo como .pptx, .docx o .xlsx.", big: "El archivo supera los 20 MB.",
  another: "Abrir otro archivo", slide: "Diapositiva {n} de {all}", bigger: "Más grande", smaller: "Más pequeño", sheet: "Hoja", cut: "Solo se muestran las primeras {n} filas.", missing: "Este archivo no está en este dispositivo.", full: "Pantalla completa",
  only: "Esta herramienta solo abre archivos {ext}.", forSlides: "Presentación, diapositiva a diapositiva", forDoc: "Documento de texto, como página de lectura", forSheets: "Tablas, hoja por hoja", slideWord: "Diapositiva",
  locked: "El archivo tiene contraseña. Quítala y guárdalo de nuevo.", unsupported: "Gráfico o diagrama: no se muestra aquí",
  reading: "Leyendo el archivo", sending: "Enviando a los dispositivos", getting: "Descargando el archivo",
};

const de = {
  bar: "Säulen", line: "Linie", pie: "Kreis", func: "Funktion", title: "Titel", data: "Daten, eine pro Zeile", dataPlaceholder: "Montag: 12\nDienstag: 18\nMittwoch: 9",
  funcs: "Funktionen von x, eine pro Zeile", funcsPlaceholder: "y = x^2 - 4\ny = 2x + 1", show: "Zeigen", edit: "Bearbeiten", other: "Sonstige", range: "x-Bereich",
  badFunc: "Nicht zeichenbar: {line}", needData: "Schreibe mindestens eine Zeile wie „Äpfel: 5“. Im Kreisdiagramm erscheinen keine negativen Werte.",
  formulas: "Formeln, eine pro Zeile", formulasPlaceholder: "x = (-b +- sqrt(b^2 - 4ac)) / (2a)\nA = pi r^2", mathHint: "^ für Potenzen, / für Brüche, sqrt( ), root(3, x), pi, <=, >=, +-.",
  step: "Schritt für Schritt", all: "Alle", prev: "Zurück", next: "Weiter",
  pick: "Datei öffnen", note: "Zeigt Text, Bilder und Tabellen. Animationen, Diagramme und Effekte fehlen; für eine genaue Kopie als PDF speichern.",
  opening: "Wird geöffnet…", bad: "Diese Datei konnte nicht geöffnet werden.", old: "Alte .ppt-, .doc- und .xls-Dateien werden nicht unterstützt. Speichere als .pptx, .docx oder .xlsx.", big: "Die Datei ist größer als 20 MB.",
  another: "Andere Datei öffnen", slide: "Folie {n} von {all}", bigger: "Größer", smaller: "Kleiner", sheet: "Blatt", cut: "Es werden nur die ersten {n} Zeilen gezeigt.", missing: "Diese Datei ist nicht auf diesem Gerät.", full: "Vollbild",
  only: "Dieses Werkzeug öffnet nur {ext}-Dateien.", forSlides: "Präsentation, Folie für Folie", forDoc: "Textdokument als Leseseite", forSheets: "Tabellen, Blatt für Blatt", slideWord: "Folie",
  locked: "Die Datei ist mit einem Kennwort geschützt. Bitte entfernen und neu speichern.", unsupported: "Diagramm: wird hier nicht angezeigt",
  reading: "Datei wird gelesen", sending: "Wird an gekoppelte Geräte gesendet", getting: "Datei wird geladen",
};

const fr = {
  bar: "Barres", line: "Courbe", pie: "Secteurs", func: "Fonction", title: "Titre", data: "Données, une par ligne", dataPlaceholder: "Lundi : 12\nMardi : 18\nMercredi : 9",
  funcs: "Fonctions de x, une par ligne", funcsPlaceholder: "y = x^2 - 4\ny = 2x + 1", show: "Afficher", edit: "Modifier", other: "Autres", range: "Intervalle de x",
  badFunc: "Impossible à tracer : {line}", needData: "Écrivez au moins une ligne comme « Pommes : 5 ». Les valeurs négatives n'apparaissent pas en secteurs.",
  formulas: "Formules, une par ligne", formulasPlaceholder: "x = (-b +- sqrt(b^2 - 4ac)) / (2a)\nA = pi r^2", mathHint: "^ pour les puissances, / pour les fractions, sqrt( ), root(3, x), pi, <=, >=, +-.",
  step: "Pas à pas", all: "Tout", prev: "Retour", next: "Suivant",
  pick: "Ouvrir un fichier", note: "Affiche le texte, les images et les tableaux. Pas les animations, graphiques ni effets ; pour une copie exacte, enregistrez en PDF.",
  opening: "Ouverture…", bad: "Impossible d'ouvrir ce fichier.", old: "Les anciens fichiers .ppt, .doc et .xls ne sont pas pris en charge. Enregistrez en .pptx, .docx ou .xlsx.", big: "Le fichier dépasse 20 Mo.",
  another: "Ouvrir un autre fichier", slide: "Diapositive {n} sur {all}", bigger: "Agrandir", smaller: "Réduire", sheet: "Feuille", cut: "Seules les {n} premières lignes sont affichées.", missing: "Ce fichier n'est pas sur cet appareil.", full: "Plein écran",
  only: "Cet outil ouvre seulement les fichiers {ext}.", forSlides: "Présentation, diapo par diapo", forDoc: "Document texte, en page de lecture", forSheets: "Tableaux, feuille par feuille", slideWord: "Diapo",
  locked: "Ce fichier est protégé par un mot de passe. Retirez-le et enregistrez à nouveau.", unsupported: "Graphique ou diagramme : non affiché ici",
  reading: "Lecture du fichier", sending: "Envoi aux appareils associés", getting: "Téléchargement du fichier",
};

const pt = {
  bar: "Colunas", line: "Linha", pie: "Pizza", func: "Função", title: "Título", data: "Dados, um por linha", dataPlaceholder: "Segunda: 12\nTerça: 18\nQuarta: 9",
  funcs: "Funções de x, uma por linha", funcsPlaceholder: "y = x^2 - 4\ny = 2x + 1", show: "Mostrar", edit: "Editar", other: "Outros", range: "Intervalo de x",
  badFunc: "Não dá para desenhar: {line}", needData: "Escreva pelo menos uma linha como “Maçãs: 5”. Valores negativos não aparecem na pizza.",
  formulas: "Fórmulas, uma por linha", formulasPlaceholder: "x = (-b +- sqrt(b^2 - 4ac)) / (2a)\nA = pi r^2", mathHint: "Use ^ para potências, / para frações, sqrt( ), root(3, x), pi, <=, >=, +-.",
  step: "Passo a passo", all: "Tudo", prev: "Voltar", next: "Avançar",
  pick: "Abrir arquivo", note: "Mostra texto, imagens e tabelas. Não mostra animações, gráficos nem efeitos; para uma cópia exata, salve como PDF.",
  opening: "Abrindo…", bad: "Não foi possível abrir este arquivo.", old: "Arquivos antigos .ppt, .doc e .xls não são aceitos. Salve como .pptx, .docx ou .xlsx.", big: "O arquivo passa de 20 MB.",
  another: "Abrir outro arquivo", slide: "Slide {n} de {all}", bigger: "Maior", smaller: "Menor", sheet: "Planilha", cut: "Só as primeiras {n} linhas são mostradas.", missing: "Este arquivo não está neste aparelho.", full: "Tela cheia",
  only: "Esta ferramenta abre apenas arquivos {ext}.", forSlides: "Apresentação, slide a slide", forDoc: "Documento de texto, como página de leitura", forSheets: "Tabelas, planilha por planilha", slideWord: "Slide",
  locked: "O arquivo tem senha. Remova-a e salve novamente.", unsupported: "Gráfico ou diagrama: não é mostrado aqui",
  reading: "Lendo o arquivo", sending: "Enviando aos aparelhos pareados", getting: "Baixando o arquivo",
};

const ru = {
  bar: "Столбцы", line: "Линия", pie: "Круговая", func: "Функция", title: "Заголовок", data: "Данные, по одной строке", dataPlaceholder: "Понедельник: 12\nВторник: 18\nСреда: 9",
  funcs: "Функции от x, по одной в строке", funcsPlaceholder: "y = x^2 - 4\ny = 2x + 1", show: "Показать", edit: "Изменить", other: "Другое", range: "Диапазон x",
  badFunc: "Не получается построить: {line}", needData: "Напишите хотя бы одну строку вида «Яблоки: 5». Отрицательные значения на круговой не показываются.",
  formulas: "Формулы, по одной в строке", formulasPlaceholder: "x = (-b +- sqrt(b^2 - 4ac)) / (2a)\nA = pi r^2", mathHint: "^ — степень, / — дробь, sqrt( ), root(3, x), pi, <=, >=, +-.",
  step: "По шагам", all: "Все", prev: "Назад", next: "Далее",
  pick: "Открыть файл", note: "Показываются текст, картинки и таблицы. Анимации, диаграммы и эффекты — нет; для точного вида сохраните в PDF.",
  opening: "Открывается…", bad: "Не удалось открыть файл.", old: "Старые файлы .ppt, .doc и .xls не поддерживаются. Сохраните как .pptx, .docx или .xlsx.", big: "Файл больше 20 МБ.",
  another: "Открыть другой файл", slide: "Слайд {n} из {all}", bigger: "Крупнее", smaller: "Мельче", sheet: "Лист", cut: "Показаны только первые {n} строк.", missing: "Этого файла нет на устройстве.", full: "На весь экран",
  only: "Этот инструмент открывает только файлы {ext}.", forSlides: "Презентация, слайд за слайдом", forDoc: "Текстовый документ, как страница для чтения", forSheets: "Таблицы, лист за листом", slideWord: "Слайд",
  locked: "Файл защищён паролем. Снимите пароль и сохраните снова.", unsupported: "Диаграмма или схема: здесь не отображается",
  reading: "Чтение файла", sending: "Отправка на связанные устройства", getting: "Загрузка файла",
};

const ar = {
  bar: "أعمدة", line: "خط", pie: "دائرة", func: "دالة", title: "العنوان", data: "البيانات، قيمة في كل سطر", dataPlaceholder: "الاثنين: 12\nالثلاثاء: 18\nالأربعاء: 9",
  funcs: "دوال في x، دالة في كل سطر", funcsPlaceholder: "y = x^2 - 4\ny = 2x + 1", show: "عرض", edit: "تعديل", other: "أخرى", range: "مجال x",
  badFunc: "تعذّر الرسم: {line}", needData: "اكتب سطرًا واحدًا على الأقل مثل «تفاح: 5». لا تظهر القيم السالبة في الدائرة.",
  formulas: "الصيغ، صيغة في كل سطر", formulasPlaceholder: "x = (-b +- sqrt(b^2 - 4ac)) / (2a)\nA = pi r^2", mathHint: "استخدم ^ للأس و / للكسر و sqrt( ) و root(3, x) و pi و <= و >= و +-.",
  step: "خطوة بخطوة", all: "الكل", prev: "السابق", next: "التالي",
  pick: "فتح ملف", note: "تظهر النصوص والصور والجداول. لا تظهر الحركات والمخططات والمؤثرات؛ للحصول على نسخة مطابقة احفظه بصيغة PDF.",
  opening: "جارٍ الفتح…", bad: "تعذّر فتح هذا الملف.", old: "ملفات ‎.ppt و‎.doc و‎.xls القديمة غير مدعومة. احفظه بصيغة ‎.pptx أو ‎.docx أو ‎.xlsx.", big: "الملف أكبر من 20 ميغابايت.",
  another: "فتح ملف آخر", slide: "الشريحة {n} من {all}", bigger: "تكبير", smaller: "تصغير", sheet: "ورقة", cut: "تظهر أول {n} صف فقط.", missing: "هذا الملف غير موجود على هذا الجهاز.", full: "ملء الشاشة",
  only: "تفتح هذه الأداة ملفات {ext} فقط.", forSlides: "عرض تقديمي، شريحة بشريحة", forDoc: "مستند نصي في صفحة للقراءة", forSheets: "جداول، ورقة بورقة", slideWord: "الشريحة",
  locked: "الملف محمي بكلمة مرور. أزلها ثم احفظ من جديد.", unsupported: "مخطط أو رسم بياني: لا يظهر هنا",
  reading: "جارٍ قراءة الملف", sending: "جارٍ الإرسال إلى الأجهزة المقترنة", getting: "جارٍ تنزيل الملف",
};

const hi = {
  bar: "स्तंभ", line: "रेखा", pie: "वृत्त", func: "फलन", title: "शीर्षक", data: "आँकड़े, हर पंक्ति में एक", dataPlaceholder: "सोमवार: 12\nमंगलवार: 18\nबुधवार: 9",
  funcs: "x के फलन, हर पंक्ति में एक", funcsPlaceholder: "y = x^2 - 4\ny = 2x + 1", show: "दिखाएँ", edit: "बदलें", other: "अन्य", range: "x की सीमा",
  badFunc: "नहीं बन सका: {line}", needData: "कम से कम एक पंक्ति लिखें, जैसे “सेब: 5”। वृत्त आलेख में ऋणात्मक मान नहीं दिखते।",
  formulas: "सूत्र, हर पंक्ति में एक", formulasPlaceholder: "x = (-b +- sqrt(b^2 - 4ac)) / (2a)\nA = pi r^2", mathHint: "घात के लिए ^, भिन्न के लिए /, sqrt( ), root(3, x), pi, <=, >=, +- लिखें।",
  step: "एक-एक कदम", all: "सभी", prev: "पीछे", next: "आगे",
  pick: "फ़ाइल खोलें", note: "लिखावट, चित्र और तालिकाएँ दिखती हैं। एनिमेशन, चार्ट और विशेष प्रभाव नहीं; हूबहू रूप के लिए PDF में सहेजें।",
  opening: "खुल रही है…", bad: "यह फ़ाइल नहीं खुल सकी।", old: "पुरानी .ppt, .doc और .xls फ़ाइलें नहीं चलतीं। .pptx, .docx या .xlsx में सहेजें।", big: "फ़ाइल 20 MB से बड़ी है।",
  another: "दूसरी फ़ाइल खोलें", slide: "स्लाइड {n} / {all}", bigger: "बड़ा", smaller: "छोटा", sheet: "शीट", cut: "केवल पहली {n} पंक्तियाँ दिख रही हैं।", missing: "यह फ़ाइल इस उपकरण पर नहीं है।", full: "पूरी स्क्रीन",
  only: "यह उपकरण केवल {ext} फ़ाइलें खोलता है।", forSlides: "प्रस्तुति, एक-एक स्लाइड", forDoc: "लिखित दस्तावेज़, पढ़ने के पन्ने जैसा", forSheets: "तालिकाएँ, एक-एक शीट", slideWord: "स्लाइड",
  locked: "फ़ाइल पर पासवर्ड है। उसे हटाकर फिर सहेजें।", unsupported: "चार्ट या आरेख: यहाँ नहीं दिखता",
  reading: "फ़ाइल पढ़ी जा रही है", sending: "जुड़े उपकरणों को भेजी जा रही है", getting: "फ़ाइल उतारी जा रही है",
};

const bn = {
  bar: "স্তম্ভ", line: "রেখা", pie: "বৃত্ত", func: "ফাংশন", title: "শিরোনাম", data: "তথ্য, প্রতি লাইনে একটি", dataPlaceholder: "সোমবার: 12\nমঙ্গলবার: 18\nবুধবার: 9",
  funcs: "x-এর ফাংশন, প্রতি লাইনে একটি", funcsPlaceholder: "y = x^2 - 4\ny = 2x + 1", show: "দেখান", edit: "বদলান", other: "অন্যান্য", range: "x-এর সীমা",
  badFunc: "আঁকা যাচ্ছে না: {line}", needData: "অন্তত একটি লাইন লিখুন, যেমন “আপেল: 5”। বৃত্ত চিত্রে ঋণাত্মক মান দেখায় না।",
  formulas: "সূত্র, প্রতি লাইনে একটি", formulasPlaceholder: "x = (-b +- sqrt(b^2 - 4ac)) / (2a)\nA = pi r^2", mathHint: "ঘাতের জন্য ^, ভগ্নাংশের জন্য /, sqrt( ), root(3, x), pi, <=, >=, +- লিখুন।",
  step: "ধাপে ধাপে", all: "সব", prev: "পেছনে", next: "পরে",
  pick: "ফাইল খুলুন", note: "লেখা, ছবি ও টেবিল দেখা যায়। অ্যানিমেশন, চার্ট ও বিশেষ প্রভাব নয়; হুবহু দেখতে PDF করে সংরক্ষণ করুন।",
  opening: "খোলা হচ্ছে…", bad: "ফাইলটি খোলা গেল না।", old: "পুরোনো .ppt, .doc ও .xls ফাইল চলে না। .pptx, .docx বা .xlsx করে সংরক্ষণ করুন।", big: "ফাইলটি ২০ MB-এর বেশি।",
  another: "অন্য ফাইল খুলুন", slide: "স্লাইড {n} / {all}", bigger: "বড়", smaller: "ছোট", sheet: "শিট", cut: "কেবল প্রথম {n}টি সারি দেখানো হচ্ছে।", missing: "ফাইলটি এই যন্ত্রে নেই।", full: "পূর্ণ পর্দা",
  only: "এই টুল কেবল {ext} ফাইল খোলে।", forSlides: "উপস্থাপনা, একটি একটি স্লাইড", forDoc: "লেখার নথি, পড়ার পাতার মতো", forSheets: "টেবিল, একটি একটি শিট", slideWord: "স্লাইড",
  locked: "ফাইলটিতে পাসওয়ার্ড আছে। তা সরিয়ে আবার সংরক্ষণ করুন।", unsupported: "চার্ট বা ডায়াগ্রাম: এখানে দেখানো যায় না",
  reading: "ফাইল পড়া হচ্ছে", sending: "যুক্ত যন্ত্রে পাঠানো হচ্ছে", getting: "ফাইল নামানো হচ্ছে",
};

const id = {
  bar: "Batang", line: "Garis", pie: "Lingkaran", func: "Fungsi", title: "Judul", data: "Data, satu per baris", dataPlaceholder: "Senin: 12\nSelasa: 18\nRabu: 9",
  funcs: "Fungsi x, satu per baris", funcsPlaceholder: "y = x^2 - 4\ny = 2x + 1", show: "Tampilkan", edit: "Ubah", other: "Lainnya", range: "Rentang x",
  badFunc: "Tidak bisa digambar: {line}", needData: "Tulis setidaknya satu baris seperti “Apel: 5”. Nilai negatif tidak tampil pada diagram lingkaran.",
  formulas: "Rumus, satu per baris", formulasPlaceholder: "x = (-b +- sqrt(b^2 - 4ac)) / (2a)\nA = pi r^2", mathHint: "Pakai ^ untuk pangkat, / untuk pecahan, sqrt( ), root(3, x), pi, <=, >=, +-.",
  step: "Langkah demi langkah", all: "Semua", prev: "Kembali", next: "Lanjut",
  pick: "Buka berkas", note: "Menampilkan teks, gambar, dan tabel. Animasi, grafik, dan efek tidak tampil; untuk salinan persis, simpan sebagai PDF.",
  opening: "Membuka…", bad: "Berkas ini tidak bisa dibuka.", old: "Berkas lama .ppt, .doc, dan .xls tidak didukung. Simpan sebagai .pptx, .docx, atau .xlsx.", big: "Berkas lebih dari 20 MB.",
  another: "Buka berkas lain", slide: "Salindia {n} dari {all}", bigger: "Perbesar", smaller: "Perkecil", sheet: "Lembar", cut: "Hanya {n} baris pertama yang ditampilkan.", missing: "Berkas ini tidak ada di perangkat ini.", full: "Layar penuh",
  only: "Alat ini hanya membuka berkas {ext}.", forSlides: "Presentasi, salindia demi salindia", forDoc: "Dokumen teks, sebagai halaman baca", forSheets: "Tabel, lembar demi lembar", slideWord: "Salindia",
  locked: "Berkas ini berkata sandi. Hapus sandinya lalu simpan lagi.", unsupported: "Grafik atau diagram: tidak tampil di sini",
  reading: "Membaca berkas", sending: "Mengirim ke perangkat tersambung", getting: "Mengunduh berkas",
};

const ur = {
  bar: "ستون", line: "لکیر", pie: "دائرہ", func: "تفاعل", title: "عنوان", data: "اعداد و شمار، ہر سطر میں ایک", dataPlaceholder: "پیر: 12\nمنگل: 18\nبدھ: 9",
  funcs: "x کے تفاعل، ہر سطر میں ایک", funcsPlaceholder: "y = x^2 - 4\ny = 2x + 1", show: "دکھائیں", edit: "ترمیم", other: "دیگر", range: "x کی حد",
  badFunc: "نہیں بن سکا: {line}", needData: "کم از کم ایک سطر لکھیں، جیسے “سیب: 5”۔ دائرہ گراف میں منفی قدریں نہیں دکھتیں۔",
  formulas: "فارمولے، ہر سطر میں ایک", formulasPlaceholder: "x = (-b +- sqrt(b^2 - 4ac)) / (2a)\nA = pi r^2", mathHint: "قوت کے لیے ^، کسر کے لیے /، sqrt( )، root(3, x)، pi، <=، >=، +- لکھیں۔",
  step: "قدم بہ قدم", all: "سب", prev: "پیچھے", next: "آگے",
  pick: "فائل کھولیں", note: "متن، تصاویر اور جدول دکھتے ہیں۔ اینیمیشن، چارٹ اور خاص اثرات نہیں؛ ہو بہو شکل کے لیے PDF محفوظ کریں۔",
  opening: "کھل رہی ہے…", bad: "یہ فائل نہیں کھل سکی۔", old: "پرانی ‎.ppt، ‎.doc اور ‎.xls فائلیں معاون نہیں۔ ‎.pptx، ‎.docx یا ‎.xlsx میں محفوظ کریں۔", big: "فائل 20 MB سے بڑی ہے۔",
  another: "دوسری فائل کھولیں", slide: "سلائیڈ {n} از {all}", bigger: "بڑا", smaller: "چھوٹا", sheet: "شیٹ", cut: "صرف پہلی {n} قطاریں دکھائی جا رہی ہیں۔", missing: "یہ فائل اس آلے پر نہیں ہے۔", full: "پوری اسکرین",
  only: "یہ آلہ صرف {ext} فائلیں کھولتا ہے۔", forSlides: "پریزنٹیشن، ایک ایک سلائیڈ", forDoc: "تحریری دستاویز، پڑھنے کے صفحے کی طرح", forSheets: "جدول، ایک ایک شیٹ", slideWord: "سلائیڈ",
  locked: "فائل پر پاس ورڈ ہے۔ اسے ہٹا کر دوبارہ محفوظ کریں۔", unsupported: "چارٹ یا خاکہ: یہاں نہیں دکھتا",
  reading: "فائل پڑھی جا رہی ہے", sending: "منسلک آلات کو بھیجی جا رہی ہے", getting: "فائل ڈاؤن لوڈ ہو رہی ہے",
};

const ja = {
  bar: "棒", line: "折れ線", pie: "円", func: "関数", title: "タイトル", data: "データ（1行に1つ）", dataPlaceholder: "月曜: 12\n火曜: 18\n水曜: 9",
  funcs: "x の関数（1行に1つ）", funcsPlaceholder: "y = x^2 - 4\ny = 2x + 1", show: "表示", edit: "編集", other: "その他", range: "x の範囲",
  badFunc: "描けません: {line}", needData: "「りんご: 5」のような行を1つ以上入力してください。円グラフに負の値は表示されません。",
  formulas: "数式（1行に1つ）", formulasPlaceholder: "x = (-b +- sqrt(b^2 - 4ac)) / (2a)\nA = pi r^2", mathHint: "累乗は ^、分数は /、sqrt( )、root(3, x)、pi、<=、>=、+- が使えます。",
  step: "1つずつ", all: "すべて", prev: "戻る", next: "次へ",
  pick: "ファイルを開く", note: "文字・画像・表を表示します。アニメーション、グラフ、特殊効果は表示されません。正確な見た目には PDF で保存してください。",
  opening: "開いています…", bad: "このファイルは開けませんでした。", old: "古い .ppt .doc .xls には対応していません。.pptx .docx .xlsx で保存してください。", big: "ファイルが 20 MB を超えています。",
  another: "別のファイルを開く", slide: "スライド {n} / {all}", bigger: "大きく", smaller: "小さく", sheet: "シート", cut: "最初の {n} 行だけ表示しています。", missing: "このファイルはこの端末にありません。", full: "全画面",
  only: "このツールで開けるのは {ext} ファイルだけです。", forSlides: "プレゼン：スライドを1枚ずつ", forDoc: "文書：読みやすいページで", forSheets: "表：シートごとに", slideWord: "スライド",
  locked: "このファイルはパスワードで保護されています。解除して保存し直してください。", unsupported: "グラフや図：ここでは表示されません",
  reading: "ファイルを読み込み中", sending: "ペアリングした端末へ送信中", getting: "ファイルをダウンロード中",
};

const all = { en, tr, es, de, fr, pt, ru, ar, hi, bn, id, ur, ja };

export const boardWords = (lang) => (key, values = {}) => {
  const text = all[lang]?.[key] ?? en[key] ?? key;
  return Object.entries(values).reduce((out, [name, value]) => out.replace(`{${name}}`, value), text);
};
