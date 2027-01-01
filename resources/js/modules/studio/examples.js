import { blankQuestion, cleanQuestion } from "./questions";

// The questions the tools open with, in the language of the page.
const make = (type, rest) => cleanQuestion({ ...blankQuestion(type), ...rest });

const tr = {
  quiz: [
    ["choice", { text: "Güneş sistemindeki en büyük gezegen hangisidir?", options: ["Mars", "Jüpiter", "Venüs", "Satürn"], answer: 1, note: "Jüpiter'in çapı Dünya'nınkinin yaklaşık 11 katıdır." }],
    ["truefalse", { text: "Yarasalar kuştur.", answer: false, note: "Yarasalar uçabilen memelilerdir." }],
    ["blank", { text: "Türkiye'nin başkenti [Ankara], en kalabalık şehri [İstanbul] olarak bilinir." }],
    ["multi", { text: "Hangileri çift sayıdır?", options: ["12", "7", "30", "45"], answers: [0, 2] }],
    ["match", { text: "Hayvanları yavrularıyla eşleştirin.", pairs: [{ a: "At", b: "Tay" }, { a: "İnek", b: "Buzağı" }, { a: "Koyun", b: "Kuzu" }] }],
    ["order", { text: "Küçükten büyüğe sıralayın.", items: ["1/4", "0,5", "3/4", "1"] }],
    ["number", { text: "7 × 8 kaçtır?", answer: 56 }],
    ["sort", { text: "Canlıları gruplarına ayırın.", groups: ["Bitki", "Hayvan"], items: [{ text: "Papatya", group: 0 }, { text: "Serçe", group: 1 }, { text: "Çam", group: 0 }, { text: "Yunus", group: 1 }] }],
    ["short", { text: "Suyun katı hâline ne denir?", answers: ["buz"] }],
  ],
  cards: [
    ["choice", { text: "Hangi sayı 3'e kalansız bölünür?", options: ["14", "21", "25", "32"], answer: 1 }],
    ["choice", { text: "Fotosentez bitkinin en çok hangi bölümünde olur?", options: ["Kök", "Gövde", "Yaprak", "Çiçek"], answer: 2 }],
    ["truefalse", { text: "Ay kendi ışığını üretir.", answer: false }],
  ],
};
const en = {
  quiz: [
    ["choice", { text: "Which is the largest planet in the solar system?", options: ["Mars", "Jupiter", "Venus", "Saturn"], answer: 1, note: "Jupiter is about 11 times as wide as the Earth." }],
    ["truefalse", { text: "Bats are birds.", answer: false, note: "Bats are mammals that can fly." }],
    ["blank", { text: "The capital of France is [Paris] and the capital of Italy is [Rome]." }],
    ["multi", { text: "Which are even numbers?", options: ["12", "7", "30", "45"], answers: [0, 2] }],
    ["match", { text: "Match the animals with their young.", pairs: [{ a: "Horse", b: "Foal" }, { a: "Cow", b: "Calf" }, { a: "Sheep", b: "Lamb" }] }],
    ["order", { text: "Put these in order, smallest first.", items: ["1/4", "0.5", "3/4", "1"] }],
    ["number", { text: "What is 7 × 8?", answer: 56 }],
    ["sort", { text: "Sort the living things.", groups: ["Plant", "Animal"], items: [{ text: "Daisy", group: 0 }, { text: "Sparrow", group: 1 }, { text: "Pine", group: 0 }, { text: "Dolphin", group: 1 }] }],
    ["short", { text: "What is solid water called?", answers: ["ice"] }],
  ],
  cards: [
    ["choice", { text: "Which number can be divided by 3 with nothing left over?", options: ["14", "21", "25", "32"], answer: 1 }],
    ["choice", { text: "Where in a plant does most photosynthesis happen?", options: ["Root", "Stem", "Leaf", "Flower"], answer: 2 }],
    ["truefalse", { text: "The Moon makes its own light.", answer: false }],
  ],
};
export const exampleQuestions = (set, lang) => (lang === "tr" ? tr : en)[set].map(([type, rest]) => make(type, rest));
export { make as makeQuestion };
