/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./math.css";
import { PiArrowsClockwiseBold, PiArrowsLeftRightBold } from "react-icons/pi";
import { Canvas, Stage } from "../kit/ui";
import useTool from "../kit/useTool";
import { one, put, roll } from "./mathCore";
import { useBox, useDeck } from "./mathParts";
import { convert, factorOf, GROUPS, readNumber, toCelsius, unitsOf, written } from "./unitsMath";

const NAMES = {
  km: ["km", "Kilometre", "Kilometre"], hm: ["hm", "Hektometre", "Hectometre"], dam: ["dam", "Dekametre", "Decametre"], m: ["m", "Metre", "Metre"], dm: ["dm", "Desimetre", "Decimetre"], cm: ["cm", "Santimetre", "Centimetre"], mm: ["mm", "Milimetre", "Millimetre"],
  mi: ["mi", "Mil", "Mile"], yd: ["yd", "Yarda", "Yard"], ft: ["ft", "Fit", "Foot"], in: ["in", "İnç", "Inch"],
  kg: ["kg", "Kilogram", "Kilogram"], hg: ["hg", "Hektogram", "Hectogram"], dag: ["dag", "Dekagram", "Decagram"], g: ["g", "Gram", "Gram"], dg: ["dg", "Desigram", "Decigram"], cg: ["cg", "Santigram", "Centigram"], mg: ["mg", "Miligram", "Milligram"], t: ["t", "Ton", "Tonne"], q: ["q", "Kental", "Quintal"], lb: ["lb", "Libre", "Pound"], oz: ["oz", "Ons", "Ounce"],
  kL: ["kL", "Kilolitre", "Kilolitre"], hL: ["hL", "Hektolitre", "Hectolitre"], daL: ["daL", "Dekalitre", "Decalitre"], L: ["L", "Litre", "Litre"], dL: ["dL", "Desilitre", "Decilitre"], cL: ["cL", "Santilitre", "Centilitre"], mL: ["mL", "Mililitre", "Millilitre"], m3: ["m³", "Metreküp", "Cubic Metre"], dm3: ["dm³", "Desimetreküp", "Cubic Decimetre"], cm3: ["cm³", "Santimetreküp", "Cubic Centimetre"], mm3: ["mm³", "Milimetreküp", "Cubic Millimetre"], gal: ["gal", "ABD Galonu", "US Gallon"],
  km2: ["km²", "Kilometrekare", "Square Kilometre"], ha: ["ha", "Hektar (hm²)", "Hectare (hm²)"], a: ["a", "Ar (dam²)", "Are (dam²)"], m2: ["m²", "Metrekare", "Square Metre"], dm2: ["dm²", "Desimetrekare", "Square Decimetre"], cm2: ["cm²", "Santimetrekare", "Square Centimetre"], mm2: ["mm²", "Milimetrekare", "Square Millimetre"], daa: ["daa", "Dekar (Dönüm)", "Decare"], ft2: ["ft²", "Fitkare", "Square Foot"], ac: ["ac", "Akre", "Acre"],
  wk: [["hafta", "week"], "Hafta", "Week"], day: [["gün", "day"], "Gün", "Day"], h: [["sa", "h"], "Saat", "Hour"], min: [["dk", "min"], "Dakika", "Minute"], s: [["sn", "s"], "Saniye", "Second"], ms: ["ms", "Milisaniye", "Millisecond"],
  C: ["°C", "Celsius", "Celsius"], F: ["°F", "Fahrenheit", "Fahrenheit"], K: ["K", "Kelvin", "Kelvin"],
};
const words = {
  ...Object.fromEntries(Object.entries(NAMES).flatMap(([id, [symbol, tr, en]]) => [[`s_${id}`, symbol], [`n_${id}`, [tr, en]]])),
  group: ["Ölçü", "Measure"], length: ["Uzunluk", "Length"], mass: ["Kütle", "Mass"], volume: ["Hacim", "Volume"], area: ["Alan", "Area"], time: ["Zaman", "Time"], temperature: ["Sıcaklık", "Temperature"],
  amount: ["Miktar", "Amount"], from: ["Bu Birimden", "From"], to: ["Bu Birime", "To"], swap: ["Yer Değiştir", "Swap"], new: ["Yeni Soru", "New Question"], hide: ["Sonucu Gizle", "Hide Result"], steps: ["Adımları Göster", "Show Steps"],
  stairs: ["Birim merdiveni: {a} biriminden {b} birimine", "Unit staircase from {a} to {b}"], scale: ["{v} gösteren termometre", "Thermometer showing {v}"],
  downSteps: ["{n} basamak inilir, her basamakta çarpılır: {list} = × {f}", "Go down {n} step(s), multiplying each time: {list} = × {f}"], upSteps: ["{n} basamak çıkılır, her basamakta bölünür: {list} = ÷ {f}", "Go up {n} step(s), dividing each time: {list} = ÷ {f}"],
  rate: ["1 {a} {eq} {f} {b} olduğundan:", "Since 1 {a} {eq} {f} {b}:"],
  CF: ["°F = °C × 9/5 + 32", "°F = °C × 9/5 + 32"], FC: ["°C = (°F − 32) × 5/9", "°C = (°F − 32) × 5/9"], CK: ["K = °C + 273,15", "K = °C + 273.15"], KC: ["°C = K − 273,15", "°C = K − 273.15"], FK: ["K = (°F − 32) × 5/9 + 273,15", "K = (°F − 32) × 5/9 + 273.15"], KF: ["°F = (K − 273,15) × 9/5 + 32", "°F = (K − 273.15) × 9/5 + 32"],
  rounded: ["≈ işareti sonucun yuvarlandığını gösterir.", "The ≈ sign means that the result is rounded."],
  bad: ["Bir sayı yazın, örneğin 2,5.", "Type a number, such as 2.5."], cold: ["Mutlak sıfırdan (−273,15 °C) daha soğuk olamaz.", "Nothing can be colder than absolute zero (−273.15 °C)."], below: ["Miktar sıfırdan küçük olamaz.", "An amount cannot be below zero."],
  hint: ["Dönüştürülecek birimi seçmek için bir basamağa dokunun.", "Tap a step to choose the unit to convert to."],
  ice: ["Su donar", "Water freezes"], boil: ["Su kaynar", "Water boils"], body: ["Vücut", "Body"],
};
const START = { length: ["2,5", "km", "m"], mass: ["3", "kg", "g"], volume: ["1,5", "L", "mL"], area: ["2", "m2", "cm2"], time: ["3", "h", "min"], temperature: ["25", "C", "F"] };
const initial = () => ({ group: "length", text: "2,5", from: "km", to: "m", hide: false, steps: true });
const has = (group, id) => unitsOf(group).some((u) => u.id === id);

