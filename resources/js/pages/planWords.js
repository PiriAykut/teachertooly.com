// The words of lesson plans, kept beside the board that shows them.

const en = {
  title: "Lesson plans", signIn: "Sign in to keep lesson plans", name: "Plan name", class: "Class", general: "General (all classes)", fromBoard: "Start from what is on the board now",
  cancel: "Cancel", ok: "Save", create: "Create", allPlans: "All plans", newPlan: "New plan", loading: "Loading…", none: "No plans here yet.", pages: "{n} pages",
  project: "Show on board", edit: "Edit name and class", delete: "Delete plan", deleteText: "“{name}” will be deleted. This cannot be undone.",
  how: "Show a plan, add or change pages and tools, then save the changes into the plan, or leave it as it was.",
  failed: "That did not work. Please try again.", tooLarge: "The plan or one of its files is too large.", full: "You have reached the plan limit. Delete one first.", offline: "No connection. Please try again.",
  saved: "Saved into the plan", reverted: "The plan is back as it was saved", previous: "Previous page", next: "Next page", cleanShort: "Clean",
  clean: "Clean board", backToPlan: "Back to the plan", keepClean: "Add this board to the plan", addPage: "Add a page", dropPage: "Remove this page",
  save: "Save changes into the plan", revert: "Back to the saved plan", end: "Close the plan",
  endTitle: "Close the plan", endText: "Keep what you changed during the lesson?", endDiscard: "Close without saving", endSave: "Save and close",
  revertText: "Everything changed since the last save will be undone.", dropText: "The page leaves the plan when you save.",
};

const tr = {
  title: "Ders planları", signIn: "Ders planı için giriş yapın", name: "Plan adı", class: "Sınıf", general: "Genel (tüm sınıflar)", fromBoard: "Tahtada şu an olanlarla başla",
  cancel: "Vazgeç", ok: "Kaydet", create: "Oluştur", allPlans: "Tüm planlar", newPlan: "Yeni plan", loading: "Yükleniyor…", none: "Henüz plan yok.", pages: "{n} sayfa",
  project: "Tahtaya yansıt", edit: "Adı ve sınıfı düzenle", delete: "Planı sil", deleteText: "“{name}” silinecek. Bu geri alınamaz.",
  how: "Planı yansıtın, sayfa ve araç ekleyip değiştirin; sonra değişiklikleri plana kaydedin ya da planı eski haliyle bırakın.",
  failed: "İşlem yapılamadı. Lütfen tekrar deneyin.", tooLarge: "Plan veya içindeki bir dosya çok büyük.", full: "Plan sınırına ulaştınız. Önce birini silin.", offline: "Bağlantı yok. Lütfen tekrar deneyin.",
  saved: "Plana kaydedildi", reverted: "Plan kayıtlı haline döndü", previous: "Önceki sayfa", next: "Sonraki sayfa", cleanShort: "Temiz",
  clean: "Temiz tahta", backToPlan: "Plana dön", keepClean: "Bu tahtayı plana ekle", addPage: "Sayfa ekle", dropPage: "Bu sayfayı çıkar",
  save: "Değişiklikleri plana kaydet", revert: "Kayıtlı haline dön", end: "Planı kapat",
  endTitle: "Planı kapat", endText: "Ders sırasında yaptığınız değişiklikler saklansın mı?", endDiscard: "Kaydetmeden kapat", endSave: "Kaydet ve kapat",
  revertText: "Son kayıttan sonra yapılan her şey geri alınacak.", dropText: "Sayfa, kaydettiğinizde plandan çıkar.",
};

