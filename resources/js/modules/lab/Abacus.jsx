/* eslint-disable react-refresh/only-export-components */
import "./math.css";
import { PiArrowLeftBold, PiArrowRightBold, PiArrowsClockwiseBold, PiBroomBold, PiCheckBold } from "react-icons/pi";
import { Canvas, Handle, Stage } from "../kit/ui";
import useTool from "../kit/useTool";
import { among, int, isInt, put, roll } from "./mathCore";
import { useBox, useDeck } from "./mathParts";
import { inWords } from "./numberWords";

const words = {
  mode: ["Çalışma", "Activity"], show: ["Sayı Kur", "Build A Number"], read: ["Sayıyı Oku", "Read The Number"], build: ["Sayıyı Göster", "Make The Number"], add: ["Topla", "Add"], subtract: ["Çıkar", "Subtract"],
  kind: ["Tür", "Kind"], school: ["Onluk Abaküs", "Ten-Bead Abacus"], soroban: ["Japon Abaküsü", "Soroban"],
  rods: ["Basamak Sayısı", "Places"], digits: ["Rakamları Göster", "Show Digits"], number: ["Sayıyı Yaz", "Show Number"], spoken: ["Okunuşu", "In Words"],
  clear: ["Sıfırla", "Set To Zero"], new: ["Yeni Soru", "New Question"], another: ["Yeni Sayı", "New Number"], check: ["Kontrol Et", "Check"],
  p0: ["Birler", "Ones"], p1: ["Onlar", "Tens"], p2: ["Yüzler", "Hundreds"], p3: ["Binler", "Thousands"], p4: ["On Binler", "Ten Thousands"], p5: ["Yüz Binler", "Hundred Thousands"], p6: ["Milyonlar", "Millions"],
  s0: ["B", "O"], s1: ["O", "T"], s2: ["Y", "H"], s3: ["Bin", "Th"], s4: ["On B", "TTh"], s5: ["Yüz B", "HTh"], s6: ["Mn", "M"],
  group: ["Grupla", "Group"], split: ["Boz", "Break"], rod: ["{p} basamağı: {n}", "{p}: {n}"], frame: ["Abaküs. Gösterilen sayı: {n}", "Abacus showing {n}"],
  askBuild: ["Bu sayıyı abaküste gösterin.", "Show this number on the abacus."], askRead: ["Abaküs hangi sayıyı gösteriyor?", "Which number does the abacus show?"], askAdd: ["Abaküste {a} var. {b} ekleyin; bir telde 10 boncuk olunca gruplayın.", "The abacus shows {a}. Add {b}; group when a rod has 10 beads."], askSubtract: ["Abaküste {a} var. {b} çıkarın; boncuk yetmezse soldaki telden bir onluk bozun.", "The abacus shows {a}. Take away {b}; break a ten from the left when beads run out."],
  askAdd5: ["Abaküste {a} var. {b} ekleyin.", "The abacus shows {a}. Add {b}."], askSubtract5: ["Abaküste {a} var. {b} çıkarın.", "The abacus shows {a}. Take away {b}."],
  yes: ["Doğru! Sonuç {n}.", "Right! It is {n}."], no: ["Henüz değil, boncuklara bir daha bakın.", "Not yet; look at the beads again."], ten: ["Önce 10 boncuklu teli gruplayın.", "First group the rod that has 10 beads."],
  hint: ["Kaydırmak için boncuğa dokunun. Alttaki renkli boncuklar sayılır.", "Tap a bead to slide it. The coloured beads at the bottom count."], hint5: ["Ortadaki çubuğa değen boncuklar sayılır: üstteki 5, alttakiler 1 değerindedir.", "Beads touching the bar count: the upper one is 5, the lower ones 1 each."],
};
const MODES = ["show", "read", "build", "add", "subtract"];
const valueOf = (beads) => beads.reduce((sum, n, p) => sum + n * 10 ** p, 0);
const beadsOf = (n, rods) => Array.from({ length: rods }, (_, p) => Math.floor(n / 10 ** p) % 10);
const initial = () => ({ kind: "school", mode: "show", rods: 4, beads: [4, 3, 2, 1], a: 0, b: 0, digits: true, number: true, spoken: true, checked: "" });
const goal = (s) => ({ build: s.a, add: s.a + s.b, subtract: s.a - s.b })[s.mode];