export const def = {
  id: "units",
  words,
  initial,
  check: (s) => (Object.hasOwn(GROUPS, s.group) && typeof s.text === "string" && s.text.length <= 24 && has(s.group, s.from) && has(s.group, s.to) ? { ...s, hide: Boolean(s.hide), steps: Boolean(s.steps) } : null),
  reduce(s, action, value) {
    switch (action) {
      case "group": { if (!Object.hasOwn(GROUPS, value) || value === s.group) return s; const [text, from, to] = START[value]; return { ...s, group: value, text, from, to }; }
      case "text": return typeof value === "string" ? put(s, { text: value.slice(0, 24) }) : s;
      case "from": case "to": {
        if (!has(s.group, value) || s[action] === value) return s;
        // The same unit twice says nothing: then the two change places.
        const other = action === "from" ? "to" : "from";
        return { ...s, [action]: value, [other]: s[other] === value ? s[action] : s[other] };
      }
      case "swap": return { ...s, from: s.to, to: s.from };
      case "hide": case "steps": return put(s, { [action]: Boolean(value) });
      case "new": {
        const { chain } = GROUPS[s.group];
        if (!chain.length) { const [from, to] = one([["C", "F"], ["F", "C"], ["C", "K"]]); return { ...s, from, to, hide: true, text: String(from === "C" ? roll(-4, 20) * 5 : roll(-1, 11) * 18 + 32) }; }
        const at = roll(0, chain.length - 1);
        let other = at;
        while (other === at || Math.abs(other - at) > (s.group === "time" || s.group === "area" ? 1 : 3)) other = roll(0, chain.length - 1);
        // Going up, the number is chosen so that the answer is a short one.
        const up = other < at;
        const f = Number(factorOf(s.group, chain[Math.min(at, other)].id, chain[Math.max(at, other)].id)[0]);
        const n = up ? roll(2, 9) * f : s.group === "time" ? roll(2, 12) : roll(2, 95) / one([1, 1, 10]);
        return { ...s, from: chain[at].id, to: chain[other].id, text: String(n).replace(".", ","), hide: true };
      }
      default: return s;
    }
  },
  controls(s, w) {
    const options = unitsOf(s.group).map(({ id }) => ({ id, label: `${w(`s_${id}`)} · ${w(`n_${id}`)}` }));
    return [
      { id: "new", type: "button", label: w("new"), icon: PiArrowsClockwiseBold, main: true },
      { id: "swap", type: "button", label: w("swap"), icon: PiArrowsLeftRightBold },
      { id: "hide", type: "toggle", label: w("hide"), value: s.hide },
      { id: "steps", type: "toggle", label: w("steps"), value: s.steps },
      { id: "group", type: "choice", label: w("group"), value: s.group, options: Object.keys(GROUPS).map((id) => ({ id, label: w(id) })) },
      { id: "text", type: "text", label: w("amount"), value: s.text, max: 24 },
      { id: "from", type: "choice", label: w("from"), value: s.from, options },
      { id: "to", type: "choice", label: w("to"), value: s.to, options },
    ];
  },
};