const es = {
  title: "Planes de clase", signIn: "Inicia sesión para guardar planes", name: "Nombre del plan", class: "Clase", general: "General (todas las clases)", fromBoard: "Empezar con lo que hay ahora en la pizarra",
  cancel: "Cancelar", ok: "Guardar", create: "Crear", allPlans: "Todos los planes", newPlan: "Plan nuevo", loading: "Cargando…", none: "Aún no hay planes.", pages: "{n} páginas",
  project: "Mostrar en la pizarra", edit: "Editar nombre y clase", delete: "Eliminar plan", deleteText: "Se eliminará “{name}”. No se puede deshacer.",
  how: "Muestra un plan, añade o cambia páginas y herramientas; después guarda los cambios en el plan o déjalo como estaba.",
  failed: "No ha funcionado. Inténtalo de nuevo.", tooLarge: "El plan o uno de sus archivos es demasiado grande.", full: "Has llegado al límite de planes. Elimina uno.", offline: "Sin conexión. Inténtalo de nuevo.",
  saved: "Guardado en el plan", reverted: "El plan vuelve a estar como se guardó", previous: "Página anterior", next: "Página siguiente", cleanShort: "Limpia",
  clean: "Pizarra limpia", backToPlan: "Volver al plan", keepClean: "Añadir esta pizarra al plan", addPage: "Añadir página", dropPage: "Quitar esta página",
  save: "Guardar los cambios en el plan", revert: "Volver al plan guardado", end: "Cerrar el plan",
  endTitle: "Cerrar el plan", endText: "¿Conservar lo que has cambiado durante la clase?", endDiscard: "Cerrar sin guardar", endSave: "Guardar y cerrar",
  revertText: "Se deshará todo lo cambiado desde el último guardado.", dropText: "La página sale del plan al guardar.",
};

const de = {
  title: "Unterrichtspläne", signIn: "Zum Speichern von Plänen anmelden", name: "Name des Plans", class: "Klasse", general: "Allgemein (alle Klassen)", fromBoard: "Mit dem aktuellen Tafelinhalt beginnen",
  cancel: "Abbrechen", ok: "Speichern", create: "Erstellen", allPlans: "Alle Pläne", newPlan: "Neuer Plan", loading: "Wird geladen…", none: "Noch keine Pläne.", pages: "{n} Seiten",
  project: "An der Tafel zeigen", edit: "Name und Klasse ändern", delete: "Plan löschen", deleteText: "„{name}“ wird gelöscht. Das lässt sich nicht rückgängig machen.",
  how: "Plan zeigen, Seiten und Werkzeuge ergänzen oder ändern, dann die Änderungen im Plan speichern oder ihn unverändert lassen.",
  failed: "Das hat nicht geklappt. Bitte erneut versuchen.", tooLarge: "Der Plan oder eine seiner Dateien ist zu groß.", full: "Die Höchstzahl an Plänen ist erreicht. Lösche zuerst einen.", offline: "Keine Verbindung. Bitte erneut versuchen.",
  saved: "Im Plan gespeichert", reverted: "Der Plan ist wieder wie gespeichert", previous: "Vorherige Seite", next: "Nächste Seite", cleanShort: "Leer",
  clean: "Leere Tafel", backToPlan: "Zurück zum Plan", keepClean: "Diese Tafel in den Plan aufnehmen", addPage: "Seite hinzufügen", dropPage: "Diese Seite entfernen",
  save: "Änderungen im Plan speichern", revert: "Zum gespeicherten Plan zurück", end: "Plan schließen",
  endTitle: "Plan schließen", endText: "Die Änderungen aus dem Unterricht behalten?", endDiscard: "Ohne Speichern schließen", endSave: "Speichern und schließen",
  revertText: "Alles seit dem letzten Speichern wird rückgängig gemacht.", dropText: "Die Seite verlässt den Plan beim Speichern.",
};

const fr = {
  title: "Plans de cours", signIn: "Connectez-vous pour garder des plans", name: "Nom du plan", class: "Classe", general: "Général (toutes les classes)", fromBoard: "Partir de ce qui est au tableau",
  cancel: "Annuler", ok: "Enregistrer", create: "Créer", allPlans: "Tous les plans", newPlan: "Nouveau plan", loading: "Chargement…", none: "Aucun plan pour l'instant.", pages: "{n} pages",
  project: "Afficher au tableau", edit: "Modifier le nom et la classe", delete: "Supprimer le plan", deleteText: "« {name} » sera supprimé. C'est irréversible.",
  how: "Affichez un plan, ajoutez ou modifiez des pages et des outils, puis enregistrez les changements dans le plan ou laissez-le tel quel.",
  failed: "Cela n'a pas fonctionné. Réessayez.", tooLarge: "Le plan ou l'un de ses fichiers est trop volumineux.", full: "Limite de plans atteinte. Supprimez-en un.", offline: "Pas de connexion. Réessayez.",
  saved: "Enregistré dans le plan", reverted: "Le plan est revenu à sa version enregistrée", previous: "Page précédente", next: "Page suivante", cleanShort: "Vierge",
  clean: "Tableau vierge", backToPlan: "Revenir au plan", keepClean: "Ajouter ce tableau au plan", addPage: "Ajouter une page", dropPage: "Retirer cette page",
  save: "Enregistrer les changements dans le plan", revert: "Revenir au plan enregistré", end: "Fermer le plan",
  endTitle: "Fermer le plan", endText: "Garder ce que vous avez changé pendant le cours ?", endDiscard: "Fermer sans enregistrer", endSave: "Enregistrer et fermer",
  revertText: "Tout ce qui a changé depuis le dernier enregistrement sera annulé.", dropText: "La page quitte le plan à l'enregistrement.",
};

