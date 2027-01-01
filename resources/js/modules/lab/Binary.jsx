/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./fields.css";
import { PiArrowRightBold, PiCheckCircleFill, PiEyeBold, PiMinusBold, PiPlusBold, PiTargetBold, PiXBold } from "react-icons/pi";
import useTool from "../kit/useTool";
import { bitsOf, charOf, fits, halves, hexOf, textOf, WEIGHTS, wordOf } from "./binary.logic";
import { flag, oneOf, range, settings, within } from "./science.logic";
import { Facts, Lab } from "./scienceParts";

const words = {
  topic: ["Ne Oluşturalım?", "What To Make"], number: ["Sayı", "Number"], letter: ["Harf", "Letter"], color: ["Renk", "Colour"],
  value: ["Değer", "Value"], plus: ["1 Ekle", "Add 1"], minus: ["1 Çıkar", "Take 1"], halving: ["İkiye Bölerek Çevir", "Convert By Halving"], bit: ["{n} Değerli Bit", "The {n} Bit"],
  word: ["Sözcük", "Word"], place: ["Değiştirilen Harf", "Letter To Change"], channel: ["Değiştirilen Işık", "Light To Change"], red: ["Kırmızı", "Red"], green: ["Yeşil", "Green"], blue: ["Mavi", "Blue"],
  quiz: ["Sayı Sor", "Ask A Number"], endQuiz: ["Soruyu Kapat", "Close The Question"], next: ["Sonraki Sayı", "Next Number"], answer: ["Yanıtı Göster", "Show The Answer"], make: ["Bu Sayıyı Oluşturun", "Make This Number"], right: ["Doğru!", "Right!"],
  decimal: ["Onluk", "Decimal"], binary: ["İkilik", "Binary"], hex: ["On Altılık", "Hexadecimal"], code: ["Kodu", "Its Code"], mixed: ["Renk Kodu", "Colour Code"], amount: ["Işığın Gücü", "Strength Of The Light"], step: ["Kalan", "Remainder"],
  numberText: ["Her bit sağındakinin iki katı değerdedir. Açık bitlerin değerlerini toplayın.", "Each bit is worth twice the one to its right. Add up the bits that are on."],
  letterText: ["Bilgisayar harfleri de sayı olarak saklar: her harfin bir kodu, her kodun sekiz biti vardır.", "A computer stores letters as numbers too: every letter has a code and every code has eight bits."],
  colorText: ["Ekrandaki her nokta üç ışıktan oluşur. Her birinin gücü bir bayttır: 0 kapalı, 255 en parlak.", "Every dot on a screen is made of three lights. The strength of each is one byte: 0 is off, 255 is brightest."],
  halvingText: ["Kalanları aşağıdan yukarıya okuyun:", "Read the remainders from the bottom up:"], noChar: ["Bu kodun görünen bir harfi yok", "No visible letter has this code"], hint: ["Bitlere dokunup açın ya da kapatın.", "Tap the bits to switch them on or off."], full: ["255, sekiz bitle yazılabilen en büyük sayıdır.", "255 is the biggest number eight bits can write."],
  note: ["8 bit = 1 bayt; 2⁸ = 256 farklı değer (0–255). Harf kodları ASCII ve Latin-1 tablosundandır. Ğ, İ, ı, Ş gibi harfler bu tabloda yoktur; bugün kullanılan UTF-8 onları iki baytla saklar, bu yüzden burada yazılamazlar.", "8 bits = 1 byte; 2⁸ = 256 different values (0–255). Letter codes are from ASCII and Latin-1. Letters such as Ğ or Ş are not in that table; UTF-8, used today, stores them in two bytes, so they cannot be typed here."],
};
const channels = ["red", "green", "blue"];
const fields = settings({ topic: oneOf("number", "letter", "color"), channel: oneOf(...channels), halving: flag, number: range(0, 255) });
const byte = (one) => Number.isInteger(one) && within(one, 0, 255);
const valueOf = (s) => (s.topic === "number" ? s.number : s.topic === "letter" ? s.word[s.place] : s.rgb[channels.indexOf(s.channel)]);
const put = (s, value) => {
  if (!byte(value) || value === valueOf(s)) return s;
  if (s.topic === "number") return { ...s, number: value };
  if (s.topic === "letter") return { ...s, word: s.word.map((one, n) => (n === s.place ? value : one)) };
  return { ...s, rgb: s.rgb.map((one, n) => (channels[n] === s.channel ? value : one)) };
};
const spelled = (s) => s.word.map((one) => { const letter = String.fromCharCode(one); return fits(letter) ? letter : "·"; }).join("");
const ask = (old) => { let next = old; while (next === old) next = 1 + Math.floor(Math.random() * 255); return next; };
export const def = {
  id: "binary",
  words,
  initial: (lang) => ({ topic: "number", number: 77, halving: false, word: [...(lang === "tr" ? "OKUL" : "CODE")].map((one) => one.charCodeAt(0)), place: 0, rgb: [255, 160, 0], channel: "red", quiz: null }),
  check: (s) => (fields.check(s) && byte(s.number) && Array.isArray(s.word) && s.word.length >= 1 && s.word.length <= 8 && s.word.every(byte) && Number.isInteger(s.place) && within(s.place, 0, s.word.length - 1) && Array.isArray(s.rgb) && s.rgb.length === 3 && s.rgb.every(byte) && (s.quiz === null || byte(s.quiz)) ? s : null),
  reduce(s, action, value) {
    switch (action) {
      case "value": return typeof value === "number" ? put(s, Math.round(value)) : s;
      case "flip": { const n = WEIGHTS.indexOf(value); return n < 0 ? s : put(s, valueOf(s) + (bitsOf(valueOf(s))[n] ? -value : value)); }
      case "b128": case "b64": case "b32": case "b16": case "b8": case "b4": case "b2": case "b1": { const weight = Number(action.slice(1)); const on = bitsOf(valueOf(s))[WEIGHTS.indexOf(weight)]; return typeof value !== "boolean" || value === on ? s : put(s, valueOf(s) + (on ? -weight : weight)); }
      case "plus": return put(s, (valueOf(s) + 1) % 256);
      case "minus": return put(s, (valueOf(s) + 255) % 256);
      case "word": { const word = wordOf(value ?? ""); return word && word !== spelled(s) ? { ...s, word: [...word].map((one) => one.charCodeAt(0)), place: Math.min(s.place, word.length - 1) } : s; }
      case "place": return Number.isInteger(value) && value >= 0 && value < s.word.length && value !== s.place ? { ...s, place: value } : s;
      case "quiz": case "next": return { ...s, topic: "number", halving: false, number: 0, quiz: ask(s.quiz) };
      case "endQuiz": return s.quiz === null ? s : { ...s, quiz: null };
      case "answer": return s.quiz === null ? s : { ...s, number: s.quiz };
      case "topic": { const next = fields.put(s, action, value); return next === s ? s : { ...next, quiz: null }; }
      case "number": return s;
      default: return fields.put(s, action, value);
    }
  },
  controls(s, w) {
    const value = valueOf(s);
    const solved = s.quiz !== null && s.number === s.quiz;
    return [
      ...fields.controls(s, w, ["topic"]),
      ...(s.topic === "number" ? (s.quiz === null ? [{ id: "quiz", type: "button", label: w("quiz"), icon: PiTargetBold }, ...fields.controls(s, w, ["halving"])] : [solved ? { id: "next", type: "button", label: w("next"), icon: PiArrowRightBold, main: true } : { id: "answer", type: "button", label: w("answer"), icon: PiEyeBold }, { id: "endQuiz", type: "button", label: w("endQuiz"), icon: PiXBold }]) : []),
      s.quiz === null && { id: "minus", type: "button", label: w("minus"), icon: PiMinusBold }, s.quiz === null && { id: "plus", type: "button", label: w("plus"), icon: PiPlusBold },
      s.topic === "letter" && { id: "word", type: "text", label: w("word"), value: spelled(s), max: 8 },
      s.topic === "letter" && s.word.length > 1 && { id: "place", type: "choice", label: w("place"), value: s.place, options: s.word.map((one, n) => ({ id: n, label: `${n + 1}: ${charOf(one) || one}` })) },
      ...(s.topic === "color" ? fields.controls(s, w, ["channel"]) : []),
      s.quiz === null && { id: "value", type: "step", label: w("value"), value, min: 0, max: 255, step: 1 },
      // For the phone; on the board the bits themselves are pressed.
      ...WEIGHTS.map((weight, n) => ({ id: `b${weight}`, type: "toggle", label: w("bit", { n: weight }), value: bitsOf(value)[n] })),
    ].filter(Boolean);
  },
};

