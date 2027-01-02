// Texts of all live tools, [Turkish, English].
export const liveWords = {
  start: ["Katılımı Aç", "Open Session"], stop: ["Oturumu Kapat", "End Session"], stopAsk: ["Oturum kapansın mı? Öğrencilerin bağlantısı kesilir; burada görünen sonuçlar kalır.", "End the session? Students are disconnected; the results shown here stay."],
  locked: ["Yeni Katılıma Kapalı", "Closed To Newcomers"], joinAt: ["Katılmak için", "To join, go to"], code: ["Kod", "Code"], here: ["{n} öğrenci", "{n} students"], opening: ["Oturum açılıyor…", "Opening the session…"],
  students: ["Katılanlar", "Students"], nobody: ["Henüz kimse katılmadı.", "Nobody has joined yet."], letIn: ["İçeri Al", "Let In"], remove: ["Çıkar", "Remove"], removeAsk: ["{name} oturumdan çıkarılsın mı?", "Remove {name} from the session?"],
  waiting: ["Onay Bekliyor", "Waiting"], away: ["Bağlantısı Yok", "Not Connected"], approve: ["Katılanları Onayla", "Approve Students"], anonymous: ["İsimsiz", "Anonymous"],
  offline: ["Canlı katılım internet ister. Bağlantı gelince kendiliğinden devam eder.", "Live sessions need the internet. This goes on by itself when the connection is back."],
  failed: ["Sunucuya ulaşılamadı, yeniden deneniyor…", "The server can't be reached; trying again…"], tool_off: ["Bu araç şu anda kapalı.", "This tool is switched off at the moment."],
  elsewhere: ["Oturumu tahta olan cihaz yürütüyor; buradan kumanda edebilirsiniz.", "The board's own device runs the session; you can control it from here."],
  privacy: ["Öğrenciler hesap açmaz; gerçek ad yerine takma ad isteyin. Adlar ve cevaplar oturumdan bir gün sonra sunucudan silinir.", "Students need no account; ask for a nickname, not a full name. Names and answers are deleted from the server a day after the session."],
  how: ["Nasıl Çalışır?", "How It Works"], how1: ["“{start}” düğmesine basın; ekranda bir kod ve karekod çıkar.", "Press “{start}”; a code and a QR code appear on the screen."],
  how2: ["Öğrenciler telefonlarında {host}/join adresini açar ya da karekodu okutur.", "Students open {host}/join on their phones or scan the QR code."], how3: ["Katılanları görürsünüz; cevaplar geldikçe bu ekranda toplanır.", "You see who has joined; their answers gather on this screen as they come in."],
  results: ["Sonuçlar", "Results"], qr: ["Katılma adresinin QR kodu", "QR code of the address to join"], noDevices: ["Cihazsız Sayım", "Count By Hand"], noDevicesHint: ["Öğrenci cihazı yoksa el kaldıranları sayıp yazın.", "Without student devices, count raised hands and enter them."],
  csv: ["Tabloyu İndir (CSV)", "Download Table (CSV)"], back: ["Geri", "Back"], next: ["Sonraki", "Next"], approveOne: ["Onayla", "Approve"], hide: ["Gizle", "Hide"], show: ["Göster", "Show"], drop: ["Sil", "Delete"], pending: ["Onay Bekleyenler", "Waiting For Approval"],
  doubt: ["Kontrol Edin", "Please Check"], nothing: ["Henüz cevap yok.", "No answers yet."], answeredOf: ["{n} / {of} cevap", "{n} of {of} answered"],
};

// The student's own screen.
export const studentWords = {
  title: ["Derse Katıl", "Join The Lesson"], lead: ["Tahtadaki kodu yazın.", "Enter the code on the board."], code: ["Kod", "Code"], name: ["Takma Ad", "Nickname"], nameHint: ["Gerçek adınızı ya da soyadınızı yazmayın.", "Don't use your full name."],
  join: ["Katıl", "Join"], go: ["Devam Et", "Continue"], bad_code: ["Bu kodla açık bir oturum yok.", "There is no open session with this code."], bad_name: ["Bir takma ad yazın.", "Enter a nickname."], locked: ["Oturum yeni katılıma kapalı.", "The session is closed to newcomers."],
  full: ["Oturum dolu.", "The session is full."], too_many: ["Çok fazla deneme yapıldı. Biraz bekleyin.", "Too many tries. Wait a little."], offline: ["İnternet bağlantısı yok. Yeniden deneniyor…", "No internet connection. Trying again…"], failed: ["Bir sorun oldu. Yeniden deneyin.", "Something went wrong. Try again."],
  waiting: ["Öğretmeninizin sizi içeri alması bekleniyor…", "Waiting for your teacher to let you in…"], lobby: ["Hazırsınız! Ders birazdan başlıyor.", "You're in! It starts in a moment."], gone: ["Oturumdan çıktınız.", "You have left the session."], ended: ["Oturum bitti. Teşekkürler!", "The session has ended. Thank you!"],
  send: ["Gönder", "Send"], sent: ["Cevabınız gönderildi.", "Your answer has been sent."], closed: ["Cevap süresi doldu.", "Answering has closed."], answered: ["Zaten cevap verdiniz.", "You have already answered."], waitNext: ["Tahtaya bakın, birazdan devam ediyor.", "Look at the board; more in a moment."], too_large: ["Çizim çok büyük. Birkaç çizgiyi geri alın.", "The drawing is too large. Undo a few lines."],
  right: ["Doğru!", "Correct!"], wrong: ["Bu kez olmadı", "Not this time"], half: ["Kısmen doğru", "Partly right"], noAnswer: ["Cevap vermediniz", "You didn't answer"], answer: ["Doğru cevap", "Right answer"], points: ["{n} puan", "{n} points"], rank: ["{n}. sıradasınız", "You are number {n}"],
  left: ["{n} saniye", "{n} seconds"], question: ["Soru {n} / {of}", "Question {n} of {of}"], box: ["Öğretmeninize sormak istediğiniz soruyu yazın.", "Write a question for your teacher."], boxAnon: ["Adınız görünmez.", "Your name is not shown."], more: ["Bir Tane Daha", "Another One"], noMore: ["Gönderebileceğiniz kadar gönderdiniz.", "You have sent as many as you can."],
  word: ["Bir kelime yazın", "Write a word"], mood: ["Konuyu ne kadar anladınız?", "How well did you understand?"], got: ["Anladım", "Got It"], unsure: ["Emin Değilim", "Not Sure"], lost: ["Anlamadım", "I'm Lost"], draw: ["Çizin", "Draw"], undo: ["Geri Al", "Undo"], clear: ["Temizle", "Clear"], again: ["Çizimi Yenile", "Send Again"],
  colour: ["Renk {n}", "Colour {n}"], board: ["Çizim alanı", "Drawing area"], leave: ["Ayrıl", "Leave"], thin: ["İnce", "Thin"], thick: ["Kalın", "Thick"],
  yes: ["Doğru", "True"], no: ["Yanlış", "False"], finished: ["Sınav bitti!", "The quiz is over!"], another: ["Başka Oturuma Katıl", "Join Another"],
};
