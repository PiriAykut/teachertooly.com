/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./studioarts.css";
import { PiArrowCounterClockwiseBold, PiArrowRightBold, PiCheckBold, PiShuffleBold } from "react-icons/pi";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import { crossedBy, divisorsOf, finish, gcd, growTree, isPrime, ladder, lcm, pairsOf, powersOf, primesOf, SIEVE, splitAt } from "./factors.logic";
import { oneOf, range, settings } from "./science.logic";
import { Facts, Lab, Spot, T } from "./scienceParts";

const words = {
  view: ["Çalışma", "Activity"], tree: ["Çarpan Ağacı", "Factor Tree"], pair: ["EBOB Ve EKOK", "GCF And LCM"], sieve: ["Asal Sayılar", "Prime Numbers"],
  n: ["Sayı", "Number"], a: ["Birinci Sayı", "First Number"], b: ["İkinci Sayı", "Second Number"], newNumber: ["Yeni Sayı", "New Number"], newPair: ["Yeni Sayılar", "New Numbers"], complete: ["Ağacı Tamamla", "Finish The Tree"], again: ["Baştan Başla", "Start Over"], next: ["Sonraki Adım", "Next Step"], all: ["Hepsini Göster", "Show All"],
  factored: ["Asal Çarpanlara Ayrılmış Hâli", "Prime Factorisation"], count: ["Pozitif Bölen Sayısı", "Number Of Factors"], list: ["Bölenleri", "Its Factors"],
  grow: ["Ağacı büyütün", "Grow the tree"], growText: ["Turuncu sayılar hâlâ çarpanlarına ayrılabilir. Birine dokunun; yeniden dokununca başka çarpanlara ayrılır.", "Orange numbers can still be split. Tap one; tap it again to split it another way."],
  done: ["Bütün yapraklar asal", "Every leaf is prime"], doneText: ["Ağacı hangi çarpanlarla kurarsanız kurun, uçlarda hep aynı asal sayılar kalır.", "Whichever factors you begin with, the same primes are left at the ends."],
  prime: ["{n} bir asal sayıdır", "{n} is a prime number"], primeText: ["Yalnızca 1'e ve kendisine bölünür; çarpanlarına ayrılmaz.", "Only 1 and the number itself divide it, so it cannot be split."],
  gcf: ["EBOB", "GCF"], lcm: ["EKOK", "LCM"], gcfSay: ["EBOB ({a}, {b}) = {v}", "GCF ({a}, {b}) = {v}"], lcmSay: ["EKOK ({a}, {b}) = {v}", "LCM ({a}, {b}) = {v}"], coprime: ["Ortak asal çarpan yok: {a} ile {b} aralarında asaldır.", "No prime in common: {a} and {b} are coprime."],
  pairText: ["Ortadaki ortak çarpanların çarpımı EBOB'u, bütün çarpanların çarpımı EKOK'u verir.", "The common primes in the middle multiply to the GCF; all the primes together to the LCM."],
  stepText: ["İki sayıyı aynı anda en küçük asal sayıdan başlayarak bölün.", "Divide both numbers together, starting with the smallest prime."], common: ["Ortak", "Common"], pairScene: ["{a} ile {b} sayılarının asal çarpanları", "Prime factors of {a} and {b}"], treeScene: ["{n} sayısının çarpan ağacı", "Factor tree of {n}"], splitIt: ["{n} sayısını ayır", "Split {n}"],
  sieve0: ["Eratosten Kalburu", "Sieve Of Eratosthenes"], sieve0Text: ["1 asal değildir. Şimdi 2'nin katlarını eleyelim; 2'nin kendisi kalır.", "1 is not prime. Now cross out the multiples of 2; 2 itself stays."], sieveN: ["{p}'in katları elendi", "Multiples of {p} crossed out"], sieveNText: ["Elenenler asal değildir, çünkü {p} onları böler. Geriye {left} sayı kaldı.", "The crossed-out numbers are not prime, because {p} divides them. {left} numbers are left."],
  sieveEnd: ["100'e kadar 25 asal sayı var", "There are 25 primes up to 100"], sieveEndText: ["100'e kadar 2, 3, 5 ve 7'nin katlarını elemek yeter; çünkü 11 × 11 = 121, 100'den büyüktür.", "Up to 100 the multiples of 2, 3, 5 and 7 are enough, because 11 × 11 = 121 is more than 100."],
  isOne: ["1 asal sayı değildir: yalnızca bir pozitif böleni vardır.", "1 is not prime: it has only one factor."], isPrime: ["{n} asaldır. Bölenleri: {list}", "{n} is prime. Factors: {list}"], notPrime: ["{n} asal değildir. Bölenleri: {list}", "{n} is not prime. Factors: {list}"], tap: ["Bir sayıya dokunun, bölenlerini görün.", "Tap a number to see its factors."],
  note: ["Sayılar 2 ile 500, EBOB ve EKOK için 2 ile 120 arasındadır. Çarpan ağacında 1 yazılmaz, çünkü 1 ile çarpmak sayıyı değiştirmez.", "Numbers go from 2 to 500, and from 2 to 120 for the GCF and LCM. The tree leaves out 1, because multiplying by 1 changes nothing."],
};
const fields = settings({ view: oneOf("tree", "pair", "sieve"), n: range(2, 500), a: range(2, 120), b: range(2, 120), stage: range(0, 4) });
const whole = (s) => [s.n, s.a, s.b, s.stage, s.step].every(Number.isInteger);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const rich = Array.from({ length: 399 }, (_, k) => k + 12).filter((n) => primesOf(n).length >= 3 && primesOf(n).length <= 7);
export const def = {
  id: "factors",
  words,
  initial: () => ({ view: "tree", n: 72, splits: { r: 8, r0: 2, r1: 3 }, a: 24, b: 36, step: 5, stage: 4, sel: null }),
  check: (s) => (fields.check(s) && whole(s) && growTree(s.n, s.splits) && s.step >= 0 && s.step <= 20 && (s.sel === null || (Number.isInteger(s.sel) && s.sel >= 1 && s.sel <= 100)) ? s : null),
  reduce(s, action, value) {
    switch (action) {
      case "split": { const splits = splitAt(s.n, s.splits, value); return splits === s.splits ? s : { ...s, splits }; }
      case "complete": { const splits = finish(s.n, s.splits); return splits === s.splits ? s : { ...s, splits }; }
      case "again": return s.view === "tree" ? { ...s, splits: {} } : s.view === "pair" ? { ...s, step: 0 } : { ...s, stage: 0, sel: null };
      case "next": return s.view === "sieve" ? fields.put(s, "stage", s.stage + 1) : s.step < ladder(s.a, s.b).length ? { ...s, step: s.step + 1 } : s;
      case "all": return s.view === "sieve" ? fields.put(s, "stage", 4) : { ...s, step: ladder(s.a, s.b).length };
      case "new": {
        if (s.view === "tree") return { ...s, n: pick(rich.filter((n) => n !== s.n)), splits: {} };
        const g = pick([2, 3, 4, 5, 6, 8, 9, 10, 12]);
        const x = pick([2, 3, 4, 5, 6, 7, 9]);
        const y = pick([2, 3, 4, 5, 7, 8, 9].filter((one) => one !== x));
        return { ...s, a: g * x, b: g * y, step: 0 };
      }
      case "sel": return Number.isInteger(value) && value >= 1 && value <= 100 ? { ...s, sel: s.sel === value ? null : value } : s;
      case "n": case "a": case "b": {
        const next = fields.put(s, action, typeof value === "number" ? Math.round(value) : value);
        return next === s ? s : action === "n" ? { ...next, splits: {} } : { ...next, step: ladder(next.a, next.b).length };
      }
      default: return action === "view" ? fields.put(s, action, value) : s;
    }
  },
  controls(s, w) {
    const over = s.view === "tree" ? growTree(s.n, s.splits).nodes.every((one) => one.split || one.prime) : s.view === "pair" ? s.step >= ladder(s.a, s.b).length : s.stage >= 4;
    return [
      s.view === "tree" ? { id: "complete", type: "button", label: w("complete"), icon: PiCheckBold, main: true, disabled: over } : { id: "next", type: "button", label: w("next"), icon: PiArrowRightBold, main: true, disabled: over },
      s.view !== "sieve" && { id: "new", type: "button", label: w(s.view === "tree" ? "newNumber" : "newPair"), icon: PiShuffleBold },
      { id: "again", type: "button", label: w("again"), icon: PiArrowCounterClockwiseBold },
      s.view !== "tree" && { id: "all", type: "button", label: w("all"), disabled: over },
      ...fields.controls(s, w, ["view", s.view === "tree" && "n", s.view === "pair" && "a", s.view === "pair" && "b"]),
    ];
  },
};
const up = (n) => String(n).replace(/\d/g, (digit) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[digit]);
const product = (list) => powersOf(list).map(([p, e]) => (e > 1 ? `${p}${up(e)}` : p)).join(" · ") || "1";
const paints = { 2: "#3b82f6", 3: "#16a34a", 5: "#d97706", 7: "#9333ea", other: "#db2777" };
const paint = (p) => paints[p] ?? paints.other;

