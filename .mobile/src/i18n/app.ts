// Words only the app has. English and Turkish match the web's pairing page, which has no
// other languages; the rest are the app's own translations.
const en = {
  pairTitle: "Pair devices", pairLead: "Scan or type the code shown on the board.", join: "Connect",
  code: "8 Digit Pairing Code", name: "Device Name", namePlaceholder: "e.g. My phone", scan: "Scan QR code",
  camera: "Camera access is needed to scan the QR code.", notQr: "That is not a pairing code.",
  board: "Board", items: "On the board", empty: "Nothing on the board yet.", note: "Note", sticker: "Sticker", shape: "Shape",
  save: "Save", place: "Position and size", write: "Write here", title: "Title", devices: "Paired devices", owner: "Code owner", me: "This device",
  online: "Connected", offline: "Offline", leave: "Leave the pairing", unnamed: "Unnamed device",
  syncing: "Syncing is on", paused: "Syncing is paused", down: "Cannot reach the server", waiting: "Waiting to send: {n}",
  bad_code: "There is no pairing with that code.", room_full: "A pairing holds at most 20 devices.", login_required: "Sign in to connect to another device.",
  too_many: "Too many tries. Wait a minute.", offlineError: "The server cannot be reached.", failed: "That didn't work. Try again.",
  noApi: "The server address is not set (EXPO_PUBLIC_API_URL).", auto: "Device language",
  local: "Not paired. What you add is saved on this phone and sent when you pair.",
  clearInk: "Clear drawing", onBoard: "This tool is used on the board.", media: "Media", shared: "Shared", sharedEmpty: "Share a link, text or picture from another app to this one.", stWaiting: "Waiting for pairing", stAsk: "Shared a while ago. Send to this board?", stSending: "Sending…", stSent: "On the board", stFailed: "Could not be added", send: "Send", again: "Send again", asLink: "As a link card",
  accountLead: "With an account, the phone connects to your board without a code.",
};

export type AppWords = Record<keyof typeof en, string>;

const tr: AppWords = {
  pairTitle: "Cihaz eşleştirme", pairLead: "Tahtadaki kodu okutun ya da yazın.", join: "Bağlan",
  code: "8 Haneli Eşleşme Kodu", name: "Cihaz Adı", namePlaceholder: "Örn. Telefonum", scan: "QR kodu okut",
  camera: "QR okutmak için kamera izni gerekiyor.", notQr: "Bu bir eşleştirme kodu değil.",
  board: "Tahta", items: "Tahtadakiler", empty: "Tahtada henüz bir şey yok.", note: "Not", sticker: "Çıkartma", shape: "Şekil",
  save: "Kaydet", place: "Konum ve boyut", write: "Buraya yazın", title: "Başlık", devices: "Eşleşen cihazlar", owner: "Kod sahibi", me: "Bu cihaz",
  online: "Bağlı", offline: "Çevrimdışı", leave: "Eşleşmeden ayrıl", unnamed: "Adsız cihaz",
  syncing: "Eşitleme açık", paused: "Eşitleme duraklatıldı", down: "Sunucuya ulaşılamıyor", waiting: "Gönderilmeyi bekleyen: {n}",
  bad_code: "Bu kodla bir eşleşme yok.", room_full: "Bu eşleşmede en çok 20 cihaz olabilir.", login_required: "Başka bir cihaza bağlanmak için giriş yapın.",
  too_many: "Çok fazla deneme. Bir dakika bekleyin.", offlineError: "Sunucuya ulaşılamıyor.", failed: "İşlem yapılamadı. Yeniden deneyin.",
  noApi: "Sunucu adresi ayarlanmamış (EXPO_PUBLIC_API_URL).", auto: "Cihaz dili",
  local: "Eşleşme yok. Ekledikleriniz bu telefonda saklanır, eşleşince gönderilir.",
  clearInk: "Çizimi sil", onBoard: "Bu araç tahtada kullanılır.", media: "Medya", shared: "Paylaşılanlar", sharedEmpty: "Başka bir uygulamadan bağlantı, yazı ya da görsel paylaşın.", stWaiting: "Eşleşme bekliyor", stAsk: "Bir süre önce paylaşıldı. Bu tahtaya gönderilsin mi?", stSending: "Gönderiliyor…", stSent: "Tahtaya eklendi", stFailed: "Eklenemedi", send: "Gönder", again: "Yeniden gönder", asLink: "Bağlantı kartı olarak",
  accountLead: "Hesabınızla girince telefon tahtanıza kodsuz bağlanır.",
};