function ask(s) {
  const top = 10 ** s.rods - 1;
  const base = { ...s, checked: "", a: 0, b: 0 };
  if (s.mode === "show") return base;
  if (s.mode === "read") return { ...base, beads: beadsOf(roll(Math.ceil(top / 10), top), s.rods), number: false, digits: false, spoken: false };
  if (s.mode === "build") return { ...base, a: roll(Math.ceil(top / 10), top), beads: beadsOf(0, s.rods), number: false, spoken: false };
  const a = roll(Math.ceil(top / 5), Math.floor(top * 0.65));
  const b = roll(Math.ceil(top / 20), s.mode === "add" ? top - a : a);
  return { ...base, a, b, beads: beadsOf(a, s.rods), number: true, spoken: false };
}

export const def = {
  id: "abacus",
  words,
  initial,
  check: (s) => (["school", "soroban"].includes(s.kind) && MODES.includes(s.mode) && isInt(s.rods, 2, 7) && Array.isArray(s.beads) && s.beads.length === s.rods && s.beads.every((n) => isInt(n, 0, s.kind === "school" ? 10 : 9))
    && isInt(s.a, 0, 1e7) && isInt(s.b, 0, 1e7) && ["", "yes", "no", "ten"].includes(s.checked) ? { ...s, digits: Boolean(s.digits), number: Boolean(s.number), spoken: Boolean(s.spoken) } : null),
  reduce(s, action, value) {
    const beads = (next) => ({ ...s, beads: next, checked: "" });
    const swap = (p, by, up, upBy) => beads(s.beads.map((n, at) => (at === p ? n + by : at === up ? n + upBy : n)));
    switch (action) {
      case "mode": return MODES.includes(value) && value !== s.mode ? ask({ ...s, mode: value, ...(value === "show" ? { digits: true, number: true, spoken: true } : {}) }) : s;
      case "kind": {
        const kind = among(value, ["school", "soroban"], s.kind);
        return kind === s.kind ? s : { ...s, kind, beads: s.beads.map((n) => Math.min(n, 9)), checked: "" };
      }
      case "rods": {
        const rods = int(value, 2, 7, s.rods);
        return rods === s.rods ? s : ask({ ...s, rods, beads: Array.from({ length: rods }, (_, p) => s.beads[p] ?? 0) });
      }
      case "digits": case "number": case "spoken": return put(s, { [action]: Boolean(value) });
      case "set": return !value || !isInt(value.p, 0, s.rods - 1) || !isInt(value.n, 0, s.kind === "school" ? 10 : 9) || s.beads[value.p] === value.n ? s : beads(s.beads.map((n, p) => (p === value.p ? value.n : n)));
      case "group": return s.kind === "school" && isInt(value, 0, s.rods - 2) && s.beads[value] === 10 && s.beads[value + 1] < 10 ? swap(value, -10, value + 1, 1) : s;
      case "split": return s.kind === "school" && isInt(value, 1, s.rods - 1) && s.beads[value] && !s.beads[value - 1] ? swap(value, -1, value - 1, 10) : s;
      case "clear": return s.beads.some(Boolean) ? beads(s.beads.map(() => 0)) : s;
      case "new": return ask(s.mode === "show" ? { ...s, beads: beadsOf(roll(1, 10 ** s.rods - 1), s.rods) } : s);
      case "check": return goal(s) === undefined ? s : put(s, { checked: valueOf(s.beads) !== goal(s) ? "no" : s.beads.includes(10) ? "ten" : "yes" });
      default: break;
    }
    const step = /^rod([0-6])$/.exec(action);
    return step && Number(step[1]) < s.rods ? def.reduce(s, "set", { p: Number(step[1]), n: int(value, 0, 9, s.beads[step[1]]) }) : s;
  },
  controls: (s, w) => [
    goal(s) !== undefined && { id: "check", type: "button", label: w("check"), icon: PiCheckBold, main: true },
    { id: "new", type: "button", label: w(s.mode === "show" ? "another" : "new"), icon: PiArrowsClockwiseBold, main: goal(s) === undefined },
    { id: "clear", type: "button", label: w("clear"), icon: PiBroomBold, disabled: !s.beads.some(Boolean) },
    { id: "number", type: "toggle", label: w("number"), value: s.number },
    { id: "digits", type: "toggle", label: w("digits"), value: s.digits },
    { id: "spoken", type: "toggle", label: w("spoken"), value: s.spoken },
    { id: "mode", type: "choice", label: w("mode"), value: s.mode, options: MODES.map((id) => ({ id, label: w(id) })) },
    { id: "kind", type: "choice", label: w("kind"), value: s.kind, options: ["school", "soroban"].map((id) => ({ id, label: w(id) })) },
    { id: "rods", type: "step", label: w("rods"), value: s.rods, min: 2, max: 7 },
    ...s.beads.map((n, p) => ({ id: `rod${p}`, type: "step", label: w(`p${p}`), value: n, min: 0, max: 10 })).reverse(),
  ].filter(Boolean),
};