// The units of a chain as steps going down; the way from one to the other is marked with its factors.
function Stairs({ s, w, chain, format, onPick }) {
  const [box, width] = useBox(528);
  const n = chain.length;
  const sw = (width - 16) / n;
  const rise = 21;
  const high = 66 + rise * (n - 1) + 46;
  const top = (i) => 62 + i * rise;
  const [from, to] = [s.from, s.to].map((id) => chain.findIndex((u) => u.id === id));
  const way = Math.sign(to - from);
  const between = from >= 0 && to >= 0 && way ? Array.from({ length: Math.abs(to - from) }, (_, k) => [from + k * way, from + (k + 1) * way]) : [];
  return (
    <div ref={box}>
      <Canvas width={width} height={high} label={w("stairs", { a: w(`n_${s.from}`), b: w(`n_${s.to}`) })} onPoint={onPick ? (kind, point) => { const i = Math.floor((point.x - 8) / sw); if (kind === "down" && i >= 0 && i < n) onPick(chain[i].id); return false; } : undefined}>
        {chain.map((u, i) => {
          const end = i === from || i === to;
          const inside = from >= 0 && to >= 0 && (i - from) * (i - to) < 0;
          return (
            <g key={u.id} style={onPick && { cursor: "pointer" }}>
              <rect x={8 + i * sw} y={top(i)} width={sw} height={high - top(i) - 8} fill={i === from ? "rgb(var(--brand-600))" : i === to ? "#15803d" : inside ? "rgb(var(--brand-100))" : "#eef2f7"} stroke="#fff" strokeWidth="2" />
              <text x={8 + (i + 0.5) * sw} y={top(i) + 27} fontSize={Math.min(21, sw * 0.38)} textAnchor="middle" style={{ fill: end ? "#fff" : "#334155", fontWeight: 700 }}>{w(`s_${u.id}`)}</text>
            </g>
          );
        })}
        {between.map(([a, b]) => {
          const [x1, x2] = [8 + (a + 0.5) * sw, 8 + (b + 0.5) * sw];
          const [y1, y2] = [top(a) - 5, top(b) - 5];
          const peak = Math.min(y1, y2) - 26;
          const f = factorOf(s.group, chain[Math.min(a, b)].id, chain[Math.max(a, b)].id)[0];
          return (
            <g key={a}>
              <path d={`M${x1},${y1}Q${x1 + (x2 - x1) * 0.35},${peak} ${x2},${y2}`} fill="none" stroke="#c2410c" strokeWidth="2.5" />
              <path d={`M${x2 - way * 9},${y2 - 7}L${x2},${y2}L${x2 + way * 1},${y2 - 11}`} fill="none" stroke="#c2410c" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              <text x={(x1 + x2) / 2 + 4} y={peak + 9} fontSize={sw < 50 ? 12 : 15} textAnchor="middle" style={{ fill: "#c2410c", fontWeight: 700 }}>{way > 0 ? "×" : "÷"}{sw < 50 ? "" : " "}{format(Number(f))}</text>
            </g>
          );
        })}
      </Canvas>
    </div>
  );
}

