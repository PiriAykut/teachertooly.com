import { makeQuestion } from "./examples";

// The questions the games open with.
const c = (text, options, answer) => ["choice", { text, options: options.split("|"), answer }];
const t = (text, answer) => ["truefalse", { text, answer }];
const n = (text, answer) => ["number", { text, answer }];
const s = (text, answers) => ["short", { text, answers: answers.split("|") }];

const teamquiz = {
  tr: [
    ["Türkçe", [c("“Hızlı” kelimesinin zıt anlamlısı hangisidir?", "Çabuk|Yavaş|Seri|Uzun", 1), t("“Kitaplık” kelimesi yapım eki almıştır.", true), c("Hangisi özel isimdir?", "şehir|nehir|Ankara|okul", 2), ["order", { text: "Kelimeleri sözlük sırasına koyun.", items: ["araba", "balık", "ceviz", "deniz"] }]]],
    ["Matematik", [n("9 × 6 kaçtır?", 54), c("Hangisi asal sayıdır?", "9|15|17|21", 2), n("Bir kenarı 7 cm olan karenin çevresi kaç santimetredir?", 28), n("200'ün %15'i kaçtır?", 30)]],
    ["Fen Bilimleri", [c("Hangisi Güneş'e en yakın gezegendir?", "Venüs|Merkür|Mars|Dünya", 1), t("Ses boşlukta yayılmaz.", true), s("Kanı vücuda pompalayan organımız hangisidir?", "kalp|yürek"), ["match", { text: "Duyu organlarını eşleştirin.", pairs: [{ a: "Göz", b: "Görme" }, { a: "Kulak", b: "İşitme" }, { a: "Burun", b: "Koklama" }] }]]],
    ["Genel Kültür", [c("Türkiye'nin en kalabalık şehri hangisidir?", "Ankara|İzmir|İstanbul|Bursa", 2), c("Olimpiyat bayrağında kaç halka vardır?", "4|5|6|7", 1), s("Dünyanın en büyük okyanusu hangisidir?", "Büyük Okyanus|Pasifik|Pasifik Okyanusu"), c("“İstiklal Marşı”nın şairi kimdir?", "Mehmet Âkif Ersoy|Yahya Kemal Beyatlı|Orhan Veli Kanık|Cahit Sıtkı Tarancı", 0)]],
  ],
  en: [
    ["English", [c("Which word is the opposite of “fast”?", "Quick|Slow|Rapid|Long", 1), t("“Happiness” is a noun.", true), c("Which of these is a proper noun?", "city|river|London|school", 2), ["order", { text: "Put the words in alphabetical order.", items: ["apple", "bread", "candle", "door"] }]]],
    ["Maths", [n("What is 9 × 6?", 54), c("Which is a prime number?", "9|15|17|21", 2), n("A square has sides of 7 cm. What is its perimeter in centimetres?", 28), n("What is 15% of 200?", 30)]],
    ["Science", [c("Which planet is closest to the Sun?", "Venus|Mercury|Mars|Earth", 1), t("Sound cannot travel through empty space.", true), s("Which organ pumps blood around the body?", "heart|the heart"), ["match", { text: "Match the sense organs.", pairs: [{ a: "Eye", b: "Sight" }, { a: "Ear", b: "Hearing" }, { a: "Nose", b: "Smell" }] }]]],
    ["General Knowledge", [c("Which is the capital of Spain?", "Lisbon|Barcelona|Madrid|Rome", 2), c("How many rings are on the Olympic flag?", "4|5|6|7", 1), s("Which is the largest ocean on Earth?", "Pacific|Pacific Ocean|the Pacific|the Pacific Ocean"), c("Who wrote “Romeo and Juliet”?", "William Shakespeare|Charles Dickens|Jane Austen|Mark Twain", 0)]],
  ],
};
const treasure = {
  tr: [
    n("Gemide 24 korsan var. 9'u adaya indi. Gemide kaç korsan kaldı?", 15), c("Pusulanın renkli ucu hangi yönü gösterir?", "Güney|Kuzey|Doğu|Batı", 1), t("Palmiye bir hayvandır.", false), n("6 sandıkta 8'er altın var. Toplam kaç altın var?", 48), c("Hangisi denizde yaşar?", "Deve|Yunus|Kartal|Tilki", 1),
    ["order", { text: "Kısadan uzuna sıralayın.", items: ["1 santimetre", "1 metre", "1 kilometre"] }], c("Dört yanı sularla çevrili kara parçasına ne denir?", "Ada|Dağ|Ova|Vadi", 0), t("Dünya yüzeyinin çoğu sularla kaplıdır.", true), n("Yarım saat kaç dakikadır?", 30), s("Gemiyi yöneten kişiye ne denir?", "kaptan"), c("Hangi şeklin üç kenarı vardır?", "Kare|Üçgen|Daire|Dikdörtgen", 1), n("45 altını 5 korsan eşit paylaşırsa her birine kaç altın düşer?", 9),
  ],
  en: [
    n("There are 24 pirates on the ship and 9 go ashore. How many stay on the ship?", 15), c("Which way does the coloured end of a compass needle point?", "South|North|East|West", 1), t("A palm is an animal.", false), n("There are 6 chests with 8 gold coins in each. How many coins are there?", 48), c("Which of these lives in the sea?", "Camel|Dolphin|Eagle|Fox", 1),
    ["order", { text: "Put these in order, shortest first.", items: ["1 centimetre", "1 metre", "1 kilometre"] }], c("What do we call land with water all around it?", "Island|Mountain|Plain|Valley", 0), t("Most of the Earth's surface is covered by water.", true), n("How many minutes are there in half an hour?", 30), s("What do we call the person in charge of a ship?", "captain|the captain"), c("Which shape has three sides?", "Square|Triangle|Circle|Rectangle", 1), n("5 pirates share 45 coins equally. How many does each one get?", 9),
  ],
};
const hinted = ([type, rest], hint) => [type, { ...rest, hint }];
const escape = {
  museum: {
    tr: [
      hinted(n("Örüntüyü tamamlayın: 2, 4, 8, 16, ?", 32), "Her sayı bir öncekinin iki katı."), hinted(c("Kapının üstünde “Dört ayaklıyım ama yürüyemem” yazıyor. Ben neyim?", "Kedi|Masa|Kuş|Bulut", 1), "Üstünde yemek yenir."), hinted(s("Harfleri düzeltin: K – A – T – İ – P. Kütüphanede çok bulunur.", "kitap"), "Okunur."),
      hinted(["order", { text: "Büyükten küçüğe sıralayın.", items: ["1000", "0,9", "0,75", "0,5"] }], "Virgülden sonraki ilk basamağa bakın."), hinted(n("Duvarda 3 örümcek ve 2 sinek var. Toplam kaç bacak eder?", 36), "Örümceğin 8, sineğin 6 bacağı vardır."),
    ],
    en: [
      hinted(n("Finish the pattern: 2, 4, 8, 16, ?", 32), "Each number is twice the one before."), hinted(c("Above the door it says “I have four legs but cannot walk”. What am I?", "Cat|Table|Bird|Cloud", 1), "People eat at it."), hinted(s("Unscramble the letters: K – O – B – O. A library is full of them.", "book"), "You read it."),
      hinted(["order", { text: "Put these in order, largest first.", items: ["1000", "0.9", "0.75", "0.5"] }], "Look at the first digit after the point."), hinted(n("There are 3 spiders and 2 flies on the wall. How many legs is that altogether?", 36), "A spider has 8 legs, a fly has 6."),
    ],
  },
  space: {
    tr: [
      hinted(n("Ekranda bir örüntü yanıp sönüyor: 1, 4, 9, 16, ? Sıradaki sayı kaç?", 25), "1 × 1, 2 × 2, 3 × 3…"), hinted(c("Rotayı Güneş'e en yakın gezegene göre ayarlayın. Hangisi?", "Venüs|Merkür|Mars|Dünya", 1), "Gezegenlerin en küçüğüdür."),
      hinted(s("Harfleri düzeltin: T – E – K – O – R. Uzaya onunla çıkılır.", "roket"), "Geri sayım bitince ateşlenir."), hinted(["order", { text: "Güneş'e en yakından en uzağa sıralayın.", items: ["Venüs", "Dünya", "Mars", "Jüpiter"] }], "Dünya, Güneş'e en yakın üçüncü gezegendir."),
      hinted(n("48 birim oksijen var ve her saat 3 birim azalıyor. Kaç saat yeter?", 16), "48'i 3'e bölün."),
    ],
    en: [
      hinted(n("A pattern flashes on the screen: 1, 4, 9, 16, ? What is the next number?", 25), "1 × 1, 2 × 2, 3 × 3…"), hinted(c("Set the course by the planet nearest the Sun. Which one is it?", "Venus|Mercury|Mars|Earth", 1), "It is the smallest planet."),
      hinted(s("Unscramble the letters: T – E – K – C – O – R. It takes you to space.", "rocket"), "It fires when the countdown ends."), hinted(["order", { text: "Put these in order, nearest the Sun first.", items: ["Venus", "Earth", "Mars", "Jupiter"] }], "The Earth is the third planet from the Sun."),
      hinted(n("There are 48 units of oxygen and 3 are used every hour. How many hours will it last?", 16), "Divide 48 by 3."),
    ],
  },
  pirate: {
    tr: [
      hinted(n("Sandıkta 5 kese, her kesede 12 altın var. Toplam kaç altın eder?", 60), "5 × 12"), hinted(c("Pusulanın renkli ucu hangi yönü gösterir?", "Doğu|Batı|Kuzey|Güney", 2), "Kutup Yıldızı da o yöndedir."),
      hinted(s("Harfleri düzeltin: İ – M – E – G. Korsanlar onunla yolculuk eder.", "gemi"), "Yelkenleri vardır."), hinted(["order", { text: "Kısadan uzuna sıralayın.", items: ["1 milimetre", "1 santimetre", "1 metre", "1 kilometre"] }], "Bir metre 100 santimetredir."),
      hinted(c("Denizleri var ama suyu yok, şehirleri var ama evleri yok. Bu nedir?", "Kitap|Harita|Ada|Ayna", 1), "Hazine onunla aranır."),
    ],
    en: [
      hinted(n("There are 5 bags in the chest with 12 gold coins in each. How many coins is that?", 60), "5 × 12"), hinted(c("Which way does the coloured end of a compass needle point?", "East|West|North|South", 2), "The Pole Star is that way too."),
      hinted(s("Unscramble the letters: P – I – H – S. Pirates travel in one.", "ship"), "It has sails."), hinted(["order", { text: "Put these in order, shortest first.", items: ["1 millimetre", "1 centimetre", "1 metre", "1 kilometre"] }], "There are 100 centimetres in a metre."),
      hinted(c("It has seas without water and cities without houses. What is it?", "A book|A map|An island|A mirror", 1), "You look for treasure with one."),
    ],
  },
};
const make = (list) => list.map(([type, rest]) => makeQuestion(type, rest));
const side = (lang) => (lang === "tr" ? "tr" : "en");
export const quizBoard = (lang) => teamquiz[side(lang)].map(([name, list]) => ({ name, questions: make(list) }));
export const treasureQuestions = (lang) => make(treasure[side(lang)]);
export const escapeQuestions = (lang, room = "museum") => make(escape[room][side(lang)]);