const COLORS = ["#e0701a", "#1f9254", "#2b6fd4", "#b0407a", "#7c4ddb", "#0e8a99", "#a16207"];

export default function Abacus() {
  const tool = useTool(def);
  const { state: s, act, w, lang, locale, watching } = tool;
  const [box, width] = useBox(588);
  const asks = goal(s) !== undefined;
  const deck = useDeck(tool, [asks ? "check" : "", "new", "clear", "number", "mode"], Array.from({ length: 7 }, (_, p) => `rod${p}`));
  const format = new Intl.NumberFormat(locale);
  const total = valueOf(s.beads);
  const school = s.kind === "school";
  const frame = 14;
  const gap = (width - frame * 2) / s.rods;
  const bw = Math.min(64, gap - 8);
  const bh = school ? 20 : 26;
  const head = 34;
  const inner = school ? 12 * bh + 14 : 8.6 * bh;
  const bottom = head + inner;
  const bar = head + bh * 2.5;
  const tall = bottom + frame + (s.digits ? 46 : 6);
  const x = (p) => frame + (s.rods - 1 - p + 0.5) * gap;
  // Every bead: where it is and the number the rod shows once it is tapped.
  const beadsAt = (n) => (school
    ? Array.from({ length: 10 }, (_, i) => ({ key: i, on: i < n, y: i < n ? bottom - (i + 0.5) * bh : head + (9 - i + 0.5) * bh, to: i < n ? i : i + 1 }))
    : [{ key: 5, on: n >= 5, y: n >= 5 ? bar - 4 - bh / 2 : head + bh / 2 + 2, to: n >= 5 ? n - 5 : n + 5 },
      ...Array.from({ length: 4 }, (_, i) => ({ key: i, on: i < n % 5, y: i < n % 5 ? bar + 6 + (i + 0.5) * bh : bottom - (3 - i + 0.5) * bh - 2, to: (n >= 5 ? 5 : 0) + (i < n % 5 ? i : i + 1) }))]);
  const onPoint = (kind, point) => {
    if (kind !== "down") return undefined;
    const p = s.rods - 1 - Math.floor((point.x - frame) / gap);
    if (p < 0 || p >= s.rods) return false;
    const bead = beadsAt(s.beads[p]).find(({ y }) => Math.abs(y - point.y) <= bh / 2);
    if (bead) act("set", { p, n: bead.to });
    return false;
  };
  const parts = s.beads.map((n, p) => n * 10 ** p).reverse().filter(Boolean);
  const bubble = (p) => (gap < 74 ? w(`s${p}`) : w(`p${p}`));
  const question = { read: "askRead", build: "askBuild", add: school ? "askAdd" : "askAdd5", subtract: school ? "askSubtract" : "askSubtract5" }[s.mode];
  return (
    <Stage tool={tool} {...deck}>
      <div className="lab-sum" dir="ltr">
        {s.mode === "build" && <b className="lab-number">{format.format(s.a)}</b>}
        {(s.mode === "add" || s.mode === "subtract") && <><span>{format.format(s.a)}</span><span>{s.mode === "add" ? "+" : "−"}</span><span>{format.format(s.b)}</span><span>=</span><b className="lab-number">{s.checked === "yes" ? format.format(goal(s)) : "?"}</b></>}
        {(s.mode === "show" || s.mode === "read") && <b className="lab-number">{s.number ? format.format(total) : "?"}</b>}
      </div>
      {question && <p className="kit-note">{w(question, { a: format.format(s.a), b: format.format(s.b) })}</p>}
      <div ref={box}>
        <Canvas width={width} height={tall} label={w("frame", { n: s.number ? format.format(total) : "?" })} onPoint={watching ? undefined : onPoint}>
          <rect x="0" y="0" width={width} height={bottom + frame} rx="16" fill="#8b5e3c" />
          <rect x={frame} y={head - 2} width={width - 2 * frame} height={inner + 4} rx="4" fill="#fffaf3" />
          {!school && <rect x={frame} y={bar} width={width - 2 * frame} height="6" fill="#8b5e3c" />}
          {s.beads.map((n, p) => (
            <g key={p}>
              <text x={x(p)} y="23" fontSize={gap < 74 ? 15 : Math.min(16, gap / 6.4)} textAnchor="middle" style={{ fill: "#fff" }}>{bubble(p)}</text>
              <line x1={x(p)} x2={x(p)} y1={head - 2} y2={bottom + 2} stroke="#a8a29e" strokeWidth="5" />
              {beadsAt(n).map((bead) => (
                <g key={bead.key} className="lab-bead" style={{ transform: `translate(${x(p)}px, ${bead.y}px)`, cursor: watching ? undefined : "pointer" }}>
                  <rect x={-bw / 2} y={-bh / 2 + 1} width={bw} height={bh - 2} rx={bh / 2} fill={bead.on ? COLORS[p] : "#d6d3d1"} stroke={bead.on ? "#00000055" : "#a8a29e"} strokeWidth="1.2" />
                  <rect x={-bw / 2 + 9} y={-bh / 2 + 4} width={bw - 18} height="3.5" rx="2" fill="#fff" opacity="0.45" />
                </g>
              ))}
              {s.digits && <text x={x(p)} y={tall - 12} fontSize="30" textAnchor="middle" style={{ fill: COLORS[p], fontWeight: 800 }}>{format.format(n)}</text>}
              {!watching && <Handle x={x(p)} y={bottom + frame / 2} label={w("rod", { p: w(`p${p}`), n })} onKey={(_, dy) => act("set", { p, n: n - dy })}><rect x={-bw / 2} y="-4" width={bw} height="8" rx="4" fill="#6f4a2f" /></Handle>}
            </g>
          ))}
        </Canvas>
        {school && !watching && s.beads.some((n, p) => (n === 10 && p < s.rods - 1) || (asks && n && p && !s.beads[p - 1])) && (
          <div className="lab-columns" dir="ltr" style={{ gridTemplateColumns: `repeat(${s.rods}, minmax(0, 1fr))`, paddingInline: 8, borderRadius: "1rem", marginTop: 6 }}>
            {s.beads.map((n, p) => (
              <div key={p}>
                {n === 10 && p < s.rods - 1 && <button type="button" data-hot data-wide disabled={s.beads[p + 1] >= 10} onClick={() => act("group", p)}><PiArrowLeftBold aria-hidden="true" />{w("group")}</button>}
                {n > 0 && p > 0 && !s.beads[p - 1] && <button type="button" data-wide onClick={() => act("split", p)}>{w("split")}<PiArrowRightBold aria-hidden="true" /></button>}
              </div>
            )).reverse()}
          </div>
        )}
      </div>
      {s.number && parts.length > 1 && <p className="kit-note" dir="ltr">{parts.map((n) => format.format(n)).join(" + ")} = {format.format(total)}</p>}
      {s.spoken && <p className="lab-spoken">{inWords(total, lang)}</p>}
      {s.checked && <p className={`kit-note ${s.checked === "yes" ? "kit-good" : "kit-bad"}`} role="status">{w(s.checked, { n: format.format(goal(s) ?? 0) })}</p>}
      <p className="tool-hint">{w(school ? "hint" : "hint5")}</p>
    </Stage>
  );
}