function Thermometer({ s, w, celsius, format }) {
  const [box, width] = useBox(528);
  const [low, high] = [-40, 120];
  const c = Number(celsius[0]) / Number(celsius[1]);
  const x = (v) => 48 + ((Math.min(high, Math.max(low, v)) - low) / (high - low)) * (width - 78);
  const marks = Array.from({ length: 9 }, (_, n) => low + n * 20).filter((_, n) => width > 420 || n % 2 === 0);
  const rows = [["C", (v) => v, 66], ["F", (v) => (v * 9) / 5 + 32, 104], ["K", (v) => v + 273.15, 142]];
  return (
    <div ref={box}>
      <Canvas width={width} height={196} label={w("scale", { v: `${format(c)} °C` })}>
        <rect x="26" y="26" width={width - 44} height="18" rx="9" fill="#eef2f7" stroke="#94a3b8" strokeWidth="1.5" />
        <rect x="26" y="29" width={Math.max(4, x(c) - 26)} height="12" rx="6" fill="#dc2626" /><circle cx="26" cy="35" r="15" fill="#dc2626" />
        {rows.map(([id, f, y]) => {
          const on = id === s.from || id === s.to;
          return (
            <g key={id}>
              {on && <rect x="4" y={y - 17} width={width - 8} height="30" rx="8" fill={id === s.from ? "rgb(var(--brand-50))" : "#dcfce7"} />}
              <text x="12" y={y + 5} fontSize="16" style={{ fontWeight: 700 }}>{w(`s_${id}`)}</text>
              {marks.map((m) => <text key={m} x={x(m)} y={y + 5} fontSize="14" textAnchor="middle" style={{ fontWeight: on ? 600 : 400 }}>{format(Math.round(f(m) * 100) / 100 === Math.round(f(m)) ? f(m) : Math.round(f(m)))}</text>)}
            </g>
          );
        })}
        {marks.map((m) => <line key={m} x1={x(m)} x2={x(m)} y1="44" y2="51" stroke="#64748b" strokeWidth="2" />)}
        <line x1={x(c)} x2={x(c)} y1="18" y2="160" stroke="#dc2626" strokeWidth="2" strokeDasharray="5 4" />
        {[[0, "ice"], [37, "body"], [100, "boil"]].map(([v, key]) => <g key={key}><path d={`M${x(v)},164l-5,9h10z`} fill="#0e7490" /><text x={x(v)} y="188" fontSize={width > 420 ? 13 : 11} textAnchor="middle" data-soft="">{w(key)}</text></g>)}
      </Canvas>
    </div>
  );
}