const es: AppWords = {
  pairTitle: "Vincular dispositivos", pairLead: "Escanea o escribe el código que muestra la pizarra.", join: "Conectar",
  code: "Código de vinculación de 8 dígitos", name: "Nombre del dispositivo", namePlaceholder: "p. ej. Mi teléfono", scan: "Escanear código QR",
  camera: "Se necesita acceso a la cámara para escanear el código QR.", notQr: "Ese no es un código de vinculación.",
  board: "Pizarra", items: "En la pizarra", empty: "Todavía no hay nada en la pizarra.", note: "Nota", sticker: "Pegatina", shape: "Forma",
  save: "Guardar", place: "Posición y tamaño", write: "Escribe aquí", title: "Título", devices: "Dispositivos vinculados", owner: "Dueño del código", me: "Este dispositivo",
  online: "Conectado", offline: "Sin conexión", leave: "Salir de la vinculación", unnamed: "Dispositivo sin nombre",
  syncing: "Sincronización activada", paused: "Sincronización en pausa", down: "No se puede acceder al servidor", waiting: "Pendientes de envío: {n}",
  bad_code: "No hay ninguna vinculación con ese código.", room_full: "Una vinculación admite como máximo 20 dispositivos.", login_required: "Inicia sesión para conectarte a otro dispositivo.",
  too_many: "Demasiados intentos. Espera un minuto.", offlineError: "No se puede acceder al servidor.", failed: "No ha funcionado. Inténtalo de nuevo.",
  noApi: "No se ha configurado la dirección del servidor (EXPO_PUBLIC_API_URL).", auto: "Idioma del dispositivo",
  local: "Sin vincular. Lo que añadas se guarda en este teléfono y se envía al vincular.",
  clearInk: "Borrar dibujo", onBoard: "Esta herramienta se usa en la pizarra.", media: "Multimedia", shared: "Compartido", sharedEmpty: "Comparte un enlace, texto o imagen desde otra aplicación.", stWaiting: "Esperando la vinculación", stAsk: "Se compartió hace un rato. ¿Enviar a esta pizarra?", stSending: "Enviando…", stSent: "En la pizarra", stFailed: "No se pudo añadir", send: "Enviar", again: "Enviar de nuevo", asLink: "Como tarjeta de enlace",
  accountLead: "Con una cuenta, el teléfono se conecta a tu pizarra sin código.",
};

const de: AppWords = {
  pairTitle: "Geräte koppeln", pairLead: "Scannen Sie den Code auf der Tafel oder geben Sie ihn ein.", join: "Verbinden",
  code: "8-stelliger Kopplungscode", name: "Gerätename", namePlaceholder: "z. B. Mein Handy", scan: "QR-Code scannen",
  camera: "Zum Scannen des QR-Codes wird der Kamerazugriff benötigt.", notQr: "Das ist kein Kopplungscode.",
  board: "Tafel", items: "Auf der Tafel", empty: "Noch nichts auf der Tafel.", note: "Notiz", sticker: "Sticker", shape: "Form",
  save: "Speichern", place: "Position und Größe", write: "Hier schreiben", title: "Titel", devices: "Gekoppelte Geräte", owner: "Code-Inhaber", me: "Dieses Gerät",
  online: "Verbunden", offline: "Offline", leave: "Kopplung verlassen", unnamed: "Unbenanntes Gerät",
  syncing: "Synchronisierung ist an", paused: "Synchronisierung pausiert", down: "Server nicht erreichbar", waiting: "Noch zu senden: {n}",
  bad_code: "Zu diesem Code gibt es keine Kopplung.", room_full: "Eine Kopplung fasst höchstens 20 Geräte.", login_required: "Melde dich an, um dich mit einem anderen Gerät zu verbinden.",
  too_many: "Zu viele Versuche. Warten Sie eine Minute.", offlineError: "Der Server ist nicht erreichbar.", failed: "Das hat nicht geklappt. Versuchen Sie es erneut.",
  noApi: "Die Serveradresse ist nicht eingestellt (EXPO_PUBLIC_API_URL).", auto: "Gerätesprache",
  local: "Nicht gekoppelt. Neue Inhalte werden auf diesem Handy gespeichert und beim Koppeln gesendet.",
  clearInk: "Zeichnung löschen", onBoard: "Dieses Werkzeug wird an der Tafel bedient.", media: "Medien", shared: "Geteilt", sharedEmpty: "Teilen Sie einen Link, Text oder ein Bild aus einer anderen App.", stWaiting: "Wartet auf Kopplung", stAsk: "Vor einer Weile geteilt. An diese Tafel senden?", stSending: "Wird gesendet…", stSent: "Auf der Tafel", stFailed: "Konnte nicht hinzugefügt werden", send: "Senden", again: "Erneut senden", asLink: "Als Linkkarte",
  accountLead: "Mit einem Konto verbindet sich das Telefon ohne Code mit Ihrer Tafel.",
};