const pt = {
  title: "Planos de aula", signIn: "Entre para guardar planos", name: "Nome do plano", class: "Turma", general: "Geral (todas as turmas)", fromBoard: "Começar com o que está no quadro",
  cancel: "Cancelar", ok: "Salvar", create: "Criar", allPlans: "Todos os planos", newPlan: "Novo plano", loading: "Carregando…", none: "Ainda não há planos.", pages: "{n} páginas",
  project: "Mostrar no quadro", edit: "Editar nome e turma", delete: "Excluir plano", deleteText: "“{name}” será excluído. Não dá para desfazer.",
  how: "Mostre um plano, adicione ou altere páginas e ferramentas; depois salve as mudanças no plano ou deixe-o como estava.",
  failed: "Não deu certo. Tente de novo.", tooLarge: "O plano ou um dos arquivos é grande demais.", full: "Você atingiu o limite de planos. Exclua um primeiro.", offline: "Sem conexão. Tente de novo.",
  saved: "Salvo no plano", reverted: "O plano voltou a como foi salvo", previous: "Página anterior", next: "Próxima página", cleanShort: "Limpo",
  clean: "Quadro limpo", backToPlan: "Voltar ao plano", keepClean: "Adicionar este quadro ao plano", addPage: "Adicionar página", dropPage: "Remover esta página",
  save: "Salvar as mudanças no plano", revert: "Voltar ao plano salvo", end: "Fechar o plano",
  endTitle: "Fechar o plano", endText: "Guardar o que você mudou durante a aula?", endDiscard: "Fechar sem salvar", endSave: "Salvar e fechar",
  revertText: "Tudo o que mudou desde o último salvamento será desfeito.", dropText: "A página sai do plano quando você salvar.",
};

const ru = {
  title: "Планы уроков", signIn: "Войдите, чтобы сохранять планы", name: "Название плана", class: "Класс", general: "Общий (все классы)", fromBoard: "Начать с того, что сейчас на доске",
  cancel: "Отмена", ok: "Сохранить", create: "Создать", allPlans: "Все планы", newPlan: "Новый план", loading: "Загрузка…", none: "Планов пока нет.", pages: "Страниц: {n}",
  project: "Показать на доске", edit: "Изменить название и класс", delete: "Удалить план", deleteText: "План «{name}» будет удалён. Это нельзя отменить.",
  how: "Покажите план, добавляйте и меняйте страницы и инструменты, затем сохраните изменения в плане или оставьте его как был.",
  failed: "Не получилось. Попробуйте ещё раз.", tooLarge: "План или один из его файлов слишком большой.", full: "Достигнут предел числа планов. Удалите один.", offline: "Нет соединения. Попробуйте ещё раз.",
  saved: "Сохранено в плане", reverted: "План возвращён к сохранённому виду", previous: "Предыдущая страница", next: "Следующая страница", cleanShort: "Чистая",
  clean: "Чистая доска", backToPlan: "Вернуться к плану", keepClean: "Добавить эту доску в план", addPage: "Добавить страницу", dropPage: "Убрать эту страницу",
  save: "Сохранить изменения в плане", revert: "Вернуть сохранённый план", end: "Закрыть план",
  endTitle: "Закрыть план", endText: "Сохранить изменения, сделанные на уроке?", endDiscard: "Закрыть без сохранения", endSave: "Сохранить и закрыть",
  revertText: "Всё изменённое после последнего сохранения будет отменено.", dropText: "Страница уйдёт из плана при сохранении.",
};