const inks = { red: "#dc2626", green: "#16a34a", blue: "#2563eb" };
export default function Binary() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const value = valueOf(s);
  const bits = bitsOf(value);
  const solved = s.quiz !== null && s.number === s.quiz;
  const ink = s.topic === "color" ? inks[s.channel] : "#f59e0b";
  const sum = WEIGHTS.filter((_, n) => bits[n]);
  const rgb = `rgb(${s.rgb.join(" ")})`;
  return (
    <Lab tool={tool} drag={{ x: { id: "value", span: 255 }, parts: { bits: { x: { id: "value", span: 255 } } } }} without={["place", "channel", ...WEIGHTS.map((weight) => `b${weight}`)]} hint={w("hint")} note={w("note")}>
      <p className="lab-sc-say" role="status" data-tone={solved ? "good" : undefined}>{solved ? <b><PiCheckCircleFill aria-hidden="true" style={{ display: "inline", verticalAlign: "-3px" }} />{` ${w("right")}`}</b> : <span>{value === 255 && s.topic === "number" ? w("full") : w(`${s.topic}Text`)}</span>}</p>
      {s.topic === "letter" && <div className="lab-fi-word" dir="ltr">{s.word.map((one, n) => <button key={n} type="button" aria-pressed={n === s.place} disabled={tool.watching} onClick={() => act("place", n)}><b>{charOf(one) || "?"}</b><small>{one}</small><code>{textOf(one)}</code></button>)}</div>}
      {s.topic === "color" && (
        <div className="lab-fi-color" dir="ltr">
          <div className="lab-fi-dot" style={{ background: rgb }} role="img" aria-label={`#${s.rgb.map(hexOf).join("")}`} />
          <div>{channels.map((id, n) => <button key={id} type="button" aria-pressed={id === s.channel} disabled={tool.watching} style={{ "--ink": inks[id] }} onClick={() => act("channel", id)}><span>{w(id)}</span><i><u style={{ width: `${(s.rgb[n] / 255) * 100}%` }} /></i><b>{s.rgb[n]}</b><code>{textOf(s.rgb[n])}</code></button>)}</div>
        </div>
      )}
      {s.quiz !== null && <p className="lab-fi-ask" data-good={solved || undefined}><span>{w("make")}</span><b>{s.quiz}</b></p>}
      <div className="lab-fi-bits" data-pull="bits" dir="ltr" style={{ "--ink": ink }}>
        {WEIGHTS.map((weight, n) => (
          <button key={weight} type="button" role="switch" aria-checked={bits[n]} aria-label={w("bit", { n: weight })} disabled={tool.watching} onClick={() => act("flip", weight)}>
            <small>{weight}</small><i /><b>{bits[n] ? 1 : 0}</b><span>2<sup>{7 - n}</sup></span>
          </button>
        ))}
      </div>
      <p className="lab-fi-sum" dir="ltr">{sum.length ? sum.join(" + ") : "0"}<b>{` = ${value}`}</b>{s.topic === "letter" && <em>{charOf(value) || w("noChar")}</em>}</p>
      {s.halving && s.topic === "number" && s.quiz === null && value > 0 && (
        <div className="lab-fi-halves"><p>{w("halvingText")} <b dir="ltr">{value.toString(2)}</b></p><ol dir="ltr">{halves(value).map(([n, half, rest]) => <li key={n}>{`${n} ÷ 2 = ${half}`}<b title={w("step")}>{rest}</b></li>)}</ol></div>
      )}
      <Facts items={[{ label: w(s.topic === "color" ? "amount" : s.topic === "letter" ? "code" : "decimal"), value }, { label: w("binary"), value: textOf(value).replace(/(.{4})/, "$1 ") }, { label: w("hex"), value: hexOf(value) }, s.topic === "color" && { label: w("mixed"), value: `#${s.rgb.map(hexOf).join("")}`, color: rgb }]} />
    </Lab>
  );
}