const fr: AppWords = {
  pairTitle: "Associer des appareils", pairLead: "Scannez ou saisissez le code affiché au tableau.", join: "Connecter",
  code: "Code d'association à 8 chiffres", name: "Nom de l'appareil", namePlaceholder: "ex. Mon téléphone", scan: "Scanner le code QR",
  camera: "L'accès à la caméra est nécessaire pour scanner le code QR.", notQr: "Ce n'est pas un code d'association.",
  board: "Tableau", items: "Sur le tableau", empty: "Rien sur le tableau pour l'instant.", note: "Note", sticker: "Autocollant", shape: "Forme",
  save: "Enregistrer", place: "Position et taille", write: "Écrivez ici", title: "Titre", devices: "Appareils associés", owner: "Propriétaire du code", me: "Cet appareil",
  online: "Connecté", offline: "Hors ligne", leave: "Quitter l'association", unnamed: "Appareil sans nom",
  syncing: "Synchronisation activée", paused: "Synchronisation en pause", down: "Serveur inaccessible", waiting: "En attente d'envoi : {n}",
  bad_code: "Aucune association avec ce code.", room_full: "Une association compte au plus 20 appareils.", login_required: "Connectez-vous pour vous associer à un autre appareil.",
  too_many: "Trop d'essais. Attendez une minute.", offlineError: "Le serveur est inaccessible.", failed: "Cela n'a pas fonctionné. Réessayez.",
  noApi: "L'adresse du serveur n'est pas configurée (EXPO_PUBLIC_API_URL).", auto: "Langue de l'appareil",
  local: "Non associé. Vos ajouts sont enregistrés sur ce téléphone et envoyés après l'association.",
  clearInk: "Effacer le dessin", onBoard: "Cet outil s’utilise au tableau.", media: "Média", shared: "Partagés", sharedEmpty: "Partagez un lien, un texte ou une image depuis une autre application.", stWaiting: "En attente d'association", stAsk: "Partagé il y a un moment. Envoyer à ce tableau ?", stSending: "Envoi…", stSent: "Sur le tableau", stFailed: "Ajout impossible", send: "Envoyer", again: "Renvoyer", asLink: "En carte de lien",
  accountLead: "Avec un compte, le téléphone se connecte à votre tableau sans code.",
};

