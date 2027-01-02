/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { PiArrowsClockwiseBold } from "react-icons/pi";
import { NameLines, Paper, Stage, TextField } from "../kit/ui";
import useTool from "../kit/useTool";
import { makeSums, mixedOf, SIGNS, TOPICS, written } from "./sums";
import { common, Pages, Side } from "./parts";
import { goodSeed, MAX_SEED, newSeed } from "./seeded";
import { pick } from "../../words";

const words = {
  ...common,
  grade: ["Sınıf Düzeyi", "Grade"], free: ["Serbest", "Custom"], gradeOf: ["{n}. Sınıf", "Grade {n}"], topic: ["Konu", "Topic"], count: ["Soru Sayısı", "Questions"], layout: ["Yazılış", "Layout"], row: ["Yan Yana", "In A Row"], stack: ["Alt Alta", "Stacked"],
  add: ["Toplama", "Addition"], sub: ["Çıkarma", "Subtraction"], addsub: ["Toplama Ve Çıkarma", "Addition And Subtraction"], mul: ["Çarpma", "Multiplication"], div: ["Bölme", "Division"], mix: ["Dört İşlem", "All Four"], order: ["İşlem Önceliği", "Order Of Operations"],
  decimal: ["Ondalık Sayılar", "Decimals"], fraction: ["Kesirler", "Fractions"], level: ["Düzey", "Level"],
  carry: ["Elde / Onluk Bozma", "Carrying / Borrowing"], any: ["Karışık", "Mixed"], no: ["Yok", "Without"], yes: ["Var", "With"], rest: ["Kalan", "Remainder"], negative: ["Negatif Sayılar", "Negative Numbers"], places: ["Ondalık Basamak", "Decimal Places"],
  missing: ["Verilmeyeni Bul", "Find The Missing Number"], space: ["Çözüm Boşluğu", "Working Space"], restShort: [" kalan {n}", " r {n}"], sheetTitle: ["Matematik Alıştırması", "Maths Practice"], score: ["Doğru Sayısı", "Score"], copies: ["Farklı Kitapçık", "Different Forms"], form: ["Kitapçık", "Form"],
};
const text = (key, lang) => pick(words[key], lang);
// What each grade usually practises; the teacher goes on from there.
const grades = {
  1: { topic: "add", level: 2, carry: "no" }, 2: { topic: "addsub", level: 3, carry: "any" }, 3: { topic: "mul", level: 2 }, 4: { topic: "mix", level: 4, rest: "any" },
  5: { topic: "decimal", level: 2, places: 1 }, 6: { topic: "fraction", level: 3 }, 7: { topic: "mix", level: 3, negative: true, rest: "no" }, 8: { topic: "order", level: 5 },
};
const plain = { carry: "any", rest: "no", negative: false, missing: false, places: 1, layout: "row" };
const carriesIn = (s) => ["add", "sub", "addsub", "mix"].includes(s.topic) && s.level > 1;
const restIn = (s) => ["div", "mix"].includes(s.topic);
const stackIn = (s) => ["add", "sub", "addsub", "mul", "decimal"].includes(s.topic) && !s.negative && !s.missing;
const missingIn = (s) => !["order", "fraction"].includes(s.topic);
// The same kind of sums in other numbers, so that neighbours cannot copy: form A is the set itself.
const FORMS = 6;
export const seedOf = (s, n) => ((s.seed + n * 7919 - 1) % MAX_SEED) + 1;
const columnsFor = (s, stacked) => (stacked ? 5 : s.topic === "order" || s.topic === "mix" ? 3 : 4);

