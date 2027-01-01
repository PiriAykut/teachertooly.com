// Roots with the affixes they really take. Inflection follows rules (wordbuilder.logic.js);
// words made with derivational affixes are listed one by one, because not every one exists.
//
// Turkish: soft: the last consonant softens before a vowel; drop: the last vowel falls out;
// front: takes front vowels although its last vowel is a back one; aorist: the vowel of "-r".
// made: { "affix.affix": meaning } with the affixes in order.
export const turkish = {
  kitap: { type: "noun", soft: true, means: "Okumak için bir araya getirilmiş sayfalar", made: { lik: "Kitapların konduğu raf veya dolap", ci: "Kitap satan kişi", li: "Kitabı olan", siz: "Kitabı olmayan", "ci.lik": "Kitap satma işi" } },
  göz: { type: "noun", means: "Görme organı", made: { lik: "Daha iyi görmek için takılan araç", "lik.ci": "Gözlük yapan veya satan kişi", "lik.ci.lik": "Gözlükçünün işi", "lik.li": "Gözlük takan", "lik.siz": "Gözlüğü olmayan", ci: "Gözetleyen, nöbet tutan kişi" } },
  ağaç: { type: "noun", soft: true, means: "Gövdesi odunsu, uzun ömürlü bitki", made: { lik: "Ağacı çok olan yer", li: "Ağacı olan", siz: "Ağacı olmayan" } },
  çiçek: { type: "noun", soft: true, means: "Bitkinin renkli, kokulu bölümü", made: { ci: "Çiçek satan kişi", li: "Çiçeği olan", lik: "Çiçek konan veya yetiştirilen yer", siz: "Çiçeği olmayan", "ci.lik": "Çiçek yetiştirme ve satma işi" } },
  renk: { type: "noun", soft: true, means: "Işığın gözde bıraktığı izlenim", made: { li: "Renkleri olan", siz: "Rengi olmayan", "li.lik": "Renkli olma durumu", "siz.lik": "Renksiz olma durumu" } },
  tuz: { type: "noun", means: "Yemeklere tat veren beyaz madde", made: { lik: "Tuz konan kap", li: "Tuzu olan", siz: "Tuzu olmayan", "siz.lik": "Tuzsuz olma durumu" } },
  yol: { type: "noun", means: "Bir yerden bir yere gitmek için izlenen yer", made: { ci: "Yolculuk eden kişi", "ci.lik": "Bir yerden bir yere gitme", daş: "Birlikte yola çıkan, arkadaş", "daş.lik": "Yoldaş olma durumu" } },
  arkadaş: { type: "noun", means: "Birbirini seven, birlikte vakit geçiren kişilerden her biri", made: { lik: "Arkadaş olma durumu", ce: "Arkadaşa yakışır biçimde", siz: "Arkadaşı olmayan" } },
  ev: { type: "noun", means: "İçinde yaşanan yapı", made: { li: "Evlenmiş olan", siz: "Evi olmayan", cil: "Evine düşkün; evde beslenen", "li.lik": "Evli olma durumu" } },
  deniz: { type: "noun", means: "Büyük tuzlu su kütlesi", made: { ci: "Gemide çalışan kişi", "ci.lik": "Deniz ve gemi işleri" } },
  burun: { type: "noun", drop: true, means: "Koklama ve soluk alma organı", made: { siz: "Burnu olmayan" } },
  şehir: { type: "noun", drop: true, means: "Kalabalık nüfuslu büyük yerleşim yeri", made: { li: "Şehirde yaşayan kişi", "li.lik": "Şehirli olma durumu" } },
  saat: { type: "noun", front: true, means: "Zamanı ölçen araç; altmış dakika", made: { ci: "Saat satan veya onaran kişi", lik: "Belirtilen saat kadar süren", li: "Saati olan", "ci.lik": "Saatçinin işi" } },
  gel: { type: "verb", aorist: "ır", means: "Bulunulan yere ulaşmak" },
  oku: { type: "verb", aorist: "r", means: "Yazıya bakıp ne dendiğini anlamak" },
  yaz: { type: "verb", aorist: "ar", means: "Düşünceyi harflerle göstermek" },
  git: { type: "verb", soft: true, aorist: "ar", means: "Bir yere doğru yola çıkmak" },
  koş: { type: "verb", aorist: "ar", means: "Hızlı adımlarla ilerlemek" },
  başla: { type: "verb", aorist: "r", means: "Bir işe girişmek" },
  konuş: { type: "verb", aorist: "ır", means: "Düşünceyi sözle anlatmak" },
};