const pt: AppWords = {
  pairTitle: "Emparelhar dispositivos", pairLead: "Leia ou digite o código mostrado no quadro.", join: "Conectar",
  code: "Código de pareamento de 8 dígitos", name: "Nome do dispositivo", namePlaceholder: "ex.: Meu telefone", scan: "Ler código QR",
  camera: "É preciso acesso à câmera para ler o código QR.", notQr: "Esse não é um código de pareamento.",
  board: "Quadro", items: "No quadro", empty: "Ainda não há nada no quadro.", note: "Nota", sticker: "Adesivo", shape: "Forma",
  save: "Salvar", place: "Posição e tamanho", write: "Escreva aqui", title: "Título", devices: "Dispositivos pareados", owner: "Dono do código", me: "Este dispositivo",
  online: "Conectado", offline: "Offline", leave: "Sair do pareamento", unnamed: "Dispositivo sem nome",
  syncing: "Sincronização ativada", paused: "Sincronização pausada", down: "Não foi possível acessar o servidor", waiting: "Aguardando envio: {n}",
  bad_code: "Não há pareamento com esse código.", room_full: "Um pareamento comporta no máximo 20 dispositivos.", login_required: "Entre na sua conta para conectar a outro dispositivo.",
  too_many: "Muitas tentativas. Aguarde um minuto.", offlineError: "Não foi possível acessar o servidor.", failed: "Não deu certo. Tente de novo.",
  noApi: "O endereço do servidor não foi definido (EXPO_PUBLIC_API_URL).", auto: "Idioma do dispositivo",
  local: "Sem pareamento. O que você adicionar fica salvo neste telefone e é enviado ao parear.",
  clearInk: "Apagar desenho", onBoard: "Esta ferramenta é usada no quadro.", media: "Mídia", shared: "Compartilhados", sharedEmpty: "Compartilhe um link, texto ou imagem de outro aplicativo.", stWaiting: "Aguardando pareamento", stAsk: "Compartilhado há algum tempo. Enviar para este quadro?", stSending: "Enviando…", stSent: "No quadro", stFailed: "Não foi possível adicionar", send: "Enviar", again: "Enviar de novo", asLink: "Como cartão de link",
  accountLead: "Com uma conta, o telefone se conecta ao seu quadro sem código.",
};

const ru: AppWords = {
  pairTitle: "Сопряжение устройств", pairLead: "Отсканируйте или введите код с доски.", join: "Подключить",
  code: "8-значный код сопряжения", name: "Название устройства", namePlaceholder: "напр. Мой телефон", scan: "Сканировать QR-код",
  camera: "Для сканирования QR-кода нужен доступ к камере.", notQr: "Это не код сопряжения.",
  board: "Доска", items: "На доске", empty: "На доске пока ничего нет.", note: "Заметка", sticker: "Стикер", shape: "Фигура",
  save: "Сохранить", place: "Положение и размер", write: "Пишите здесь", title: "Название", devices: "Сопряжённые устройства", owner: "Владелец кода", me: "Это устройство",
  online: "Подключено", offline: "Не в сети", leave: "Выйти из сопряжения", unnamed: "Устройство без имени",
  syncing: "Синхронизация включена", paused: "Синхронизация приостановлена", down: "Сервер недоступен", waiting: "Ожидают отправки: {n}",
  bad_code: "Сопряжения с таким кодом нет.", room_full: "В сопряжении может быть не более 20 устройств.", login_required: "Войдите в аккаунт, чтобы подключиться к другому устройству.",
  too_many: "Слишком много попыток. Подождите минуту.", offlineError: "Сервер недоступен.", failed: "Не получилось. Попробуйте ещё раз.",
  noApi: "Адрес сервера не задан (EXPO_PUBLIC_API_URL).", auto: "Язык устройства",
  local: "Нет сопряжения. Добавленное сохраняется на телефоне и отправится после сопряжения.",
  clearInk: "Стереть рисунок", onBoard: "Этим инструментом пользуются на доске.", media: "Медиа", shared: "Отправленное", sharedEmpty: "Поделитесь ссылкой, текстом или картинкой из другого приложения.", stWaiting: "Ожидает сопряжения", stAsk: "Отправлено некоторое время назад. Добавить на эту доску?", stSending: "Отправка…", stSent: "На доске", stFailed: "Не удалось добавить", send: "Отправить", again: "Отправить ещё раз", asLink: "Карточкой-ссылкой",
  accountLead: "С аккаунтом телефон подключается к вашей доске без кода.",
};

