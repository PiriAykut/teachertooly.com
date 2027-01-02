/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useEffect, useMemo } from "react";
import { PiArrowCounterClockwiseBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas, stillness } from "../kit/ui";
import useTool from "../kit/useTool";
import { blend, chance } from "./biology.logic";
import { Creature } from "./biologyAnimals";
import { Fade, Scene, Word } from "./biologyParts";
import { at, events, run, STEP, YEARS } from "./population.logic";
import { clamp, elapsed, flag, goodClock, range, settings, started, stopped, within } from "./science.logic";
import { Facts, Lab, runButton, runWords, useNarrow, useNumber, useRedraw } from "./scienceParts";

const words = {
  ...runWords,
  again: ["Baştan Başla", "Start Over"], example: ["Örnek", "Example"], wave: ["Dalgalanma", "Waves"], calm: ["Denge", "Balance"], alone: ["Tilkisiz Çayır", "No Foxes"], poor: ["Az Ot", "Little Grass"],
  rabbits: ["Başlangıçta Tavşan", "Rabbits At First"], foxes: ["Başlangıçta Tilki", "Foxes At First"], birth: ["Tavşan Çoğalma Hızı", "Rabbit Growth Rate"], hunt: ["Tilkinin Av Başarısı", "Fox Hunting Success"], grass: ["Otun Yettiği Tavşan", "Rabbits The Grass Feeds"], death: ["Tilki Ölüm Hızı", "Fox Death Rate"],
  ill: ["Tavşan Hastalığı", "Rabbit Disease"], shot: ["Tilki Avı", "Fox Hunt"], more: ["20 Tilki Getir", "Bring 20 Foxes"], year: ["Yıl", "Year"], yearN: ["{n}. Yıl", "Year {n}"], loop: ["Döngü Grafiği", "Cycle Graph"],
  rabbit: ["Tavşan", "Rabbits"], fox: ["Tilki", "Foxes"], years: ["Yıl", "Years"], top: ["En Çok Tavşan", "Most Rabbits"], topFox: ["En Çok Tilki", "Most Foxes"],
  upup: ["Av çok, avcılar çoğalıyor", "Plenty of prey: predators multiply"], upupText: ["Tavşanlar artarken tilkiler de bol besin bulur ve artmaya başlar.", "While rabbits increase, foxes find plenty of food and begin to increase too."],
  downup: ["Avcı çok, av azalıyor", "Many predators: prey declines"], downupText: ["Çoğalan tilkiler, tavşanların doğduğundan fazlasını yer.", "The many foxes eat more rabbits than are born."],
  downdown: ["Av az, avcılar aç kalıyor", "Little prey: predators starve"], downdownText: ["Tavşan azalınca tilkiler besin bulamaz ve onlar da azalır.", "With few rabbits the foxes find no food and decline as well."],
  updown: ["Avcı az, av toparlanıyor", "Few predators: prey recovers"], updownText: ["Tilki azaldığı için tavşanlar yeniden çoğalır. Döngü baştan başlar.", "With few foxes the rabbits increase again. The cycle starts over."],
  steady: ["Denge", "Balance"], steadyText: ["Doğanlar ve ölenler birbirine eşit: iki sayı da değişmiyor.", "As many are born as die: neither number changes."], noFox: ["Tilki kalmadı", "No foxes left"], noFoxText: ["Avcı yokken tavşanlar çoğalır ve sayılarını artık yalnızca ot sınırlar.", "Without predators the rabbits multiply until only the grass limits them."], noRabbit: ["Tavşan kalmadı", "No rabbits left"], noRabbitText: ["Av bitince tilkiler de açlıktan yok olur.", "Once the prey is gone the foxes starve too."],
  scene: ["Çayırda {r} tavşan ve {f} tilki", "{r} rabbits and {f} foxes in a meadow"], graph: ["Yıllara göre tavşan ve tilki sayısı", "Numbers of rabbits and foxes over the years"], figure: ["Her çizim: 4 tavşan ya da 2 tilki", "Each figure: 4 rabbits or 2 foxes"],
  hint: ["Bir hastalık ya da av başlatın: sayılar nasıl toparlanıyor?", "Start a disease or a hunt: how do the numbers recover?"],
  note: ["Matematiksel bir modeldir (Rosenzweig ve MacArthur). Hızlar yıllıktır ve örnek için seçilmiştir. Gerçekte hava, hastalık, göç ve başka avlar da sayıları etkiler; tilkiler fare ve meyve de yer. Modelde iki tavşandan ya da bir tilkiden az kalınca tür o çayırda yok olmuş sayılır. Doğada buna benzer dalgalanma, Kanada’da vaşak ile kar tavşanında gözlenmiştir.", "This is a mathematical model (Rosenzweig and MacArthur). Rates are per year and chosen for the example. In nature weather, disease, migration and other prey matter too; foxes also eat mice and fruit. In the model a species counts as gone from the meadow below two rabbits or one fox. Similar waves were observed in nature with lynx and snowshoe hares in Canada."],
};
const limits = { rabbits: range(0, 600, 10), foxes: range(0, 60, 1), birth: range(0.2, 3, 0.1), hunt: range(10, 150, 5), grass: range(100, 1200, 50), death: range(0.2, 1.5, 0.1) };
const fields = settings({ ...limits, loop: flag });
const examples = { wave: { rabbits: 200, foxes: 15, birth: 1.2, hunt: 80, grass: 600, death: 0.6 }, calm: { rabbits: 300, foxes: 15, birth: 1.5, hunt: 60, grass: 300, death: 0.7 }, alone: { rabbits: 20, foxes: 0, birth: 1.2, hunt: 80, grass: 600, death: 0.6 }, poor: { rabbits: 100, foxes: 15, birth: 1.2, hunt: 80, grass: 100, death: 0.6 } };
const RATE = 1.6; // years in one second
const yearOf = (s, now) => clamp(elapsed(s.clock, now, RATE), 0, YEARS);
const MOST = 8;
export const def = {
  id: "population",
  words,
  initial: () => ({ ...examples.wave, loop: false, events: [], clock: started(stopped(9), serverNow()) }),
  check: (s) => (fields.check(s) && Array.isArray(s.events) && s.events.length <= MOST && s.events.every((one) => within(one.at, 0, YEARS) && Object.hasOwn(events, one.kind)) && goodClock(s.clock) && s.clock.at >= 0 && s.clock.at <= YEARS ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    const year = yearOf(s, now);
    switch (action) {
      case "start": return s.clock.since === null ? { ...s, clock: started(stopped(year >= YEARS ? 0 : year), now) } : s;
      case "pause": return s.clock.since === null ? s : { ...s, clock: stopped(year) };
      case "again": return { ...s, events: [], clock: started(stopped(0), now) };
      case "year": return Number.isFinite(value) ? { ...s, clock: stopped(clamp(value, 0, YEARS)) } : s;
      case "example": return Object.hasOwn(examples, value) ? { ...s, ...examples[value], events: [], clock: started(stopped(0), now) } : s;
      // What was still to come is another story now.
      case "ill": case "shot": case "more": return year >= YEARS - STEP ? s : { ...s, events: [...s.events.filter((one) => one.at <= year), { at: Number((Math.ceil(year / STEP) * STEP).toFixed(4)), kind: action }].slice(-MOST), clock: started(stopped(year), now) };
      default: return fields.put(s, action, value);
    }
  },
  controls(s, w) {
    const year = yearOf(s, serverNow());
    return [
      runButton(w, s.clock.since !== null && year < YEARS), { id: "again", type: "button", label: w("again"), icon: PiArrowCounterClockwiseBold },
      ...["ill", "shot", "more"].map((id) => ({ id, type: "button", label: w(id), disabled: year >= YEARS - STEP })),
      { id: "example", type: "choice", label: w("example"), value: Object.keys(examples).find((id) => Object.entries(examples[id]).every(([key, value]) => s[key] === value)) ?? "", options: Object.keys(examples).map((id) => ({ id, label: w(id) })) },
      ...fields.controls(s, w, ["loop", "birth", "hunt", "grass", "death", "rabbits", "foxes"]),
      { id: "year", type: "step", label: w("year"), value: Math.floor(year), min: 0, max: YEARS, step: 1 },
    ];
  },
};

