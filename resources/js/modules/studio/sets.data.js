import { treasureQuestions } from "./games.data";
import { cleanQuestion, readLines } from "./questions";

// Ready question sets for every tool that asks. One question a line, as readLines() reads them:
// "Question = *right | wrong", "Statement = doğru" (or true / false), "Question = answer".
const sets = {
  tr: [
    ["Matematik: İlkokul", `
48 + 27 kaçtır? = 65 | *75 | 76 | 85
Hangisi en büyük sayıdır? = 399 | 409 | *490 | 394
6 × 7 = 42
Bir yıl kaç aydır? = 10 | 11 | *12 | 13
Üçgenin dört köşesi vardır. = yanlış
Bir düzine kaç tanedir? = 6 | 10 | *12 | 20
Yarım elma ile yarım elma bir bütün elma eder. = doğru
100 − 36 kaçtır? = *64 | 66 | 74 | 76`],
    ["Matematik: Ortaokul", `
Hangisi asal sayıdır? = 21 | 27 | *29 | 33
Bir üçgenin iç açılarının toplamı kaç derecedir? = 90 | *180 | 270 | 360
240'ın %25'i kaçtır? = 48 | *60 | 72 | 80
(−3) × (−4) işleminin sonucu kaçtır? = −12 | −7 | 7 | *12
2x + 5 = 17 ise x kaçtır? = 5 | *6 | 7 | 11
Bütün dikdörtgenler karedir. = yanlış
3/4 kesrinin ondalık gösterimi hangisidir? = 0,34 | 0,7 | *0,75 | 1,33
2 üzeri 5 kaçtır? = 10 | 25 | *32 | 64`],
    ["Fen: İlkokul", `
Hangisi canlı bir varlıktır? = Taş | *Mantar | Bulut | Bisiklet
Dünya'nın doğal uydusu hangisidir? = Güneş | Mars | *Ay | Venüs
Buz ısınınca erir. = doğru
Hangi duyu organımızla koku alırız? = Göz | Kulak | *Burun | Dil
Bitkiler kökleriyle topraktan ne alır? = Işık | *Su | Ses | Oksijen
Mıknatıs tahta kaşığı çeker. = yanlış
Kelebeğin yavrusuna ne denir? = *Tırtıl | Kozalak | Larva balığı | Kurbağa yavrusu
Hangisi doğal ışık kaynağıdır? = Fener | Lamba | Mum | *Güneş`],
    ["Fen: Ortaokul", `
Suyun kimyasal formülü hangisidir? = CO₂ | *H₂O | O₂ | NaCl
Bitkiler fotosentez sırasında havaya hangi gazı verir? = Azot | Karbondioksit | *Oksijen | Hidrojen
Kuvvetin birimi hangisidir? = Joule | *Newton | Watt | Volt
Kalbimiz kaç odacıklıdır? = 2 | 3 | *4 | 5
Ses, boşlukta yayılır. = yanlış
Hangisi fiziksel değişimdir? = Kâğıdın yanması | Demirin paslanması | *Camın kırılması | Sütün ekşimesi
Atomun çekirdeğinde hangi parçacıklar bulunur? = *Proton ve nötron | Proton ve elektron | Yalnız elektron | Yalnız nötron
Mitokondri hücrede enerji üretiminde görevlidir. = doğru`],
    ["Coğrafya", `
Türkiye'nin başkenti neresidir? = İstanbul | *Ankara | İzmir | Bursa
Yüz ölçümü en büyük kıta hangisidir? = Afrika | Avrupa | *Asya | Antarktika
Türkiye'nin en yüksek dağı hangisidir? = Erciyes | Uludağ | Kaçkar | *Ağrı Dağı
Dünya'nın en büyük okyanusu hangisidir? = *Büyük Okyanus | Atlas Okyanusu | Hint Okyanusu | Arktik Okyanusu
Ekvator, Dünya'yı kuzey ve güney yarım küreye ayırır. = doğru
Türkiye'nin en büyük gölü hangisidir? = Tuz Gölü | *Van Gölü | Eğirdir Gölü | İznik Gölü
Güneş batıdan doğar. = yanlış
Mısır hangi kıtadadır? = Avrupa | *Afrika | Güney Amerika | Avustralya`],
    ["Trafik Ve Güvenlik", `
Yayalar hangi ışıkta karşıya geçer? = Kırmızı | Sarı | *Yeşil | Hepsinde
Arabada emniyet kemeri yalnızca uzun yolda takılır. = yanlış
Türkiye'de acil durumda hangi numara aranır? = 100 | *112 | 155 | 444
Bisiklete binerken başa ne takılır? = Şapka | Bere | *Kask | Atkı
Yolun karşısına geçerken önce hangi yöne bakılır? = *Sola | Sağa | Yukarı | Arkaya
İnternette tanımadığımız kişilere adresimizi vermeyiz. = doğru
Deprem sırasında ne yapılır? = Asansöre binilir | Balkona çıkılır | *Çök, kapan, tutun | Merdivenlere koşulur
Islak elle prize dokunmak tehlikelidir. = doğru`],
    ["İngilizce: Başlangıç", `
“Apple” ne demektir? = Armut | *Elma | Üzüm | Kiraz
“Kırmızı” kelimesinin İngilizcesi hangisidir? = Blue | Green | *Red | Yellow
“Good morning” günün hangi vaktinde söylenir? = *Sabah | Öğleden sonra | Akşam | Gece
“Seven” hangi sayıdır? = 6 | *7 | 8 | 9
Hangisi bir hayvandır? = Table | Window | *Rabbit | Pencil
“Mother” kelimesi “baba” demektir. = yanlış
“She ___ a teacher.” cümlesinde boşluğa hangisi gelir? = am | *is | are | be
Cumartesi günü İngilizcede “Saturday” demektir. = doğru`],
  ],
  en: [
    ["Maths: Primary", `
What is 48 + 27? = 65 | *75 | 76 | 85
Which is the largest number? = 399 | 409 | *490 | 394
6 × 7 = 42
How many months are there in a year? = 10 | 11 | *12 | 13
A triangle has four corners. = false
How many are there in a dozen? = 6 | 10 | *12 | 20
Two halves make a whole. = true
What is 100 − 36? = *64 | 66 | 74 | 76`],
    ["Maths: Secondary", `
Which is a prime number? = 21 | 27 | *29 | 33
What do the angles of a triangle add up to, in degrees? = 90 | *180 | 270 | 360
What is 25% of 240? = 48 | *60 | 72 | 80
What is (−3) × (−4)? = −12 | −7 | 7 | *12
If 2x + 5 = 17, what is x? = 5 | *6 | 7 | 11
Every rectangle is a square. = false
Which decimal is the same as 3/4? = 0.34 | 0.7 | *0.75 | 1.33
What is 2 to the power of 5? = 10 | 25 | *32 | 64`],
    ["Science: Primary", `
Which of these is a living thing? = A stone | *A mushroom | A cloud | A bicycle
Which is the Earth's natural satellite? = The Sun | Mars | *The Moon | Venus
Ice melts when it gets warm. = true
Which part of the body do we smell with? = Eye | Ear | *Nose | Tongue
What do plants take from the soil with their roots? = Light | *Water | Sound | Oxygen
A magnet attracts a wooden spoon. = false
What is a young butterfly called? = *A caterpillar | A tadpole | A kitten | A chick
Which is a natural source of light? = A torch | A lamp | A candle | *The Sun`],
    ["Science: Secondary", `
Which is the chemical formula of water? = CO₂ | *H₂O | O₂ | NaCl
Which gas do plants give off during photosynthesis? = Nitrogen | Carbon dioxide | *Oxygen | Hydrogen
Which is the unit of force? = Joule | *Newton | Watt | Volt
How many chambers does the human heart have? = 2 | 3 | *4 | 5
Sound travels through empty space. = false
Which is a physical change? = Paper burning | Iron rusting | *Glass breaking | Milk turning sour
Which particles are in the nucleus of an atom? = *Protons and neutrons | Protons and electrons | Only electrons | Only neutrons
Mitochondria release energy for the cell. = true`],
    ["Geography", `
Which is the capital of France? = Lyon | *Paris | Nice | Marseille
Which continent is the largest? = Africa | Europe | *Asia | Antarctica
Which is the highest mountain above sea level? = K2 | Mont Blanc | Kilimanjaro | *Mount Everest
Which is the largest ocean? = *The Pacific | The Atlantic | The Indian Ocean | The Arctic
The equator divides the Earth into a northern and a southern half. = true
Which country has the city of Kyoto? = China | *Japan | South Korea | Thailand
The Sun rises in the west. = false
On which continent is Egypt? = Europe | *Africa | South America | Australia`],
    ["Road And Home Safety", `
At which light may people cross the road? = Red | Yellow | *Green | Any of them
A seat belt is only needed on long journeys. = false
What do you wear on your head when you ride a bicycle? = A hat | A scarf | *A helmet | A hood
What should you do before you cross a road? = Run | *Stop and look both ways | Close your eyes | Look at your phone
We do not give our address to strangers on the internet. = true
What do you do during an earthquake? = Take the lift | Go onto the balcony | *Drop, cover and hold on | Run down the stairs
Touching a socket with wet hands is dangerous. = true
Medicine may be taken without asking an adult. = false`],
    ["English: Grammar", `
Which word is a verb? = Table | *Run | Blue | Slowly
Which word is an adjective? = *Happy | Sing | Quickly | Garden
What is the plural of “child”? = Childs | Childes | *Children | Childrens
What is the past tense of “go”? = Goed | Gone | Going | *Went
“They” is a pronoun. = true
Which sentence is correct? = She have a dog. | *She has a dog. | She haves a dog. | She having a dog.
Which word means the opposite of “ancient”? = Old | *Modern | Large | Early
A question ends with a full stop. = false`],
  ],
};
const treasure = { tr: "Hazine Adası: Karışık", en: "Treasure Island: Mixed" };

// [{ name, questions }], in the language of the lesson.
export function readySets(lang) {
  const side = lang === "tr" ? "tr" : "en";
  return [...sets[side].map(([name, lines]) => ({ name, questions: readLines(lines, side).map(cleanQuestion) })), { name: treasure[side], questions: treasureQuestions(side) }];
}