const ar: AppWords = {
  pairTitle: "إقران الأجهزة", pairLead: "امسح الرمز الظاهر على السبورة أو اكتبه.", join: "اتصال",
  code: "رمز الإقران المكوّن من 8 أرقام", name: "اسم الجهاز", namePlaceholder: "مثال: هاتفي", scan: "مسح رمز QR",
  camera: "يلزم الوصول إلى الكاميرا لمسح رمز QR.", notQr: "هذا ليس رمز إقران.",
  board: "السبورة", items: "على السبورة", empty: "لا يوجد شيء على السبورة بعد.", note: "ملاحظة", sticker: "ملصق", shape: "شكل",
  save: "حفظ", place: "الموضع والحجم", write: "اكتب هنا", title: "العنوان", devices: "الأجهزة المقترنة", owner: "صاحب الرمز", me: "هذا الجهاز",
  online: "متصل", offline: "غير متصل", leave: "مغادرة الإقران", unnamed: "جهاز بلا اسم",
  syncing: "المزامنة مفعّلة", paused: "المزامنة متوقفة مؤقتًا", down: "تعذّر الوصول إلى الخادم", waiting: "بانتظار الإرسال: {n}",
  bad_code: "لا يوجد إقران بهذا الرمز.", room_full: "يتسع الإقران لعشرين جهازًا على الأكثر.", login_required: "سجّل الدخول للاتصال بجهاز آخر.",
  too_many: "محاولات كثيرة. انتظر دقيقة.", offlineError: "تعذّر الوصول إلى الخادم.", failed: "لم تنجح العملية. حاول مرة أخرى.",
  noApi: "عنوان الخادم غير مضبوط (EXPO_PUBLIC_API_URL).", auto: "لغة الجهاز",
  local: "غير مقترن. تُحفظ إضافاتك على هذا الهاتف وتُرسل عند الإقران.",
  clearInk: "مسح الرسم", onBoard: "تُستخدم هذه الأداة على السبورة.", media: "وسائط", shared: "المشاركات", sharedEmpty: "شارك رابطًا أو نصًا أو صورة من تطبيق آخر.", stWaiting: "بانتظار الإقران", stAsk: "تمت المشاركة منذ مدة. هل تُرسل إلى هذه السبورة؟", stSending: "جارٍ الإرسال…", stSent: "على السبورة", stFailed: "تعذّرت الإضافة", send: "إرسال", again: "إرسال مرة أخرى", asLink: "كبطاقة رابط",
  accountLead: "مع حسابك يتصل الهاتف بسبورتك دون رمز.",
};

const hi: AppWords = {
  pairTitle: "डिवाइस जोड़ें", pairLead: "बोर्ड पर दिखा कोड स्कैन करें या लिखें।", join: "कनेक्ट करें",
  code: "8 अंकों का पेयरिंग कोड", name: "डिवाइस का नाम", namePlaceholder: "जैसे मेरा फ़ोन", scan: "QR कोड स्कैन करें",
  camera: "QR कोड स्कैन करने के लिए कैमरे की अनुमति चाहिए।", notQr: "यह पेयरिंग कोड नहीं है।",
  board: "बोर्ड", items: "बोर्ड पर", empty: "बोर्ड पर अभी कुछ नहीं है।", note: "नोट", sticker: "स्टिकर", shape: "आकृति",
  save: "सहेजें", place: "स्थान और आकार", write: "यहाँ लिखें", title: "शीर्षक", devices: "जुड़े हुए डिवाइस", owner: "कोड का मालिक", me: "यह डिवाइस",
  online: "कनेक्ट है", offline: "ऑफ़लाइन", leave: "पेयरिंग छोड़ें", unnamed: "बिना नाम का डिवाइस",
  syncing: "सिंक चालू है", paused: "सिंक रुका है", down: "सर्वर तक नहीं पहुँच पा रहे", waiting: "भेजे जाने बाकी: {n}",
  bad_code: "इस कोड से कोई पेयरिंग नहीं है।", room_full: "एक पेयरिंग में अधिकतम 20 डिवाइस हो सकते हैं।", login_required: "किसी दूसरे डिवाइस से जुड़ने के लिए साइन इन करें।",
  too_many: "बहुत अधिक प्रयास। एक मिनट रुकें।", offlineError: "सर्वर तक नहीं पहुँच पा रहे।", failed: "काम नहीं हुआ। फिर कोशिश करें।",
  noApi: "सर्वर का पता सेट नहीं है (EXPO_PUBLIC_API_URL)।", auto: "डिवाइस की भाषा",
  local: "पेयरिंग नहीं है। जो आप जोड़ेंगे वह इस फ़ोन में सहेजा जाएगा और पेयर होने पर भेजा जाएगा।",
  clearInk: "चित्र मिटाएँ", onBoard: "यह टूल बोर्ड पर इस्तेमाल होता है।", media: "मीडिया", shared: "साझा किए गए", sharedEmpty: "किसी दूसरे ऐप से लिंक, टेक्स्ट या चित्र साझा करें।", stWaiting: "पेयरिंग की प्रतीक्षा", stAsk: "कुछ देर पहले साझा किया गया था। इस बोर्ड पर भेजें?", stSending: "भेजा जा रहा है…", stSent: "बोर्ड पर है", stFailed: "जोड़ा नहीं जा सका", send: "भेजें", again: "फिर भेजें", asLink: "लिंक कार्ड के रूप में",
  accountLead: "खाते से साइन इन करने पर फ़ोन बिना कोड आपके बोर्ड से जुड़ता है।",
};