const places = (count, seed) => Array.from({ length: count }, (_, n) => ({ x: 26 + chance(n + seed) * 716, y: 66 + chance(n * 3 + seed + 7) ** 0.9 * 118, flip: chance(n + seed + 31) > 0.5, beat: chance(n + seed + 77) * 6 }));
const [burrows, dens] = [places(150, 11), places(40, 501)];
const COLORS = { r: "#8b5e34", f: "#ea6a1f" };
const grassAt = Array.from({ length: 90 }, (_, n) => [chance(n + 900) * 768, 62 + chance(n + 1200) * 134]);

export default function Population() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const time = serverNow();
  const year = yearOf(s, time);
  const running = s.clock.since !== null && year < YEARS;
  useRedraw(running);
  const over = s.clock.since !== null && year >= YEARS && !tool.watching;
  useEffect(() => { if (over) act("pause"); }, [over, act]);
  const list = useMemo(() => run(s), [s]);
  const [r, f] = at(list, year);
  const [r0, f0] = at(list, Math.max(0, year - 0.15));
  const [r1, f1] = at(list, Math.min(YEARS, Math.max(0, year - 0.15) + 0.3));
  const still = Math.abs(r1 - r0) < 0.006 * r + 0.15 && Math.abs(f1 - f0) < 0.006 * f + 0.03;
  const story = r < 1 ? "noRabbit" : f < 0.5 ? "noFox" : still ? "steady" : `${r1 > r0 ? "up" : "down"}${f1 > f0 ? "up" : "down"}`;
  // The grass as far as the rabbits leave it.
  // In steps: a new colour on every frame would paint every blade anew.
  const green = Math.round(clamp(1 - r / s.grass, 0, 1) * 30) / 30;
  const [topR, topF] = [0, 1].map((k) => Math.max(...list.map((one) => one[k])));
  const ceil = (value, steps) => steps.find((one) => one >= value) ?? steps.at(-1);
  const highR = ceil(Math.max(topR, 40), [50, 100, 200, 250, 300, 400, 500, 600, 800, 1000, 1200, 2000, 5000]);
  const highF = ceil(Math.max(topF, 5), [10, 20, 30, 40, 50, 60, 80, 100, 150, 200, 300, 500, 5000]);
  const [box, narrow] = useNarrow(560);
  const wide = narrow ? 300 : 680; // of the graph
  const X = (value) => 44 + (value / YEARS) * wide;
  const Y = (value, high) => 146 - (value / high) * 118;
  const upto = Math.floor(year / STEP);
  const curve = (k, high, from, to) => list.slice(from, to).map((one, n) => `${X((n + from) * STEP).toFixed(1)},${Y(one[k], high).toFixed(1)}`).join(" ");
  const hop = stillness() ? 0 : (time / 1000) % 1000;
  const animals = [
    ...burrows.slice(0, Math.min(150, Math.ceil(r / 4))).map((one, n) => ({ ...one, kind: "rabbit", key: `r${n}` })),
    ...dens.slice(0, Math.min(40, Math.ceil(f / 2))).map((one, n) => ({ ...one, kind: "fox", key: `f${n}` })),
  ].sort((a, b) => a.y - b.y);
  const LX = (value) => 52 + (value / highR) * (wide - 40);
  return (
    <Lab tool={tool} drag={{ x: "year" }} more={["hunt", "grass", "death", "rabbits", "foxes"]} hint={w("hint")} note={w("note")}>
      <p className="lab-sc-say" role="status" style={{ minHeight: "1.7rem" }}><b>{w(story)}</b><span>{w(`${story}Text`)}</span></p>
      <Scene width={768} height={206} crop={[150, 0, 468, 206]} label={w("scene", { r: Math.round(r), f: Math.round(f) })}
        top={(narrow) => !narrow && <><Word x="752" y="26" anchor="end" size={20} halo style={{ fontWeight: 800 }}>{w("yearN", { n: Math.floor(year) })}</Word><Word x="16" y="24" anchor="start" size={12.5} soft halo>{w("figure")}</Word></>}>
        <defs><Fade id="bi-sky" from="#cfeaff" to="#f4fbff" /><Fade id="bi-field" from={blend("#d9c98a", "#a9d77c", green)} to={blend("#bfa35c", "#6fb04a", green)} /></defs>
        <rect width="768" height="206" fill="url(#bi-sky)" /><circle cx="640" cy="34" r="17" fill="#fbd34d" /><path d="M0 56Q120 18 250 50T520 40T768 54V90H0Z" fill="#b7d7a6" />
        {[[40, 46], [94, 40], [470, 36], [560, 42], [716, 46]].map(([x, y]) => <g key={x}><path d={`M${x} ${y + 12}v-12`} stroke="#7a5a3a" strokeWidth="4" /><path d={`M${x} ${y - 30}l14 32h-28z`} fill="#4f8b55" /></g>)}
        <path d="M0 62Q190 44 380 58T768 56V206H0Z" fill="url(#bi-field)" />
        {grassAt.slice(0, Math.round(12 + green * 78)).map(([x, y], n) => <path key={n} d={`M${x} ${y}q-3 -7 -6 -9M${x} ${y}q0 -8 1 -12M${x} ${y}q3 -7 7 -8`} stroke={blend("#a08a3f", "#3f8a2c", green)} strokeWidth="1.8" fill="none" strokeLinecap="round" />)}
        {animals.map(({ key, kind, x, y, flip, beat }) => { const k = (0.2 + (y - 60) / 620) * (kind === "fox" ? 1.35 : 1); const jump = kind === "rabbit" ? Math.max(0, Math.sin(hop * 2.2 + beat * 3) - 0.72) * 22 : 0; const walk = Math.sin(hop * (kind === "fox" ? 0.5 : 0.25) + beat) * (kind === "fox" ? 22 : 7); return <Creature key={key} kind={kind} x={x + walk} y={y - jump} k={k} flip={kind === "fox" ? Math.cos(hop * 0.5 + beat) < 0 : flip} />; })}
      </Scene>
      <div ref={box}><Canvas width={wide + 88} height={176} label={w("graph")}>
        {s.loop ? (
          <g>
            <path d={`M52 14V148H${wide + 26}`} fill="none" stroke="#64748b" strokeWidth="2.2" />
            {[0, 0.5, 1].map((k) => <g key={k}><Word x={46} y={Y(highF * k, highF) + 4} anchor="end" size={12} color={COLORS.f}>{number(highF * k, 0)}</Word><Word x={LX(highR * k)} y="165" size={12} color={COLORS.r}>{number(highR * k, 0)}</Word></g>)}
            <polyline points={list.slice(0, upto + 1).map(([a, b]) => `${LX(a).toFixed(1)},${Y(b, highF).toFixed(1)}`).join(" ")} fill="none" stroke="#7c3aed" strokeWidth="3.5" strokeLinejoin="round" />
            <circle cx={LX(r)} cy={Y(f, highF)} r="8" fill="#7c3aed" stroke="#fff" strokeWidth="2.5" />
            <Word x={wide + 80} y="142" anchor="end" size={13} color={COLORS.r}>{w("rabbit")}</Word><Word x="58" y="20" anchor="start" size={13} color={COLORS.f}>{w("fox")}</Word>
          </g>
        ) : (
          <g>
            {[0, 0.5, 1].map((k) => <g key={k}><path d={`M44 ${Y(k, 1)}H${wide + 44}`} stroke="#e2e8f0" strokeWidth="1.5" /><Word x="38" y={Y(k, 1) + 4} anchor="end" size={12} color={COLORS.r}>{number(highR * k, 0)}</Word><Word x={wide + 50} y={Y(k, 1) + 4} anchor="start" size={12} color={COLORS.f}>{number(highF * k, 0)}</Word></g>)}
            {[0, 10, 20, 30, 40].map((one) => <Word key={one} x={X(one)} y="164" size={12} soft>{one}</Word>)}
            {s.events.map((one, n) => <g key={n}><path d={`M${X(one.at)} 26V146`} stroke="#dc2626" strokeWidth="2" strokeDasharray="4 4" /><Word x={X(one.at) + 4} y={38 + (n % 3) * 15} anchor="start" size={11.5} color="#b91c1c" halo>{w(one.kind)}</Word></g>)}
            <polyline points={curve(0, highR, 0, list.length)} fill="none" stroke={COLORS.r} strokeWidth="2" opacity=".18" /><polyline points={curve(1, highF, 0, list.length)} fill="none" stroke={COLORS.f} strokeWidth="2" opacity=".18" />
            <polyline points={`${curve(0, highR, 0, upto + 1)} ${X(year)},${Y(r, highR)}`} fill="none" stroke={COLORS.r} strokeWidth="4" strokeLinejoin="round" /><polyline points={`${curve(1, highF, 0, upto + 1)} ${X(year)},${Y(f, highF)}`} fill="none" stroke={COLORS.f} strokeWidth="4" strokeDasharray="10 5" strokeLinejoin="round" />
            <circle cx={X(year)} cy={Y(r, highR)} r="7" fill={COLORS.r} stroke="#fff" strokeWidth="2.5" /><circle cx={X(year)} cy={Y(f, highF)} r="7" fill={COLORS.f} stroke="#fff" strokeWidth="2.5" />
            <Word x="44" y="16" anchor="start" size={13.5} color={COLORS.r}>{w("rabbit")}</Word><Word x={wide + 44} y="16" anchor="end" size={13.5} color={COLORS.f}>{w("fox")}</Word>
          </g>
        )}
      </Canvas></div>
      <Facts items={[{ label: w("rabbit"), value: number(r, 0), color: COLORS.r }, { label: w("fox"), value: number(f, 0), color: COLORS.f }, { label: w("top"), value: number(topR, 0) }, { label: w("topFox"), value: number(topF, 0) }]} />
    </Lab>
  );
}