function Tree({ s, w, act, watching }) {
  const tree = growTree(s.n, s.splits);
  const gap = Math.min(150, 690 / tree.leaves);
  const row = Math.min(88, 252 / Math.max(1, tree.depth));
  const r = Math.min(31, row * 0.45, gap * 0.45);
  const at = (node) => [360 + (node.x - tree.leaves / 2) * gap, 42 + node.depth * row + (tree.depth === 0 ? 120 : 0)];
  const byPath = Object.fromEntries(tree.nodes.map((node) => [node.path, node]));
  return (
    <Canvas width={720} height={336} label={w("treeScene", { n: s.n })}>
      {tree.nodes.filter((node) => node.split).flatMap((node) => node.children.map((path) => { const [x1, y1] = at(node); const [x2, y2] = at(byPath[path]); return <path key={path} className="lab-ar-in" d={`M${x1} ${y1}C${x1} ${(y1 + y2) / 2} ${x2} ${(y1 + y2) / 2} ${x2} ${y2}`} fill="none" stroke="#a3b18a" strokeWidth="5" strokeLinecap="round" />; }))}
      {tree.nodes.map((node) => {
        const open = !node.split && !node.prime;
        const fill = node.prime ? paint(node.value) : open ? "#ea7a17" : "#f1f5f9";
        const [x, y] = at(node);
        return (
          <g key={node.path} className="lab-ar-move" style={{ transform: `translate(${x}px, ${y}px)` }}>
            <Spot label={w("splitIt", { n: node.value })} onPress={watching || node.prime ? null : () => act("split", node.path)}>
              <circle r={r} fill={fill} stroke={node.split ? "#94a3b8" : "#fff"} strokeWidth="3" className="lab-ar-in" />
              {open && <circle r={r + 5} fill="none" stroke="#ea7a17" strokeWidth="3" className="lab-ar-pulse" />}
              <text textAnchor="middle" y={r * 0.3} style={{ fontSize: Math.min(r * 0.95, (r * 2.9) / String(node.value).length), fontWeight: 800, fill: node.split ? "#334155" : "#fff" }}>{node.value}</text>
            </Spot>
          </g>
        );
      })}
    </Canvas>
  );
}