const bn: AppWords = {
  pairTitle: "ডিভাইস যুক্ত করুন", pairLead: "বোর্ডে দেখানো কোডটি স্ক্যান করুন বা লিখুন।", join: "সংযোগ করুন",
  code: "৮ সংখ্যার পেয়ারিং কোড", name: "ডিভাইসের নাম", namePlaceholder: "যেমন আমার ফোন", scan: "QR কোড স্ক্যান করুন",
  camera: "QR কোড স্ক্যান করতে ক্যামেরার অনুমতি লাগবে।", notQr: "এটি পেয়ারিং কোড নয়।",
  board: "বোর্ড", items: "বোর্ডে আছে", empty: "বোর্ডে এখনো কিছু নেই।", note: "নোট", sticker: "স্টিকার", shape: "আকৃতি",
  save: "সংরক্ষণ", place: "অবস্থান ও আকার", write: "এখানে লিখুন", title: "শিরোনাম", devices: "যুক্ত ডিভাইস", owner: "কোডের মালিক", me: "এই ডিভাইস",
  online: "সংযুক্ত", offline: "অফলাইন", leave: "পেয়ারিং ছেড়ে দিন", unnamed: "নামহীন ডিভাইস",
  syncing: "সিঙ্ক চালু আছে", paused: "সিঙ্ক স্থগিত", down: "সার্ভারে পৌঁছানো যাচ্ছে না", waiting: "পাঠানোর অপেক্ষায়: {n}",
  bad_code: "এই কোডে কোনো পেয়ারিং নেই।", room_full: "একটি পেয়ারিংয়ে সর্বোচ্চ ২০টি ডিভাইস থাকতে পারে।", login_required: "অন্য ডিভাইসে সংযোগ করতে সাইন ইন করুন।",
  too_many: "অনেকবার চেষ্টা হয়েছে। এক মিনিট অপেক্ষা করুন।", offlineError: "সার্ভারে পৌঁছানো যাচ্ছে না।", failed: "কাজটি হয়নি। আবার চেষ্টা করুন।",
  noApi: "সার্ভারের ঠিকানা সেট করা নেই (EXPO_PUBLIC_API_URL)।", auto: "ডিভাইসের ভাষা",
  local: "পেয়ার করা নেই। আপনি যা যোগ করবেন তা এই ফোনে থাকবে এবং পেয়ার করলে পাঠানো হবে।",
  clearInk: "আঁকা মুছুন", onBoard: "এই টুলটি বোর্ডে ব্যবহার করা হয়।", media: "মিডিয়া", shared: "শেয়ার করা", sharedEmpty: "অন্য অ্যাপ থেকে লিংক, লেখা বা ছবি শেয়ার করুন।", stWaiting: "পেয়ারিংয়ের অপেক্ষায়", stAsk: "কিছুক্ষণ আগে শেয়ার করা হয়েছে। এই বোর্ডে পাঠাবেন?", stSending: "পাঠানো হচ্ছে…", stSent: "বোর্ডে আছে", stFailed: "যোগ করা যায়নি", send: "পাঠান", again: "আবার পাঠান", asLink: "লিংক কার্ড হিসেবে",
  accountLead: "অ্যাকাউন্টে সাইন ইন করলে ফোন কোড ছাড়াই আপনার বোর্ডে যুক্ত হয়।",
};