const ar = {
  title: "خطط الدروس", signIn: "سجّل الدخول لحفظ الخطط", name: "اسم الخطة", class: "الصف", general: "عامة (كل الصفوف)", fromBoard: "ابدأ بما على السبورة الآن",
  cancel: "إلغاء", ok: "حفظ", create: "إنشاء", allPlans: "كل الخطط", newPlan: "خطة جديدة", loading: "جارٍ التحميل…", none: "لا توجد خطط بعد.", pages: "{n} صفحات",
  project: "اعرض على السبورة", edit: "تعديل الاسم والصف", delete: "حذف الخطة", deleteText: "ستُحذف «{name}». لا يمكن التراجع عن ذلك.",
  how: "اعرض خطة، وأضف أو غيّر الصفحات والأدوات، ثم احفظ التغييرات في الخطة أو اتركها كما كانت.",
  failed: "لم تنجح العملية. حاول مرة أخرى.", tooLarge: "الخطة أو أحد ملفاتها كبير جدًا.", full: "بلغت الحد الأقصى للخطط. احذف واحدة أولًا.", offline: "لا يوجد اتصال. حاول مرة أخرى.",
  saved: "حُفظت في الخطة", reverted: "عادت الخطة كما حُفظت", previous: "الصفحة السابقة", next: "الصفحة التالية", cleanShort: "فارغة",
  clean: "سبورة فارغة", backToPlan: "العودة إلى الخطة", keepClean: "أضف هذه السبورة إلى الخطة", addPage: "إضافة صفحة", dropPage: "إزالة هذه الصفحة",
  save: "احفظ التغييرات في الخطة", revert: "العودة إلى الخطة المحفوظة", end: "إغلاق الخطة",
  endTitle: "إغلاق الخطة", endText: "هل تحتفظ بما غيّرته أثناء الدرس؟", endDiscard: "إغلاق دون حفظ", endSave: "حفظ وإغلاق",
  revertText: "سيُلغى كل ما تغيّر منذ آخر حفظ.", dropText: "تخرج الصفحة من الخطة عند الحفظ.",
};

const hi = {
  title: "पाठ योजनाएँ", signIn: "योजनाएँ रखने के लिए साइन इन करें", name: "योजना का नाम", class: "कक्षा", general: "सामान्य (सभी कक्षाएँ)", fromBoard: "बोर्ड पर अभी जो है उससे शुरू करें",
  cancel: "रद्द करें", ok: "सहेजें", create: "बनाएँ", allPlans: "सभी योजनाएँ", newPlan: "नई योजना", loading: "लोड हो रहा है…", none: "अभी कोई योजना नहीं है।", pages: "{n} पन्ने",
  project: "बोर्ड पर दिखाएँ", edit: "नाम और कक्षा बदलें", delete: "योजना हटाएँ", deleteText: "“{name}” हटा दी जाएगी। इसे वापस नहीं लिया जा सकता।",
  how: "योजना दिखाएँ, पन्ने और टूल जोड़ें या बदलें, फिर बदलाव योजना में सहेजें या उसे वैसा ही रहने दें।",
  failed: "यह नहीं हो सका। फिर कोशिश करें।", tooLarge: "योजना या उसकी कोई फ़ाइल बहुत बड़ी है।", full: "योजनाओं की सीमा पूरी हो गई है। पहले एक हटाएँ।", offline: "कनेक्शन नहीं है। फिर कोशिश करें।",
  saved: "योजना में सहेजा गया", reverted: "योजना सहेजे हुए रूप में लौट आई", previous: "पिछला पन्ना", next: "अगला पन्ना", cleanShort: "खाली",
  clean: "खाली बोर्ड", backToPlan: "योजना पर लौटें", keepClean: "इस बोर्ड को योजना में जोड़ें", addPage: "पन्ना जोड़ें", dropPage: "यह पन्ना हटाएँ",
  save: "बदलाव योजना में सहेजें", revert: "सहेजी हुई योजना पर लौटें", end: "योजना बंद करें",
  endTitle: "योजना बंद करें", endText: "पाठ के दौरान किए बदलाव रखें?", endDiscard: "बिना सहेजे बंद करें", endSave: "सहेजकर बंद करें",
  revertText: "पिछली बार सहेजने के बाद के सारे बदलाव वापस हो जाएँगे।", dropText: "सहेजने पर यह पन्ना योजना से निकल जाएगा।",
};