// English: the affixes in the order they are added; un- and re- and dis- and mis- go in front.
// twice: the last consonant is doubled before a vowel.
export const english = {
  happy: { means: "feeling good and pleased", made: { un: "not happy", ness: "the state of being happy", ly: "in a happy way", er: "more happy", est: "most happy", "un.ness": "the state of not being happy", "un.ly": "in a sad way" } },
  help: { means: "to do something for somebody", made: { er: "a person who helps", ful: "giving help", less: "not able to help oneself", ed: "did this in the past", ing: "doing it now", s: "he or she does it", "ful.ly": "in a way that helps", "less.ness": "the state of being helpless", "ful.un": "not giving help", "er.s": "more than one helper" } },
  play: { means: "to have fun; to take part in a game", made: { er: "a person who plays", ful: "fond of fun", re: "to play once more", ed: "did this in the past", ing: "doing it now", s: "he or she does it", "er.s": "more than one player", "ful.ly": "in a playful way", "re.ed": "played once more" } },
  hope: { means: "to want something to happen", made: { ful: "full of hope", less: "without hope", ed: "did this in the past", ing: "doing it now", s: "he or she does it", "ful.ly": "in a hopeful way", "less.ness": "the state of having no hope" } },
  care: { means: "to look after; serious attention", made: { ful: "taking care", less: "not taking care", ed: "did this in the past", ing: "doing it now; kind", er: "a person who looks after somebody", s: "he or she does it", "ful.ly": "in a careful way", "less.ness": "not paying attention", "er.s": "more than one carer" } },
  run: { twice: true, means: "to move fast on foot", made: { er: "a person who runs", ing: "doing it now", s: "he or she does it", "er.s": "more than one runner", re: "to run again" } },
  stop: { twice: true, means: "to end a movement", made: { ed: "did this in the past", ing: "doing it now", able: "able to be stopped", s: "he or she does it", "able.un": "not able to be stopped" } },
  use: { means: "to do something with a tool", made: { er: "a person who uses something", ful: "helpful for some purpose", less: "of no use", able: "good enough to use", re: "to use again", ed: "did this in the past", ing: "doing it now", s: "he or she does it", "er.s": "more than one user", "re.able": "can be used again", "able.un": "too bad to use", mis: "to use wrongly" } },
  agree: { means: "to have the same opinion", made: { dis: "to have another opinion", ment: "an opinion or plan that is shared", able: "pleasant", s: "he or she does it", "dis.ment": "having different opinions", "ment.s": "more than one agreement", "able.dis": "not pleasant" } },
  kind: { means: "friendly and good to others", made: { un: "not kind", ness: "the quality of being kind", ly: "in a kind way", er: "more kind", est: "most kind", "un.ness": "the quality of not being kind" } },
  friend: { means: "a person you like and know well", made: { s: "more than one friend", ly: "like a friend, kind", ship: "the bond between friends", less: "without friends", "ly.ness": "the quality of being friendly", "ly.un": "not friendly", "ship.s": "more than one friendship" } },
  carry: { means: "to take from one place to another", made: { er: "something or somebody that carries", ed: "did this in the past", ing: "doing it now", s: "he or she does it", "er.s": "more than one carrier" } },
};