const id: AppWords = {
  pairTitle: "Pasangkan perangkat", pairLead: "Pindai atau ketik kode yang tampil di papan.", join: "Hubungkan",
  code: "Kode pemasangan 8 digit", name: "Nama perangkat", namePlaceholder: "mis. Ponsel saya", scan: "Pindai kode QR",
  camera: "Akses kamera diperlukan untuk memindai kode QR.", notQr: "Itu bukan kode pemasangan.",
  board: "Papan", items: "Di papan", empty: "Belum ada apa pun di papan.", note: "Catatan", sticker: "Stiker", shape: "Bentuk",
  save: "Simpan", place: "Posisi dan ukuran", write: "Tulis di sini", title: "Judul", devices: "Perangkat terpasang", owner: "Pemilik kode", me: "Perangkat ini",
  online: "Terhubung", offline: "Luring", leave: "Keluar dari pemasangan", unnamed: "Perangkat tanpa nama",
  syncing: "Sinkronisasi aktif", paused: "Sinkronisasi dijeda", down: "Server tidak dapat dijangkau", waiting: "Menunggu dikirim: {n}",
  bad_code: "Tidak ada pemasangan dengan kode itu.", room_full: "Satu pemasangan paling banyak 20 perangkat.", login_required: "Masuk untuk terhubung ke perangkat lain.",
  too_many: "Terlalu banyak percobaan. Tunggu satu menit.", offlineError: "Server tidak dapat dijangkau.", failed: "Tidak berhasil. Coba lagi.",
  noApi: "Alamat server belum diatur (EXPO_PUBLIC_API_URL).", auto: "Bahasa perangkat",
  local: "Belum dipasangkan. Tambahan Anda disimpan di ponsel ini dan dikirim saat dipasangkan.",
  clearInk: "Hapus gambar", onBoard: "Alat ini digunakan di papan.", media: "Media", shared: "Dibagikan", sharedEmpty: "Bagikan tautan, teks, atau gambar dari aplikasi lain.", stWaiting: "Menunggu pemasangan", stAsk: "Dibagikan beberapa waktu lalu. Kirim ke papan ini?", stSending: "Mengirim…", stSent: "Ada di papan", stFailed: "Tidak dapat ditambahkan", send: "Kirim", again: "Kirim lagi", asLink: "Sebagai kartu tautan",
  accountLead: "Dengan akun, ponsel terhubung ke papan Anda tanpa kode.",
};