const bn = {
  title: "পাঠ পরিকল্পনা", signIn: "পরিকল্পনা রাখতে সাইন ইন করুন", name: "পরিকল্পনার নাম", class: "শ্রেণি", general: "সাধারণ (সব শ্রেণি)", fromBoard: "বোর্ডে এখন যা আছে তা দিয়ে শুরু করুন",
  cancel: "বাতিল", ok: "সংরক্ষণ", create: "তৈরি করুন", allPlans: "সব পরিকল্পনা", newPlan: "নতুন পরিকল্পনা", loading: "লোড হচ্ছে…", none: "এখনও কোনো পরিকল্পনা নেই।", pages: "{n}টি পৃষ্ঠা",
  project: "বোর্ডে দেখান", edit: "নাম ও শ্রেণি বদলান", delete: "পরিকল্পনা মুছুন", deleteText: "“{name}” মুছে যাবে। এটি ফেরানো যাবে না।",
  how: "পরিকল্পনা দেখান, পৃষ্ঠা ও টুল যোগ বা পরিবর্তন করুন, তারপর বদলগুলো পরিকল্পনায় সংরক্ষণ করুন বা আগের মতো রাখুন।",
  failed: "কাজটি হয়নি। আবার চেষ্টা করুন।", tooLarge: "পরিকল্পনা বা এর কোনো ফাইল খুব বড়।", full: "পরিকল্পনার সীমা পূর্ণ। আগে একটি মুছুন।", offline: "সংযোগ নেই। আবার চেষ্টা করুন।",
  saved: "পরিকল্পনায় সংরক্ষিত হয়েছে", reverted: "পরিকল্পনা সংরক্ষিত অবস্থায় ফিরেছে", previous: "আগের পৃষ্ঠা", next: "পরের পৃষ্ঠা", cleanShort: "খালি",
  clean: "খালি বোর্ড", backToPlan: "পরিকল্পনায় ফিরুন", keepClean: "এই বোর্ডটি পরিকল্পনায় যোগ করুন", addPage: "পৃষ্ঠা যোগ করুন", dropPage: "এই পৃষ্ঠা সরান",
  save: "বদলগুলো পরিকল্পনায় সংরক্ষণ করুন", revert: "সংরক্ষিত পরিকল্পনায় ফিরুন", end: "পরিকল্পনা বন্ধ করুন",
  endTitle: "পরিকল্পনা বন্ধ করুন", endText: "পাঠের সময় করা বদলগুলো রাখবেন?", endDiscard: "সংরক্ষণ ছাড়া বন্ধ করুন", endSave: "সংরক্ষণ করে বন্ধ করুন",
  revertText: "শেষ সংরক্ষণের পরের সব বদল বাতিল হবে।", dropText: "সংরক্ষণ করলে পৃষ্ঠাটি পরিকল্পনা থেকে বাদ যাবে।",
};

const id = {
  title: "Rencana pelajaran", signIn: "Masuk untuk menyimpan rencana", name: "Nama rencana", class: "Kelas", general: "Umum (semua kelas)", fromBoard: "Mulai dari isi papan saat ini",
  cancel: "Batal", ok: "Simpan", create: "Buat", allPlans: "Semua rencana", newPlan: "Rencana baru", loading: "Memuat…", none: "Belum ada rencana.", pages: "{n} halaman",
  project: "Tampilkan di papan", edit: "Ubah nama dan kelas", delete: "Hapus rencana", deleteText: "“{name}” akan dihapus. Tidak bisa dibatalkan.",
  how: "Tampilkan rencana, tambah atau ubah halaman dan alat, lalu simpan perubahannya ke rencana atau biarkan seperti semula.",
  failed: "Tidak berhasil. Coba lagi.", tooLarge: "Rencana atau salah satu berkasnya terlalu besar.", full: "Batas rencana tercapai. Hapus satu dulu.", offline: "Tidak ada koneksi. Coba lagi.",
  saved: "Disimpan ke rencana", reverted: "Rencana kembali seperti yang disimpan", previous: "Halaman sebelumnya", next: "Halaman berikutnya", cleanShort: "Bersih",
  clean: "Papan bersih", backToPlan: "Kembali ke rencana", keepClean: "Tambahkan papan ini ke rencana", addPage: "Tambah halaman", dropPage: "Keluarkan halaman ini",
  save: "Simpan perubahan ke rencana", revert: "Kembali ke rencana tersimpan", end: "Tutup rencana",
  endTitle: "Tutup rencana", endText: "Simpan perubahan selama pelajaran?", endDiscard: "Tutup tanpa menyimpan", endSave: "Simpan dan tutup",
  revertText: "Semua perubahan sejak penyimpanan terakhir akan dibatalkan.", dropText: "Halaman keluar dari rencana saat Anda menyimpan.",
};