function Pair({ s, w }) {
  const rows = ladder(s.a, s.b);
  const shown = rows.slice(0, s.step);
  const over = s.step >= rows.length;
  const row = Math.min(40, 320 / (rows.length + 1));
  const size = Math.min(25, row * 0.78);
  const last = shown.at(-1);
  const after = last ? [last.left ? last.a / last.p : last.a, last.right ? last.b / last.p : last.b] : [s.a, s.b];
  const top = 30 + (320 - row * (rows.length + 1)) / 2;
  const line = (n) => top + row * n + row * 0.62;
  const groups = [[300, shown.filter((one) => one.left && !one.common), "a"], [470, shown.filter((one) => one.common), null], [640, shown.filter((one) => one.right && !one.common), "b"]];
  const many = (list) => (list.length > 3 ? 2 : 1);
  return (
    <Canvas width={720} height={366} label={w("pairScene", { a: s.a, b: s.b })}>
      {/* Of two numbers under each other what has reached 1 is not written again. */}
      {[...shown, { a: after[0], b: after[1] }].map((one, n) => (
        <g key={n} className="lab-ar-in" style={{ fontSize: size }}>
          <text x="62" y={line(n)} textAnchor="middle" style={{ fontWeight: 700, fill: "#1d4ed8" }}>{n && one.a === 1 && shown[n - 1].a === 1 ? "" : one.a}</text>
          <text x="122" y={line(n)} textAnchor="middle" style={{ fontWeight: 700, fill: "#be185d" }}>{n && one.b === 1 && shown[n - 1].b === 1 ? "" : one.b}</text>
          {one.p && <>{one.common && <circle cx="188" cy={line(n) - size * 0.35} r={size * 0.72} fill="#dcfce7" stroke="#16a34a" strokeWidth="2.5" />}<text x="188" y={line(n)} textAnchor="middle" style={{ fontWeight: 800, fill: one.common ? "#15803d" : "#334155" }}>{one.p}</text></>}
        </g>
      ))}
      <line x1="156" x2="156" y1={top + 4} y2={top + row * (rows.length + 1)} stroke="#475569" strokeWidth="3" strokeLinecap="round" />
      <circle cx="385" cy="196" r="138" fill="#3b82f6" opacity=".16" /><circle cx="555" cy="196" r="138" fill="#ec4899" opacity=".16" />
      <circle cx="385" cy="196" r="138" fill="none" stroke="#3b82f6" strokeWidth="3.5" /><circle cx="555" cy="196" r="138" fill="none" stroke="#ec4899" strokeWidth="3.5" />
      <T x="290" y="46" size="l" color="#1d4ed8">{s.a}</T><T x="650" y="46" size="l" color="#be185d">{s.b}</T>
      {groups.map(([x, list]) => list.map((one, n) => {
        const columns = many(list);
        const lines = Math.ceil(list.length / columns);
        const px = x + (columns === 2 ? (n % 2 ? 23 : -23) : 0);
        const py = 196 + (Math.floor(n / columns) - (lines - 1) / 2) * 47;
        return <g key={`${x}-${n}`} className="lab-ar-in"><circle cx={px} cy={py} r="21" fill={paint(one.p)} stroke="#fff" strokeWidth="2.5" /><text x={px} y={py + 8} textAnchor="middle" style={{ fontSize: 23, fontWeight: 800, fill: "#fff" }}>{one.p}</text></g>;
      }))}
      {over && <T x="470" y="360" size="s" color="#15803d">{w("common")}</T>}
    </Canvas>
  );
}