export const def = {
  id: "mathsheet",
  words,
  initial: (lang) => ({ title: text("sheetTitle", lang), grade: 2, topic: "addsub", level: 3, ...plain, count: 24, columns: 3, space: 1, copies: 1, key: true, seed: newSeed() }),
  check(s) {
    const whole = (n, low, high) => Number.isInteger(n) && n >= low && n <= high;
    if (!TOPICS.includes(s.topic) || !whole(s.level, 1, 5) || !whole(s.grade, 0, 8) || !["any", "no", "yes"].includes(s.carry) || !["any", "no", "yes"].includes(s.rest) || !["row", "stack"].includes(s.layout)
      || !whole(s.places, 1, 2) || !whole(s.count, 4, 100) || !whole(s.columns, 1, 5) || !whole(s.space, 0, 3) || !goodSeed(s.seed) || typeof s.title !== "string") return null;
    const copies = whole(s.copies, 1, FORMS) ? s.copies : 1;
    const { topic, level, grade, carry, rest, layout, places, count, columns, space, seed } = s;
    return { title: s.title.slice(0, 120), grade, topic, level, carry, rest, negative: s.negative === true, missing: s.missing === true, places, layout, count, columns, space, copies, key: s.key === true, seed };
  },
  reduce(s, action, value) {
    const put = (good) => (good && value !== s[action] ? { ...s, [action]: value } : s);
    const own = (good) => (good && value !== s[action] ? { ...s, [action]: value, grade: 0 } : s);
    const whole = (low, high) => Number.isInteger(value) && value >= low && value <= high;
    switch (action) {
      case "title": return put(typeof value === "string" && value.length <= 120);
      case "grade": return !grades[value] ? put(value === 0) : { ...s, ...plain, ...grades[value], grade: value, columns: Math.min(s.columns, 3), seed: newSeed() };
      case "topic": return own(TOPICS.includes(value));
      case "level": return own(whole(1, 5));
      case "carry": case "rest": return own(["any", "no", "yes"].includes(value));
      case "negative": case "missing": return own(typeof value === "boolean");
      case "places": return own(whole(1, 2));
      case "layout": return ["row", "stack"].includes(value) && value !== s.layout ? { ...s, layout: value, columns: value === "stack" ? 4 : 3 } : s;
      case "count": return put(whole(4, 100));
      case "columns": return put(whole(1, 5));
      case "space": return put(whole(0, 3));
      case "copies": return put(whole(1, FORMS));
      case "key": return put(typeof value === "boolean");
      case "renew": return { ...s, seed: newSeed() };
      default: return s;
    }
  },
  controls: (s, w) => {
    const pick = (id, options) => ({ id, type: "choice", label: w(id), value: s[id], options });
    const three = (id) => pick(id, ["any", "no", "yes"].map((one) => ({ id: one, label: w(one) })));
    return [
      { id: "renew", type: "button", label: w("renew"), icon: PiArrowsClockwiseBold, main: true },
      pick("grade", [{ id: 0, label: w("free") }, ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ id: n, label: w("gradeOf", { n }) }))]),
      pick("topic", TOPICS.map((id) => ({ id, label: w(id) }))),
      { id: "level", type: "step", label: w("level"), value: s.level, min: 1, max: 5 },
      { id: "count", type: "step", label: w("count"), value: s.count, min: 4, max: 100 },
      carriesIn(s) && three("carry"), restIn(s) && three("rest"), s.topic === "decimal" && { id: "places", type: "step", label: w("places"), value: s.places, min: 1, max: 2 },
      stackIn(s) && pick("layout", ["row", "stack"].map((id) => ({ id, label: w(id) }))),
      { id: "columns", type: "step", label: w("columns"), value: s.columns, min: 1, max: 5 }, { id: "space", type: "step", label: w("space"), value: s.space, min: 0, max: 3 },
      s.topic !== "order" && { id: "negative", type: "toggle", label: w("negative"), value: s.negative }, missingIn(s) && { id: "missing", type: "toggle", label: w("missing"), value: s.missing },
      { id: "copies", type: "step", label: w("copies"), value: s.copies, min: 1, max: FORMS },
      { id: "key", type: "toggle", label: w("key"), value: s.key },
    ];
  },
  secret: true,
  view: (s) => ({ ...s, key: false }),
};

const Blank = ({ wide }) => <i className="su-blank" data-wide={wide || undefined} />;
const Fraction = ({ of: [n, d] }) => <span className="su-fraction">{n < 0 && "−"}<span><b>{Math.abs(n)}</b><b>{d}</b></span></span>;