const ur = {
  title: "سبق کے منصوبے", signIn: "منصوبے رکھنے کے لیے سائن اِن کریں", name: "منصوبے کا نام", class: "جماعت", general: "عام (تمام جماعتیں)", fromBoard: "بورڈ پر ابھی جو ہے اس سے شروع کریں",
  cancel: "منسوخ", ok: "محفوظ کریں", create: "بنائیں", allPlans: "تمام منصوبے", newPlan: "نیا منصوبہ", loading: "لوڈ ہو رہا ہے…", none: "ابھی کوئی منصوبہ نہیں۔", pages: "{n} صفحات",
  project: "بورڈ پر دکھائیں", edit: "نام اور جماعت بدلیں", delete: "منصوبہ حذف کریں", deleteText: "“{name}” حذف ہو جائے گا۔ یہ واپس نہیں ہو سکتا۔",
  how: "منصوبہ دکھائیں، صفحات اور ٹول شامل کریں یا بدلیں، پھر تبدیلیاں منصوبے میں محفوظ کریں یا اسے ویسا ہی رہنے دیں۔",
  failed: "یہ نہیں ہو سکا۔ دوبارہ کوشش کریں۔", tooLarge: "منصوبہ یا اس کی کوئی فائل بہت بڑی ہے۔", full: "منصوبوں کی حد پوری ہو گئی۔ پہلے ایک حذف کریں۔", offline: "رابطہ نہیں ہے۔ دوبارہ کوشش کریں۔",
  saved: "منصوبے میں محفوظ ہو گیا", reverted: "منصوبہ محفوظ حالت میں واپس آ گیا", previous: "پچھلا صفحہ", next: "اگلا صفحہ", cleanShort: "خالی",
  clean: "خالی بورڈ", backToPlan: "منصوبے پر واپس", keepClean: "اس بورڈ کو منصوبے میں شامل کریں", addPage: "صفحہ شامل کریں", dropPage: "یہ صفحہ نکالیں",
  save: "تبدیلیاں منصوبے میں محفوظ کریں", revert: "محفوظ منصوبے پر واپس", end: "منصوبہ بند کریں",
  endTitle: "منصوبہ بند کریں", endText: "سبق کے دوران کی تبدیلیاں رکھیں؟", endDiscard: "محفوظ کیے بغیر بند کریں", endSave: "محفوظ کر کے بند کریں",
  revertText: "آخری بار محفوظ کرنے کے بعد کی ہر تبدیلی واپس ہو جائے گی۔", dropText: "محفوظ کرنے پر صفحہ منصوبے سے نکل جائے گا۔",
};

const ja = {
  title: "授業プラン", signIn: "プランを保存するにはログインしてください", name: "プラン名", class: "クラス", general: "共通（全クラス）", fromBoard: "今のボードの内容から始める",
  cancel: "キャンセル", ok: "保存", create: "作成", allPlans: "すべてのプラン", newPlan: "新しいプラン", loading: "読み込み中…", none: "まだプランはありません。", pages: "{n}ページ",
  project: "ボードに表示", edit: "名前とクラスを編集", delete: "プランを削除", deleteText: "「{name}」を削除します。元に戻せません。",
  how: "プランを表示してページやツールを追加・変更し、変更をプランに保存するか、元のまま残せます。",
  failed: "うまくいきませんでした。もう一度お試しください。", tooLarge: "プランまたはファイルが大きすぎます。", full: "プランの上限です。先に1つ削除してください。", offline: "接続できません。もう一度お試しください。",
  saved: "プランに保存しました", reverted: "保存した状態に戻しました", previous: "前のページ", next: "次のページ", cleanShort: "白紙",
  clean: "白紙ボード", backToPlan: "プランに戻る", keepClean: "このボードをプランに追加", addPage: "ページを追加", dropPage: "このページを外す",
  save: "変更をプランに保存", revert: "保存した状態に戻す", end: "プランを閉じる",
  endTitle: "プランを閉じる", endText: "授業中の変更を残しますか？", endDiscard: "保存せずに閉じる", endSave: "保存して閉じる",
  revertText: "最後の保存以降の変更はすべて取り消されます。", dropText: "保存するとこのページはプランから外れます。",
};

