// Words to tell without the five forbidden ones: word | forbidden, …
export const decks = {
  tr: `Kitap|okumak, sayfa, kütüphane, yazar, roman
Şemsiye|yağmur, ıslanmak, açmak, el, hava
Futbol|top, gol, takım, kale, saha
Okul|öğrenci, öğretmen, ders, sınıf, zil
Dondurma|soğuk, yaz, külah, tatlı, yemek
Doktor|hasta, hastane, ilaç, muayene, iğne
Uçak|uçmak, pilot, hava, kanat, havaalanı
Saat|zaman, dakika, kol, akrep, kaç
Telefon|aramak, konuşmak, mesaj, cep, çalmak
Buzdolabı|mutfak, soğuk, yiyecek, kapı, süt
Ayna|bakmak, cam, yüz, görüntü, yansıma
Kardan Adam|kış, havuç, burun, beyaz, yapmak
Bisiklet|pedal, tekerlek, binmek, sürmek, zincir
Fil|hortum, büyük, hayvan, gri, kulak
Deniz|su, mavi, yüzmek, dalga, tuzlu
Öğretmen|okul, ders, sınıf, öğrenci, anlatmak
Arı|bal, çiçek, kovan, sokmak, vızıldamak
Pasta|doğum günü, mum, dilim, tatlı, krema
Ekmek|fırın, un, yemek, buğday, dilim
Güneş|sıcak, ışık, gökyüzü, sarı, gündüz
Gökkuşağı|renk, yağmur, yedi, gökyüzü, güneş
Kütüphane|kitap, okumak, sessiz, raf, ödünç
Diş Fırçası|macun, ağız, temiz, sabah, beyaz
Penguen|kutup, buz, kuş, siyah, yürümek
Harita|ülke, yer, bulmak, atlas, yol
Köprü|geçmek, nehir, araba, boğaz, üst
Ressam|boya, fırça, tablo, resim, çizmek
Bayrak|ülke, direk, dalgalanmak, kırmızı, ay yıldız
Karınca|küçük, çalışkan, yuva, böcek, siyah
Uzay|gezegen, roket, astronot, yıldız, boşluk
Tren|ray, vagon, istasyon, makinist, yolculuk
Gözlük|görmek, göz, cam, takmak, numara
Piknik|sepet, ağaç, yemek, örtü, kır
Hazine|altın, sandık, harita, korsan, gömmek
Çadır|kamp, uyumak, kurmak, doğa, kumaş
Mıknatıs|çekmek, demir, kutup, metal, yapışmak
Fotoğraf|çekmek, makine, resim, gülümsemek, albüm
İtfaiyeci|yangın, su, hortum, kırmızı, söndürmek
Dünya|gezegen, yaşamak, yuvarlak, dönmek, küre
Rüya|uyku, gece, görmek, kâbus, yatak`,
  en: `Book|read, page, library, author, story
Umbrella|rain, wet, open, hold, weather
Football|ball, goal, team, kick, pitch
School|pupil, teacher, lesson, class, bell
Ice Cream|cold, summer, cone, sweet, eat
Doctor|ill, hospital, medicine, patient, nurse
Aeroplane|fly, pilot, sky, wing, airport
Clock|time, minute, hands, wall, tick
Telephone|call, talk, text, mobile, ring
Fridge|kitchen, cold, food, door, milk
Mirror|look, glass, face, see, reflection
Snowman|winter, carrot, nose, white, build
Bicycle|pedal, wheel, ride, chain, two
Elephant|trunk, big, animal, grey, ears
Sea|water, blue, swim, wave, salt
Teacher|school, lesson, class, pupil, explain
Bee|honey, flower, hive, sting, buzz
Cake|birthday, candle, slice, sweet, bake
Bread|bakery, flour, eat, slice, toast
Sun|hot, light, sky, yellow, day
Rainbow|colour, rain, seven, sky, arch
Library|book, read, quiet, shelf, borrow
Toothbrush|paste, mouth, clean, morning, white
Penguin|ice, bird, black, waddle, south
Map|country, place, find, atlas, road
Bridge|cross, river, car, over, water
Painter|paint, brush, picture, art, colour
Flag|country, pole, wave, colours, wind
Ant|small, busy, nest, insect, black
Space|planet, rocket, astronaut, star, empty
Train|track, carriage, station, driver, journey
Glasses|see, eyes, lens, wear, nose
Picnic|basket, grass, food, blanket, outside
Treasure|gold, chest, map, pirate, bury
Tent|camp, sleep, pitch, outdoors, canvas
Magnet|attract, iron, pole, metal, stick
Photo|take, camera, picture, smile, album
Firefighter|fire, water, hose, red, rescue
Earth|planet, live, round, spin, globe
Dream|sleep, night, see, nightmare, bed`,
};
export const wordsOf = (lang) => decks[lang === "tr" ? "tr" : "en"].split("\n").map((line, n) => {
  const [word, banned] = line.split("|");
  return { id: `r${n}`, word, banned: banned.split(", ") };
});