export default function Units() {
  const tool = useTool(def);
  const { state: s, act, w, locale, watching } = tool;
  const deck = useDeck(tool, ["new", "swap", "hide", "steps", "group"], ["text", "from", "to"]);
  const { chain } = GROUPS[s.group];
  const value = readNumber(s.text);
  const result = value && convert(s.group, s.from, s.to, value);
  const say = (v, most) => written(v, locale, most);
  const plain = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const format = (v) => plain.format(v).replace("-", "−");
  const out = result && say(result);
  const [a, b] = [w(`s_${s.from}`), w(`s_${s.to}`)];
  const [i, j] = [s.from, s.to].map((id) => chain.findIndex((u) => u.id === id));
  const inChain = i >= 0 && j >= 0;
  const factor = s.group === "temperature" ? null : factorOf(s.group, s.from, s.to);
  const back = factor && [factor[1], factor[0]];
  const path = inChain && Array.from({ length: Math.abs(j - i) }, (_, n) => factorOf(s.group, chain[Math.min(i, j) + n].id, chain[Math.min(i, j) + n + 1].id)[0]);
  const options = unitsOf(s.group);
  // "≈" when the factor itself has no end.
  const rate = factor && say(factor);
  const pick = (id) => (
    <select className="tool-input" value={s[id]} aria-label={w(id)} disabled={watching} onChange={(event) => act(id, event.target.value)}>
      {options.map((u) => <option key={u.id} value={u.id}>{w(`s_${u.id}`)} · {w(`n_${u.id}`)}</option>)}
    </select>
  );
  return (
    <Stage tool={tool} {...deck}>
      <div className="lab-convert" dir="ltr">
        <div><input className="tool-input lab-amount" inputMode="decimal" value={s.text} maxLength={24} aria-label={w("amount")} aria-invalid={!value} readOnly={watching} onChange={(event) => act("text", event.target.value)} />{pick("from")}</div>
        <b className="lab-eq">{out && !out.exact ? "≈" : "="}</b>
        <div><output className="lab-amount" data-long={(out?.text.length > 12) || undefined}>{!out ? "—" : s.hide ? "?" : out.text}</output>{pick("to")}</div>
      </div>
      {!result && <p className="kit-note kit-bad" role="status">{w(!value ? "bad" : s.group === "temperature" ? "cold" : "below")}</p>}
      {chain.length ? <Stairs s={s} w={w} chain={chain} format={format} onPick={watching ? null : (id) => act("to", id)} /> : result && <Thermometer s={s} w={w} celsius={toCelsius(s.from, value)} format={format} />}
      {s.steps && result && (
        <div className="lab-explain">
          {s.group === "temperature" ? <p dir="ltr">{s.from === s.to ? `${a} = ${b}` : w(s.from + s.to)}</p>
            : inChain ? i !== j && <p>{w(j > i ? "downSteps" : "upSteps", { n: path.length, list: path.map((f) => `${j > i ? "×" : "÷"} ${format(Number(f))}`).join(" "), f: say(j > i ? factor : back).text })}</p>
              : <p>{w("rate", { a, b, f: rate.text, eq: rate.exact ? "=" : "≈" })}</p>}
          {s.group === "temperature" && s.from !== s.to && !s.hide && <p dir="ltr"><b>{w(s.from + s.to).split(" = ")[1].replace(a, value[0] < 0n ? `(${say(value).text})` : say(value).text)} {out.exact ? "=" : "≈"} {out.text} {b}</b></p>}
          {s.group !== "temperature" && !s.hide && <p dir="ltr"><b>{say(value).text} {inChain && j < i ? `÷ ${say(back).text}` : `× ${rate.text}`} {out.exact ? "=" : "≈"} {out.text} {b}</b></p>}
        </div>
      )}
      <p className="tool-hint">{chain.length > 0 && w("hint")} {out && !out.exact && w("rounded")}</p>
    </Stage>
  );
}