// One sum as it is asked.
function Sum({ sum, stacked, comma }) {
  const n = (value, whole = false) => written(value, whole ? 0 : sum.places, comma);
  const around = (value, whole) => (value < 0 ? `(${n(value, whole)})` : n(value, whole));
  if (sum.text) return <span className="su-sum">{sum.text} = <Blank /></span>;
  if (sum.fraction) return <span className="su-sum"><Fraction of={sum.fa} /> {SIGNS[sum.op]} <Fraction of={sum.fb} /> = <Blank wide /></span>;
  if (stacked) return <span className="su-stack"><span>{n(sum.a)}</span><span><em>{SIGNS[sum.op]}</em>{n(sum.b, sum.whole)}</span><i /></span>;
  return (
    <span className="su-sum">{sum.hide === "a" ? <Blank /> : n(sum.a)} {SIGNS[sum.op]} {sum.hide === "b" ? <Blank /> : around(sum.b, sum.whole)} = {sum.hide ? n(sum.answer) : <Blank wide={Boolean(sum.rest)} />}</span>
  );
}
function Answer({ sum, comma, w }) {
  if (sum.text) return written(sum.answer);
  if (sum.fraction) {
    const mixed = mixedOf(sum.fraction);
    if (sum.fraction[1] === 1) return written(sum.fraction[0]);
    return <><Fraction of={sum.fraction} />{mixed && <> = {written(mixed[0])}<Fraction of={[mixed[1], mixed[2]]} /></>}</>;
  }
  if (sum.hide) return written(sum[sum.hide], sum.hide === "b" && sum.whole ? 0 : sum.places, comma);
  return <>{written(sum.answer, sum.places, comma)}{sum.rest ? w("restShort", { n: sum.rest }) : ""}</>;
}
const inRows = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, n) => list.slice(n * size, n * size + size));

export default function Mathsheet() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const comma = (0.5).toLocaleString(tool.locale).includes(",") ? "," : ".";
  const stacked = s.layout === "stack" && stackIn(s);
  const columns = Math.min(s.columns, columnsFor(s, stacked));
  const forms = Array.from({ length: s.copies }, (_, n) => {
    const seed = seedOf(s, n);
    const form = s.copies > 1 ? ` · ${w("form")} ${"ABCDEF"[n]}` : "";
    return { n, form, sums: makeSums({ ...s, missing: s.missing && missingIn(s) }, seed, s.count), label: `${s.title}${form} · ${w("seed")} ${seed}` };
  });
  const grid = (sums, key, size, draw) => inRows(sums, size).map((row, n) => ({
    key: `${key}${n}`, node: <div className={`su-sums su-sums-${key}`} style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`, "--space": `${s.space * 26}px` }}>{row.map((sum, at) => <div key={at}><small>{n * size + at + 1})</small>{draw(sum)}</div>)}</div>,
  }));
  return (
    <Stage tool={tool} keep sheets className="su-split" controls={false} title={s.title} aside={<Side tool={tool} after={<TextField label={w("title")} max={120} value={s.title} onChange={(value) => act("title", value)} />} />}>
      <Pages>
        {forms.map(({ n, form, sums, label }) => <Paper key={n} gap={stacked ? 26 : 20} foot={label} head={<><NameLines /><div className="su-head-row"><h1>{s.title}{form}</h1><p>{w("score")}: ____ / {s.count}</p></div></>} blocks={grid(sums, stacked ? "stack" : "row", columns, (sum) => <Sum sum={sum} stacked={stacked} comma={comma} />)} />)}
        {s.key && !tool.watching && forms.map(({ n, form, sums, label }) => <Paper key={`key${n}`} gap={8} foot={label} head={<><h1>{w("key")}</h1><p className="su-paper-sub">{s.title}{form}</p></>} blocks={grid(sums, "key", s.topic === "fraction" ? 4 : 5, (sum) => <span><Answer sum={sum} comma={comma} w={w} /></span>)} />)}
      </Pages>
    </Stage>
  );
}