const it = {
  title: "Piani di lezione",
  signIn: "Accedi per conservare i piani di lezione",
  name: "Nome del piano",
  class: "Classe",
  general: "Generale (tutte le classi)",
  fromBoard: "Parti da ciò che c'è ora sulla lavagna",
  cancel: "Annulla",
  ok: "Salva",
  create: "Crea",
  allPlans: "Tutti i piani",
  newPlan: "Nuovo piano",
  loading: "Caricamento…",
  none: "Qui non ci sono ancora piani.",
  pages: "{n} pagine",
  project: "Mostra sulla lavagna",
  edit: "Modifica nome e classe",
  delete: "Elimina piano",
  deleteText: "“{name}” verrà eliminato. L'operazione non si può annullare.",
  how: "Mostra un piano, aggiungi o cambia pagine e strumenti, poi salva le modifiche nel piano oppure lascialo com'era.",
  failed: "Non ha funzionato. Riprova.",
  tooLarge: "Il piano o uno dei suoi file è troppo grande.",
  full: "Hai raggiunto il limite di piani. Eliminane prima uno.",
  offline: "Nessuna connessione. Riprova.",
  saved: "Salvato nel piano",
  reverted: "Il piano è tornato com'era stato salvato",
  previous: "Pagina precedente",
  next: "Pagina successiva",
  cleanShort: "Pulita",
  clean: "Lavagna pulita",
  backToPlan: "Torna al piano",
  keepClean: "Aggiungi questa lavagna al piano",
  addPage: "Aggiungi una pagina",
  dropPage: "Rimuovi questa pagina",
  save: "Salva le modifiche nel piano",
  revert: "Torna al piano salvato",
  end: "Chiudi il piano",
  endTitle: "Chiudi il piano",
  endText: "Conservare ciò che hai cambiato durante la lezione?",
  endDiscard: "Chiudi senza salvare",
  endSave: "Salva e chiudi",
  revertText: "Tutto ciò che è cambiato dall'ultimo salvataggio verrà annullato.",
  dropText: "La pagina esce dal piano quando salvi.",
};

const nl = {
  title: "Lesplannen",
  signIn: "Log in om lesplannen te bewaren",
  name: "Naam van het plan",
  class: "Klas",
  general: "Algemeen (alle klassen)",
  fromBoard: "Begin met wat nu op het bord staat",
  cancel: "Annuleren",
  ok: "Opslaan",
  create: "Maken",
  allPlans: "Alle plannen",
  newPlan: "Nieuw plan",
  loading: "Laden…",
  none: "Hier zijn nog geen plannen.",
  pages: "{n} pagina's",
  project: "Op het bord tonen",
  edit: "Naam en klas bewerken",
  delete: "Plan verwijderen",
  deleteText: "“{name}” wordt verwijderd. Dit kan niet ongedaan worden gemaakt.",
  how: "Toon een plan, voeg pagina's en hulpmiddelen toe of wijzig ze, en sla de wijzigingen op in het plan of laat het zoals het was.",
  failed: "Dat is niet gelukt. Probeer het opnieuw.",
  tooLarge: "Het plan of een van de bestanden is te groot.",
  full: "Je hebt de planlimiet bereikt. Verwijder er eerst een.",
  offline: "Geen verbinding. Probeer het opnieuw.",
  saved: "Opgeslagen in het plan",
  reverted: "Het plan is terug zoals het was opgeslagen",
  previous: "Vorige pagina",
  next: "Volgende pagina",
  cleanShort: "Schoon",
  clean: "Schoon bord",
  backToPlan: "Terug naar het plan",
  keepClean: "Dit bord aan het plan toevoegen",
  addPage: "Een pagina toevoegen",
  dropPage: "Deze pagina verwijderen",
  save: "Wijzigingen in het plan opslaan",
  revert: "Terug naar het opgeslagen plan",
  end: "Plan sluiten",
  endTitle: "Plan sluiten",
  endText: "Bewaren wat je tijdens de les hebt gewijzigd?",
  endDiscard: "Sluiten zonder opslaan",
  endSave: "Opslaan en sluiten",
  revertText: "Alles wat sinds de laatste keer opslaan is gewijzigd wordt ongedaan gemaakt.",
  dropText: "De pagina verdwijnt uit het plan wanneer je opslaat.",
};

const all = { en, tr, es, de, fr, pt, ru, ar, hi, bn, id, ur, ja, it, nl };

// planWords("tr")("pages", { n: 3 })
export const planWords = (lang) => (key, values = {}) => {
  const text = all[lang]?.[key] ?? en[key] ?? key;
  return Object.entries(values).reduce((out, [name, value]) => out.replace(`{${name}}`, value), text);
};