function Sieve({ s, act, watching }) {
  return (
    <div className="lab-ar-sieve" dir="ltr">
      {Array.from({ length: 100 }, (_, k) => k + 1).map((n) => {
        const by = crossedBy(n);
        const stage = by ? SIEVE.indexOf(by) + 1 : 0;
        const gone = by && stage <= s.stage;
        const prime = isPrime(n) && (s.stage >= 4 || SIEVE.slice(0, s.stage + 1).includes(n));
        return (
          <button key={n} type="button" disabled={watching} aria-pressed={s.sel === n} data-state={n === 1 ? "one" : gone ? "gone" : prime ? "prime" : undefined}
            data-of={s.sel && s.sel !== n && s.sel % n === 0 ? "" : undefined} onClick={() => act("sel", n)}
            style={{ "--paint": paint(by ?? n), transitionDelay: gone && stage === s.stage ? `${(n / by) * 14}ms` : undefined }}>{n}</button>
        );
      })}
    </div>
  );
}

export default function Factors() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const parts = { s, w, act, watching: tool.watching };
  if (s.view === "pair") {
    const rows = ladder(s.a, s.b);
    const over = s.step >= rows.length;
    const [g, l] = [gcd(s.a, s.b), lcm(s.a, s.b)];
    return (
      <Lab tool={tool} drag={{ x: s.view === "tree" ? "n" : "a", y: s.view === "pair" ? "b" : undefined }} note={w("note")}>
        <p className="lab-sc-say" role="status">{over ? <><b>{`${w("gcfSay", { a: s.a, b: s.b, v: g })} · ${w("lcmSay", { a: s.a, b: s.b, v: l })}`}</b><span>{g === 1 ? w("coprime", { a: s.a, b: s.b }) : w("pairText")}</span></> : <span>{w("stepText")}</span>}</p>
        <Pair {...parts} />
        <Facts items={[{ label: s.a, value: product(primesOf(s.a)), color: "#3b82f6" }, { label: s.b, value: product(primesOf(s.b)), color: "#ec4899" }, { label: w("gcf"), value: over ? `${product(primesOf(g))}${g > 1 && !isPrime(g) ? ` = ${g}` : ""}` : "?", color: "#16a34a" }, { label: w("lcm"), value: over ? `${product(primesOf(l))}${isPrime(l) ? "" : ` = ${l}`}` : "?" }]} />
      </Lab>
    );
  }
  if (s.view === "sieve") {
    const p = SIEVE[s.stage - 1];
    const left = Array.from({ length: 99 }, (_, k) => k + 2).filter((n) => { const by = crossedBy(n); return !by || SIEVE.indexOf(by) + 1 > s.stage; }).length;
    const list = s.sel ? divisorsOf(s.sel).join(", ") : "";
    const title = s.stage === 0 ? "sieve0" : s.stage === 4 ? "sieveEnd" : "sieveN";
    return (
      <Lab tool={tool} drag={{ x: s.view === "tree" ? "n" : "a", y: s.view === "pair" ? "b" : undefined }} note={w("note")}>
        <p className="lab-sc-say" role="status"><b>{w(title, { p }).replace("2'in", "2'nin").replace("3'in", "3'ün")}</b><span>{w(`${title}Text`, { p, left })}</span></p>
        <Sieve {...parts} />
        <p className="lab-ar-line">{s.sel ? w(s.sel === 1 ? "isOne" : isPrime(s.sel) ? "isPrime" : "notPrime", { n: s.sel, list }) : w("tap")}</p>
      </Lab>
    );
  }
  const tree = growTree(s.n, s.splits);
  const over = tree.nodes.every((node) => node.split || node.prime);
  const leaves = tree.nodes.filter((node) => !node.split).map((node) => node.value);
  const divisors = divisorsOf(s.n);
  const say = pairsOf(s.n).length ? (over ? "done" : "grow") : "prime";
  return (
    <Lab tool={tool} drag={{ x: s.view === "tree" ? "n" : "a", y: s.view === "pair" ? "b" : undefined }} note={w("note")}>
      <p className="lab-sc-say" role="status"><b>{w(say, { n: s.n })}</b><span>{w(`${say}Text`)}</span></p>
      <Tree {...parts} />
      <p className="lab-ar-sum"><b>{s.n}</b><i>=</i>{over ? product(leaves) : leaves.join(" · ")}</p>
      {over && <Facts items={[{ label: w("count"), value: divisors.length }, { label: w("list"), value: <span className="lab-ar-small">{divisors.join(", ")}</span>, key: "list" }]} />}
    </Lab>
  );
}
