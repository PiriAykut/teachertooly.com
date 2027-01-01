# Play sürüm notları

Sürüm notu istendiğinde aşağıdaki yapıda, **tek bir `text` kod bloğu** olarak verilir; Play Console'daki kutuya olduğu gibi yapıştırılır.

- Dil etiketleri ve sırası değişmez: `en-US`, `ar`, `bn-BD`, `de-DE`, `es-ES`, `fr-FR`, `hi-IN`, `id`, `ja-JP`, `pt-BR`, `ru-RU`, `tr-TR`, `ur`.
- Her dil `<etiket>` ile açılır, `</etiket>` ile kapanır; arada boş satır yok.
- İçerik: bir başlık satırı, ardından `•` ile başlayan kısa maddeler.
- Dil başına en çok 500 karakter.
- Her dilin metni `<klasör>/release-notes.txt` dosyasında da tutulur (klasör: `en`, `ar`, `bn`, `de`, `es`, `fr`, `hi`, `id`, `ja`, `pt`, `ru`, `tr`, `ur`).
- Yeni sürümde notlar yalnızca o sürümde değişenleri anlatır ve koddan doğrulanır.

## Son kullanılan (1.0.0, versionCode 5)

```text
<en-US>
What's new:
• Name Picker: an animated countdown (1–60 sec), a list of picked names, and nobody is picked twice until you reset
• Tools: search box added, and tools are now grouped by purpose
• Group Maker: groups appear after a countdown you set
• Name-City: draw letters, start and stop the time from your phone
• Dice: last rolls; Bingo: what was drawn; Brain Break: moves don't repeat until all are shown
</en-US>
<ar>
الجديد:
• اختيار اسم: عدّ تنازلي متحرك (١–٦٠ ثانية) وقائمة بالأسماء المختارة، ولا يتكرر اسم حتى تعيد الضبط
• الأدوات: خانة بحث، والأدوات مرتبة حسب الغرض
• تكوين المجموعات: تظهر المجموعات بعد عدّ تنازلي تحدده
• اسم، مدينة: اسحب الحروف وابدأ الوقت وأوقفه من هاتفك
• النرد: آخر الرميات؛ بنغو: ما سُحب سابقًا؛ الاستراحة: لا تتكرر الحركات حتى تظهر كلها
</ar>
<bn-BD>
নতুন কী:
• নাম বাছাই: অ্যানিমেটেড কাউন্টডাউন (১–৬০ সেকেন্ড), বাছাই করা নামের তালিকা; রিসেট না করা পর্যন্ত কেউ দুবার নয়
• টুল: সার্চ বক্স, আর টুলগুলো কাজ অনুযায়ী সাজানো
• দল তৈরি: আপনার ঠিক করা কাউন্টডাউনের পর দল দেখা যায়
• নাম-শহর: ফোন থেকে অক্ষর তুলুন, সময় চালু ও বন্ধ করুন
• ছক্কা: শেষ চালগুলো; বিঙ্গো: আগে যা উঠেছে; বিরতি: সব দেখানোর আগে ব্যায়াম ফিরে আসে না
</bn-BD>
<de-DE>
Neu:
• Zufallsname: animierter Countdown (1–60 Sek.), Liste der Ausgewählten, niemand kommt doppelt dran, bis du zurücksetzt
• Werkzeuge: mit Suchfeld und nach Zweck gruppiert
• Gruppenbildung: Gruppen erscheinen nach einem einstellbaren Countdown
• Stadt, Land, Fluss: Buchstaben ziehen, Zeit starten und stoppen per Handy
• Würfel: letzte Würfe; Bingo: bisher Gezogenes; Bewegungspause: Übungen erst wiederholt, wenn alle dran waren
</de-DE>
<es-ES>
Novedades:
• Sorteo de nombres: cuenta atrás animada (1–60 s), lista de elegidos y nadie se repite hasta que reinicies
• Herramientas: con buscador y agrupadas por finalidad
• Creador de grupos: los grupos aparecen tras una cuenta atrás ajustable
• Basta: saca letras, inicia y detén el tiempo desde el móvil
• Dados: últimas tiradas; Bingo: lo ya sacado; Pausa activa: los ejercicios no se repiten hasta que salgan todos
</es-ES>
<fr-FR>
Nouveautés :
• Tirage au sort : compte à rebours animé (1–60 s), liste des élèves choisis, aucun doublon avant la remise à zéro
• Outils : champ de recherche et classement par usage
• Créateur de groupes : les groupes s'affichent après un compte à rebours réglable
• Petit bac : tirez les lettres, lancez et arrêtez le temps depuis le téléphone
• Dés : derniers lancers ; Loto : tirages précédents ; Pause : pas de répétition avant d'avoir tout vu
</fr-FR>
<hi-IN>
नया क्या है:
• नाम चुनें: एनिमेटेड काउंटडाउन (1–60 सेकंड), चुने गए नामों की सूची; रीसेट करने तक कोई नाम दोबारा नहीं
• टूल: खोज बॉक्स, और टूल अब काम के अनुसार समूहों में
• समूह बनाएँ: आपके तय काउंटडाउन के बाद समूह दिखते हैं
• नाम-शहर: फ़ोन से अक्षर निकालें, समय शुरू करें और रोकें
• पासा: पिछले पासे; बिंगो: पहले निकले; ब्रेक: सब दिखने तक गतिविधि दोबारा नहीं आती
</hi-IN>
<id>
Yang baru:
• Pemilih Nama: hitung mundur animasi (1–60 detik), daftar nama terpilih, tak ada yang terpilih dua kali sampai diatur ulang
• Alat: ada kotak pencarian dan dikelompokkan menurut tujuan
• Pembuat Kelompok: kelompok muncul setelah hitung mundur yang Anda atur
• Kota Negara: undi huruf, mulai dan hentikan waktu dari ponsel
• Dadu: lemparan terakhir; Bingo: yang sudah keluar; Jeda Gerak: gerakan tak berulang sebelum semua tampil
</id>
<ja-JP>
新機能：
• 名前ルーレット：アニメーション付きカウントダウン（1〜60秒）と選ばれた人の一覧。リセットするまで同じ人は選ばれません
• ツール：検索ボックスを追加し、目的別に整理
• グループ分け：設定した秒数のカウントダウン後に発表
• ことば集め：スマホから文字を引き、時間の開始と停止ができます
• サイコロは最近の目、ビンゴは出たものを表示。体ほぐしは全種類が出るまで重複なし
</ja-JP>
<pt-BR>
Novidades:
• Sorteio de Nomes: contagem regressiva animada (1–60 s), lista dos sorteados e ninguém se repete até você zerar
• Ferramentas: com busca e agrupadas por finalidade
• Formar Grupos: os grupos aparecem após uma contagem ajustável
• Stop: sorteie letras, inicie e pare o tempo pelo celular
• Dados: últimos lançamentos; Bingo: o que já saiu; Pausa ativa: os exercícios só se repetem depois que todos aparecem
</pt-BR>
<ru-RU>
Что нового:
• Выбор имени: анимированный отсчёт (1–60 с), список выбранных, без повторов до сброса
• Инструменты: поиск и группы по назначению
• Деление на группы: группы появляются после отсчёта, который вы задаёте
• Города и имена: тяните буквы, запускайте и останавливайте время с телефона
• Кубики: последние броски; Лото: что уже выпало; Разминка: упражнения не повторяются, пока не показаны все
</ru-RU>
<tr-TR>
Yenilikler:
• İsim Seçici: animasyonlu geri sayım (1–60 sn), seçilenler listesi; sıfırlayana kadar aynı isim tekrar seçilmez
• Araçlar: arama kutusu eklendi, araçlar amacına göre gruplandı
• Grup Oluşturucu: gruplar ayarladığınız geri sayımdan sonra görünür
• İsim Şehir: telefondan harf çekin, süreyi başlatın ve durdurun
• Zar: son atışlar; Tombala: önceki çekilenler; Beyin Molası: hepsi gösterilmeden hareket tekrarlanmaz
</tr-TR>
<ur>
نیا کیا ہے:
• نام چنیں: متحرک الٹی گنتی (1–60 سیکنڈ)، چنے گئے ناموں کی فہرست؛ ری سیٹ تک کوئی نام دوبارہ نہیں
• ٹولز: تلاش کا خانہ، اور ٹولز اب مقصد کے لحاظ سے گروپوں میں
• گروپ بنائیں: گروپ آپ کی مقررہ الٹی گنتی کے بعد ظاہر ہوتے ہیں
• نام شہر: فون سے حرف نکالیں، وقت شروع کریں اور روکیں
• پانسا: پچھلی باریاں؛ بنگو: پہلے نکلے ہوئے؛ وقفہ: سب دکھائے جانے تک حرکت دوبارہ نہیں آتی
</ur>
```