const ur: AppWords = {
  pairTitle: "آلات جوڑیں", pairLead: "بورڈ پر دکھایا گیا کوڈ اسکین کریں یا لکھیں۔", join: "جوڑیں",
  code: "8 ہندسوں کا پیئرنگ کوڈ", name: "آلے کا نام", namePlaceholder: "مثلاً میرا فون", scan: "QR کوڈ اسکین کریں",
  camera: "QR کوڈ اسکین کرنے کے لیے کیمرے کی اجازت درکار ہے۔", notQr: "یہ پیئرنگ کوڈ نہیں ہے۔",
  board: "بورڈ", items: "بورڈ پر", empty: "بورڈ پر ابھی کچھ نہیں ہے۔", note: "نوٹ", sticker: "اسٹیکر", shape: "شکل",
  save: "محفوظ کریں", place: "جگہ اور سائز", write: "یہاں لکھیں", title: "عنوان", devices: "جڑے ہوئے آلات", owner: "کوڈ کا مالک", me: "یہ آلہ",
  online: "منسلک", offline: "آف لائن", leave: "پیئرنگ چھوڑیں", unnamed: "بے نام آلہ",
  syncing: "ہم آہنگی چالو ہے", paused: "ہم آہنگی روکی ہوئی ہے", down: "سرور تک رسائی نہیں ہو رہی", waiting: "بھیجے جانے کے منتظر: {n}",
  bad_code: "اس کوڈ کی کوئی پیئرنگ نہیں ہے۔", room_full: "ایک پیئرنگ میں زیادہ سے زیادہ 20 آلات ہو سکتے ہیں۔", login_required: "دوسرے آلے سے جڑنے کے لیے سائن ان کریں۔",
  too_many: "بہت زیادہ کوششیں۔ ایک منٹ انتظار کریں۔", offlineError: "سرور تک رسائی نہیں ہو رہی۔", failed: "کام نہیں ہوا۔ دوبارہ کوشش کریں۔",
  noApi: "سرور کا پتا مقرر نہیں ہے (EXPO_PUBLIC_API_URL)۔", auto: "آلے کی زبان",
  local: "پیئرنگ نہیں ہے۔ آپ کی اضافہ کردہ چیزیں اس فون میں محفوظ رہیں گی اور جوڑنے پر بھیجی جائیں گی۔",
  clearInk: "ڈرائنگ مٹائیں", onBoard: "یہ ٹول بورڈ پر استعمال ہوتا ہے۔", media: "میڈیا", shared: "شیئر کردہ", sharedEmpty: "کسی اور ایپ سے لنک، متن یا تصویر شیئر کریں۔", stWaiting: "پیئرنگ کا انتظار", stAsk: "کچھ دیر پہلے شیئر کیا گیا۔ اس بورڈ پر بھیجیں؟", stSending: "بھیجا جا رہا ہے…", stSent: "بورڈ پر ہے", stFailed: "شامل نہیں ہو سکا", send: "بھیجیں", again: "دوبارہ بھیجیں", asLink: "لنک کارڈ کے طور پر",
  accountLead: "اکاؤنٹ کے ساتھ فون کوڈ کے بغیر آپ کے بورڈ سے جڑ جاتا ہے۔",
};

const ja: AppWords = {
  pairTitle: "端末のペアリング", pairLead: "ボードに表示されたコードを読み取るか入力してください。", join: "接続",
  code: "8桁のペアリングコード", name: "端末名", namePlaceholder: "例：自分のスマホ", scan: "QRコードを読み取る",
  camera: "QRコードの読み取りにはカメラへのアクセスが必要です。", notQr: "ペアリングコードではありません。",
  board: "ボード", items: "ボード上の項目", empty: "ボードにはまだ何もありません。", note: "付箋", sticker: "ステッカー", shape: "図形",
  save: "保存", place: "位置と大きさ", write: "ここに入力", title: "タイトル", devices: "ペアリング中の端末", owner: "コードの持ち主", me: "この端末",
  online: "接続中", offline: "オフライン", leave: "ペアリングから抜ける", unnamed: "名前のない端末",
  syncing: "同期中", paused: "同期を一時停止中", down: "サーバーに接続できません", waiting: "送信待ち：{n}",
  bad_code: "このコードのペアリングはありません。", room_full: "ペアリングできる端末は20台までです。", login_required: "ほかの端末に接続するにはログインしてください。",
  too_many: "試行回数が多すぎます。1分お待ちください。", offlineError: "サーバーに接続できません。", failed: "うまくいきませんでした。もう一度お試しください。",
  noApi: "サーバーのアドレスが未設定です（EXPO_PUBLIC_API_URL）。", auto: "端末の言語",
  local: "未ペアリングです。追加した内容はこのスマホに保存され、ペアリング後に送信されます。",
  clearInk: "描画を消す", onBoard: "このツールはボードで操作します。", media: "メディア", shared: "共有した項目", sharedEmpty: "ほかのアプリからリンク、テキスト、画像を共有してください。", stWaiting: "ペアリング待ち", stAsk: "少し前に共有されました。このボードに送りますか？", stSending: "送信中…", stSent: "ボードに追加済み", stFailed: "追加できませんでした", send: "送信", again: "もう一度送る", asLink: "リンクカードにする",
  accountLead: "アカウントでログインすると、コードなしでボードに接続できます。",
};

export const appWords = { tr, en, es, de, fr, pt, ru, ar, hi, bn, id, ur, ja };
