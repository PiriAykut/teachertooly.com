/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./earth.css";
import { useEffect, useMemo } from "react";
import { PiArrowFatLineRightBold, PiArrowCounterClockwiseBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import { on } from "./earth.logic";
import { advance, facts, GROUPS, presets, startOf, STEP } from "./populationpyramid.logic";
import { elapsed, flag, goodClock, oneOf, range, settings, started, stopped, within } from "./science.logic";
import { Facts, Lab, runButton, runWords, T, useNumber, useRedraw } from "./scienceParts";

const words = {
  ...runWords, start: ["Yılları İlerlet", "Run The Years"],
  country: ["Başlangıç", "Start From"], turkiye: ["Türkiye", "Türkiye"], young: ["Genç Nüfus (Nijer)", "Young (Niger)"], old: ["Yaşlı Nüfus (Japonya)", "Old (Japan)"], steady: ["Dengeli (Örnek)", "Steady (Example)"],
  births: ["Kadın Başına Çocuk", "Children Per Woman"], life: ["Ortalama Ömür (Yıl)", "Life Expectancy (Years)"], step: ["5 Yıl İlerle", "5 Years On"], again: ["Başa Dön", "Back To The Start"], ghost: ["Başlangıcı Çizgiyle Göster", "Outline The Start"],
  men: ["Erkek", "Men"], women: ["Kadın", "Women"], age: ["Yaş", "Age"], year: ["Yıl", "Year"],
  growT: ["Genişleyen Piramit", "Growing Pyramid"], growText: ["Taban geniş: doğum çok, nüfus genç ve hızla artıyor.", "A wide base: many births, a young population that grows fast."],
  stayT: ["Duraklayan Piramit", "Steady Pyramid"], stayText: ["Genç kuşaklar birbirine yakın sayıda: nüfus dengeye yaklaşıyor.", "The younger generations are about equal in number: the population nears balance."],
  shrinkT: ["Tabanı Daralan Piramit", "Shrinking Base"], shrinkText: ["Her kuşak bir öncekinden az: nüfus yaşlanıyor, zamanla azalır.", "Each generation is smaller than the one before: the population ages and in time shrinks."],
  people: ["Nüfus", "Population"], million: ["{n} milyon", "{n} million"], median: ["Ortanca Yaş", "Median Age"], bornRate: ["Doğum Hızı", "Birth Rate"], diedRate: ["Ölüm Hızı", "Death Rate"], burden: ["Bağımlılık Oranı", "Dependency Ratio"],
  kids: ["0–14 Yaş", "Ages 0–14"], work: ["15–64 Yaş", "Ages 15–64"], aged: ["65+ Yaş", "Ages 65+"], scene: ["Nüfus piramidi, {y}", "Population pyramid, {y}"],
  note: ["Başlangıç değerleri, ülkelerin 2024 dolaylarındaki yaş yapısını gösteren yaklaşık değerlerdir; resmî istatistik olarak kullanmayın. Kesin sayılar için TÜİK ve BM verilerine bakın. “Dengeli” uydurma bir örnektir. Bu bir nüfus tahmini değildir: göç hesaba katılmaz, doğurganlık ve ömür seçtiğiniz değerde sabit kalır. Bağımlılık oranı, çalışma çağındaki her 100 kişiye düşen çocuk ve yaşlı sayısıdır. Ölümlülük, ortalama ömre uyan basit bir formülle bulunur. Nüfusun uzun sürede sabit kalması için kadın başına yaklaşık 2,1 çocuk gerekir.", "The starting values roughly show the age structure of the countries around 2024; do not use them as official statistics. For exact figures see TurkStat and the UN. “Steady” is a made-up example. This is not a forecast: migration is left out, and births and life expectancy stay at the values you choose. The dependency ratio is the number of children and old people for every 100 people of working age. Mortality comes from a simple formula that fits the life expectancy. For a population to stay the same in the long run about 2.1 children per woman are needed."],
};
const PACE = 1.1; // seconds for five years
const LONGEST = 30; // steps
const fields = settings({ births: range(0.8, 7, 0.1), life: range(45, 88), ghost: flag, country: oneOf(...presets) });
const stepsOf = (s, now) => Math.min(LONGEST - s.steps, Math.floor(elapsed(s.clock, now) / PACE));
// The state with the time that has run counted in.
function settle(s, now) {
  const steps = stepsOf(s, now);
  if (steps <= 0) return s;
  const rest = Math.max(0, elapsed(s.clock, now) - steps * PACE) % PACE;
  const go = on(s) && s.steps + steps < LONGEST;
  return { ...s, ...advance(s, s, steps), steps: s.steps + steps, clock: go ? started(stopped(rest), now) : stopped() };
}
const fresh = (country, ghost = true) => { const { births, life, m, f } = startOf(country); return { country, births, life, m, f, steps: 0, ghost, clock: stopped() }; };
const good = (list) => Array.isArray(list) && list.length === GROUPS && list.every((v) => within(v, 0, 1e6));
export const def = {
  id: "populationpyramid",
  words,
  initial: () => ({ ...fresh("turkiye"), clock: started(stopped(-1.2), serverNow()) }),
  check: (s) => (fields.check(s) && good(s.m) && good(s.f) && Number.isInteger(s.steps) && within(s.steps, 0, LONGEST) && goodClock(s.clock) ? s : null),
  reduce(old, action, value) {
    const now = serverNow();
    const s = settle(old, now);
    switch (action) {
      case "start": { if (on(s)) return s; const from = s.steps >= LONGEST ? { ...fresh(s.country, s.ghost), births: s.births, life: s.life } : s; return { ...from, clock: started(stopped(), now) }; }
      case "pause": return on(s) ? { ...s, clock: stopped() } : s;
      case "step": return s.steps < LONGEST ? { ...s, ...advance(s, s, 1), steps: s.steps + 1, clock: stopped() } : s;
      case "again": return { ...fresh(s.country, s.ghost), births: s.births, life: s.life };
      case "country": return presets.includes(value) ? fresh(value, s.ghost) : old;
      case "births": case "life": case "ghost": { const next = fields.put(s, action, value); return next === s ? old : next; }
      default: return old;
    }
  },
  controls(old, w) {
    const s = settle(old, serverNow());
    return [
      runButton(w, on(s)), { id: "step", type: "button", label: w("step"), icon: PiArrowFatLineRightBold, disabled: s.steps >= LONGEST }, { id: "again", type: "button", label: w("again"), icon: PiArrowCounterClockwiseBold, disabled: s.steps === 0 },
      ...fields.controls(s, w, ["country", "births", "life", "ghost"]),
    ];
  },
};

const MID = 292;
const [ROW, TOP] = [17.2, 30];
export default function Populationpyramid() {
  const tool = useTool(def);
  const { state, act, w } = tool;
  const number = useNumber(tool);
  useRedraw(on(state));
  const now = serverNow();
  const steps = Math.max(0, stepsOf(state, now));
  const s = useMemo(() => (steps ? { ...state, ...advance(state, state, steps), steps: state.steps + steps } : state), [state, steps]);
  const first = useMemo(() => startOf(state.country), [state.country]);
  const about = useMemo(() => facts(s, s), [s]);
  const over = on(state) && s.steps >= LONGEST && !tool.watching;
  useEffect(() => { if (over) act("pause"); }, [over, act]);
  const year = first.year + s.steps * STEP;
  const peak = Math.max(...first.m, ...first.f, ...s.m, ...s.f, 0.01);
  const most = [0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10, 15, 20, 30, 40, 60, 80, 120, 200, 400, 1e3, 1e4, 1e6].find((v) => v >= peak);
  const W = (v) => (v / most) * 224;
  const Y = (g) => TOP + (GROUPS - 1 - g) * ROW;
  const outline = (list, way) => `M${MID + way * 22},${Y(0) + ROW}${list.map((v, g) => `H${MID + way * (22 + W(v))}V${Y(g)}`).join("")}H${MID + way * 22}`;
  const tone = (g, side) => (g < 3 ? ["#38bdf8", "#fb9a8c"] : g < 13 ? ["#2f7fd6", "#ee6a5f"] : ["#1e4f96", "#b8403f"])[side];
  const parts = [["aged", about.old, "#7c3aed"], ["work", about.work, "#0d9488"], ["kids", about.young, "#f59e0b"]];
  const percent = new Intl.NumberFormat(tool.locale, { style: "percent", maximumFractionDigits: 0 });
  let down = 62;
  return (
    <Lab tool={tool} drag={{ x: "births", y: "life" }} more={["ghost"]} note={w("note")}>
      <p className="lab-sc-say" role="status"><b>{w(`${about.type}T`)}</b><span>{w(`${about.type}Text`)}</span></p>
      <Canvas width={760} height={366} label={w("scene", { y: year })}>
        <rect x="8" y={Y(12) - 1} width="568" height={ROW * 10} fill="#0d9488" opacity=".06" /><rect x="8" y={Y(17) - 1} width="568" height={ROW * 5} fill="#7c3aed" opacity=".07" /><rect x="8" y={Y(2) - 1} width="568" height={ROW * 3} fill="#f59e0b" opacity=".1" />
        {[0.25, 0.5, 0.75, 1].flatMap((t) => [-1, 1].map((way) => <g key={`${t}${way}`}><line x1={MID + way * (22 + t * 224)} x2={MID + way * (22 + t * 224)} y1={TOP} y2={Y(0) + ROW} stroke="#cbd5e1" strokeWidth="1" strokeDasharray="3 5" />{t % 0.5 === 0 && <T x={MID + way * (22 + t * 224)} y={Y(0) + ROW + 17} size="s" soft className="lab-sc-wide" style={{ fontSize: 12 }}>{number(t * most, 2)}</T>}</g>))}
        <g className="lab-ea-slow">{Array.from({ length: GROUPS }, (_, g) => [[s.m[g], -1, 0], [s.f[g], 1, 1]].map(([v, way, side]) => <rect key={`${g}${side}`} x={way < 0 ? MID - 22 - W(v) : MID + 22} y={Y(g) + 1} width={W(v)} height={ROW - 2} rx="3" fill={tone(g, side)} />))}</g>
        {Array.from({ length: GROUPS }, (_, g) => <T key={g} x={MID} y={Y(g) + 13} size="s" className={g % 2 ? "lab-sc-wide" : ""} style={{ fontSize: 11.5 }}>{g === GROUPS - 1 ? "85+" : `${g * 5}–${g * 5 + 4}`}</T>)}
        {s.ghost && s.steps > 0 && [[first.m, -1], [first.f, 1]].map(([list, way]) => <path key={way} d={outline(list, way)} fill="none" stroke="#0f172a" strokeWidth="1.8" strokeDasharray="5 4" opacity=".7" />)}
        <T x="24" y="22" anchor="start" color="#1d5fb0">{w("men")}</T><T x="560" y="22" anchor="end" color="#c2413a">{w("women")}</T><T x={MID} y="20" size="s" soft className="lab-sc-wide">{w("age")}</T>
        <T x={MID} y={Y(0) + ROW + 17} size="s" soft className="lab-sc-wide" style={{ fontSize: 12 }}>{w("million", { n: "" }).trim()}</T>
        <T x="668" y="44" size="l" style={{ fontSize: 36, fontWeight: 800 }}>{year}</T>
        {parts.map(([id, part, color]) => { const high = part * 284; const y = down; down += high; return <g key={id}><rect x="596" y={y} width="46" height={Math.max(0, high - 2)} rx="5" fill={color} />{high > 36 ? <><circle cx="656" cy={y + high / 2 - 5} r="5" fill={color} className="lab-sc-wide" /><T x="667" y={y + high / 2} anchor="start" size="s" className="lab-sc-wide" soft>{w(id)}</T><T x="650" y={y + high / 2 + 20} anchor="start" style={{ fontWeight: 800 }}>{percent.format(part)}</T></> : <><circle cx="656" cy={y + high / 2} r="5" fill={color} className="lab-sc-wide" /><T x="667" y={y + high / 2 + 5} anchor="start" size="s" className="lab-sc-wide" style={{ fontWeight: 700 }}>{`${w(id).split(" ")[id === "aged" && tool.lang !== "tr" ? 1 : 0]} ${percent.format(part)}`}</T></>}</g>; })}
      </Canvas>
      <Facts items={[{ label: w("people"), value: w("million", { n: number(about.all) }) }, { label: w("median"), value: number(about.median, 0) }, { label: w("bornRate"), value: `‰ ${number(about.births)}` }, { label: w("diedRate"), value: `‰ ${number(about.deaths)}` }, { label: w("burden"), value: number(about.burden * 100, 0) }]} />
    </Lab>
  );
}
