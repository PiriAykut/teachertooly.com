// Ready timelines. Dates are [year, month, day]; `to` is the last day of what lasted longer, NOW for
// what goes on.
const NOW = "now";
const event = (title, g, from, text = "", to = null) => ({ title, g, from, to: to === NOW ? null : to, still: to === NOW, text });
export const timelines = {
  first: {
    tr: {
      title: "Kurtuluştan Cumhuriyete", groups: ["Siyasi Gelişmeler", "Savaşlar"],
      events: [
        event("Atatürk'ün Samsun'a Çıkışı", 0, [1919, 5, 19], "Millî Mücadele'nin başlangıcı sayılır; 19 Mayıs bugün Atatürk'ü Anma, Gençlik ve Spor Bayramı'dır."),
        event("Erzurum Kongresi", 0, [1919, 7, 23], "Vatanın bir bütün olduğu ve parçalanamayacağı kararlaştırıldı.", [1919, 8, 7]),
        event("Sivas Kongresi", 0, [1919, 9, 4], "Bütün yurdu temsil etti; direniş cemiyetleri tek çatı altında toplandı.", [1919, 9, 11]),
        event("TBMM'nin Açılışı", 0, [1920, 4, 23], "Egemenliğin millete ait olduğu ilan edildi. 23 Nisan, Ulusal Egemenlik ve Çocuk Bayramı'dır."),
        event("Sakarya Meydan Muharebesi", 1, [1921, 8, 23], "22 gün 22 gece süren savaş kazanıldı.", [1921, 9, 13]),
        event("Büyük Taarruz", 1, [1922, 8, 26], "30 Ağustos'ta Başkomutanlık Meydan Muharebesi ile zafere ulaşıldı.", [1922, 9, 9]),
        event("Lozan Barış Antlaşması", 0, [1923, 7, 24], "Yeni Türk devletinin bağımsızlığı uluslararası alanda tanındı."),
        event("Cumhuriyet'in İlanı", 0, [1923, 10, 29], "Mustafa Kemal Atatürk ilk cumhurbaşkanı seçildi."),
      ],
    },
    en: {
      title: "Into Space", groups: ["People In Space", "Probes And Telescopes"],
      events: [
        event("Sputnik 1", 1, [1957, 10, 4], "The first artificial satellite to orbit the Earth."),
        event("Yuri Gagarin", 0, [1961, 4, 12], "The first human in space: one orbit in 108 minutes."),
        event("Valentina Tereshkova", 0, [1963, 6, 16], "The first woman in space."),
        event("First Moon Landing", 0, [1969, 7, 20], "Neil Armstrong and Buzz Aldrin walked on the Moon during Apollo 11."),
        event("Hubble Space Telescope", 1, [1990, 4, 24], "Launched aboard the space shuttle Discovery."),
        event("Crew On The Space Station", 0, [2000, 11, 2], "People have lived on the International Space Station ever since."),
        event("Perseverance On Mars", 1, [2021, 2, 18], "The rover landed in Jezero Crater."),
        event("James Webb's First Pictures", 1, [2022, 7, 12], "The deepest infrared view of the universe until then."),
      ],
    },
  },
  ages: {
    tr: {
      title: "Tarih Çağları", groups: ["Çağlar", "Dönüm Noktaları"],
      events: [
        event("İlk Çağ", 0, [-3200], "Yazının Sümerler tarafından kullanılmasıyla başlatılır (yaklaşık tarih).", [375]), event("Kavimler Göçü", 1, [375], "İlk Çağ'ın sonu, Orta Çağ'ın başı kabul edilir."), event("Orta Çağ", 0, [376], "", [1453]), event("İstanbul'un Fethi", 1, [1453, 5, 29], "II. Mehmed İstanbul'u aldı; Orta Çağ'ın sonu sayılır."),
        event("Yeni Çağ", 0, [1454], "", [1789]), event("Fransız İhtilali", 1, [1789, 7, 14], "Bastille Hapishanesi'nin basılmasıyla başladı."), event("Yakın Çağ", 0, [1790], "Günümüze kadar sürer.", NOW),
      ],
    },
    en: {
      title: "Ages Of History", groups: ["Ages", "Turning Points"],
      events: [
        event("Ancient History", 0, [-3200], "Usually counted from the first writing (approximate).", [476]), event("Fall Of Rome", 1, [476], "The last western emperor was deposed; a usual start of the Middle Ages in Europe."), event("Middle Ages", 0, [477], "", [1492]), event("Columbus Reaches America", 1, [1492, 10, 12], "Often taken as the start of the modern era."),
        event("Early Modern Period", 0, [1493], "", [1789]), event("French Revolution", 1, [1789, 7, 14], "The Bastille was stormed."), event("Modern Period", 0, [1790], "It goes on to this day.", NOW),
      ],
    },
  },
  inventions: {
    tr: {
      title: "Buluşlar", groups: ["İletişim", "Ulaşım", "Bilim Ve Sağlık"],
      events: [
        event("Gutenberg'in Matbaası", 0, [1450], "Avrupa'da hareketli harflerle baskı (yaklaşık tarih)."), event("Watt'ın Buhar Makinesi", 1, [1769], "James Watt geliştirdiği makinenin patentini aldı."), event("Çiçek Aşısı", 2, [1796, 5, 14], "Edward Jenner ilk aşıyı uyguladı."), event("Telefon", 0, [1876, 3, 10], "Alexander Graham Bell ilk anlaşılır konuşmayı iletti."),
        event("İlk Motorlu Uçuş", 1, [1903, 12, 17], "Wright Kardeşler 12 saniye havada kaldı."), event("Penisilin", 2, [1928], "Alexander Fleming tarafından bulundu."), event("World Wide Web", 0, [1989], "Tim Berners-Lee tarafından CERN'de önerildi."),
      ],
    },
    en: {
      title: "Inventions", groups: ["Communication", "Transport", "Science And Health"],
      events: [
        event("Gutenberg's Printing Press", 0, [1450], "Printing with movable type in Europe (approximate)."), event("Watt's Steam Engine", 1, [1769], "James Watt patented his improved engine."), event("Smallpox Vaccine", 2, [1796, 5, 14], "Edward Jenner gave the first vaccination."), event("Telephone", 0, [1876, 3, 10], "Alexander Graham Bell sent the first clear sentence."),
        event("First Powered Flight", 1, [1903, 12, 17], "The Wright brothers stayed up for 12 seconds."), event("Penicillin", 2, [1928], "Found by Alexander Fleming."), event("World Wide Web", 0, [1989], "Proposed by Tim Berners-Lee at CERN."),
      ],
    },
  },
};
