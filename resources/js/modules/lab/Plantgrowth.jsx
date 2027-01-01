/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useEffect, useMemo } from "react";
import { PiArrowCounterClockwiseBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import { blend, ease } from "./biology.logic";
import { Ball, Fade, Plot, Scene, Word } from "./biologyParts";
import { DAYS, goodPot, grow, plantAt, stateOf, varied } from "./plantgrowth.logic";
import { clamp, elapsed, goodClock, started, stopped, within } from "./science.logic";
import { Lab, runButton, runWords, Spot, useNumber, useRedraw } from "./scienceParts";

const words = {
  ...runWords,
  again: ["Yeniden Ek", "Plant Again"], test: ["Araştırılan", "We Test"], light: ["Işık", "Light"], water: ["Su", "Water"], temp: ["Sıcaklık", "Warmth"],
  pot: ["Ayarlanan Saksı", "Pot To Set"], potN: ["{n}. Saksı", "Pot {n}"], lightSet: ["Işık (%)", "Light (%)"], waterSet: ["Su (%)", "Water (%)"], tempSet: ["Sıcaklık (°C)", "Temperature (°C)"], day: ["Gün", "Day"], dayN: ["{n}. Gün", "Day {n}"],
  seed: ["Tohum", "Seed"], sprout: ["Filiz", "Seedling"], healthy: ["Sağlıklı", "Healthy"], pale: ["Soluk, Cılız", "Pale And Weak"], wilting: ["Soluyor", "Wilting"], dead: ["Öldü", "Dead"],
  graph: ["Boy (cm)", "Height (cm)"], days: ["Gün", "Days"], mass: ["Kuru Kütle", "Dry Mass"],
  say: ["Yalnızca {name} farklı", "Only the {name} differs"], sayText: ["Diğer koşullar aynı olduğu için farkın nedeni {name} olmalıdır: bu kontrollü bir deneydir.", "The other conditions are the same, so the {name} must be the cause: this is a controlled experiment."],
  sayMany: ["Birden çok koşul farklı", "More than one condition differs"], sayManyText: ["Böyle bir deneyde farkın nedenini bilemeyiz. Yalnızca bir koşulu değiştirin.", "In such a test we cannot know the cause. Change one condition only."], saySame: ["Bütün saksılar aynı", "All pots are the same"], saySameText: ["Bir saksının ışığını, suyunu ya da sıcaklığını değiştirin.", "Change the light, water or temperature of one pot."],
  scene: ["Üç saksı, {n}. gün", "Three pots, day {n}"], hint: ["Bir saksıya dokunup koşullarını değiştirin. Karanlıktaki bitkiye dikkat: uzun ama sağlıksız.", "Tap a pot and change its conditions. Look at the plant in the dark: tall but not healthy."],
  note: ["Fasulye için yaklaşık bir modeldir; gerçek bitkilerde sonuçlar tohuma, toprağa ve neme göre değişir. Tohum çimlenirken ışığa gereksinim duymaz, kendi besinini kullanır. Karanlıkta gövde ışık ararcasına hızla uzar, bitki sararır ve besini bitince ölür. Gerçek deneyde her koşul için birden çok bitki kullanmak sonucu daha güvenilir yapar.", "An approximate model of a bean; real plants vary with the seed, the soil and the humidity. A seed needs no light to germinate and uses its own food. In the dark the stem stretches quickly as if searching for light, the plant turns yellow and dies when its food runs out. In a real experiment several plants for each condition make the result more reliable."],
};
const good = { light: 80, water: 60, temp: 24 };
const tests = { light: [{ ...good }, { ...good, light: 30 }, { ...good, light: 0 }], water: [{ ...good }, { ...good, water: 8 }, { ...good, water: 100 }], temp: [{ ...good }, { ...good, temp: 13 }, { ...good, temp: 40 }] };
const limits = { light: [100, 5], water: [100, 5], temp: [45, 1] };
const RATE = 1.3; // days in one second
const dayOf = (s, now) => clamp(elapsed(s.clock, now, RATE), 0, DAYS);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const def = {
  id: "plantgrowth",
  words,
  initial: () => ({ pots: tests.light, pick: 1, clock: started(stopped(9), serverNow()) }),
  check: (s) => (Array.isArray(s.pots) && s.pots.length === 3 && s.pots.every(goodPot) && Number.isInteger(s.pick) && within(s.pick, 0, 2) && goodClock(s.clock) && s.clock.at >= 0 && s.clock.at <= DAYS ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    const day = dayOf(s, now);
    if (Object.hasOwn(limits, action)) {
      if (typeof value !== "number" || !Number.isFinite(value)) return s;
      const to = Math.round(clamp(value, 0, limits[action][0]));
      return to === s.pots[s.pick][action] ? s : { ...s, pots: s.pots.map((pot, n) => (n === s.pick ? { ...pot, [action]: to } : pot)) };
    }
    switch (action) {
      case "start": return s.clock.since === null ? { ...s, clock: started(stopped(day >= DAYS ? 0 : day), now) } : s;
      case "pause": return s.clock.since === null ? s : { ...s, clock: stopped(day) };
      case "again": return { ...s, clock: started(stopped(0), now) };
      case "day": return Number.isFinite(value) ? { ...s, clock: stopped(clamp(value, 0, DAYS)) } : s;
      case "pick": return [0, 1, 2].includes(value) && value !== s.pick ? { ...s, pick: value } : s;
      case "test": return Object.hasOwn(tests, value) ? { ...s, pots: tests[value], clock: started(stopped(0), now) } : s;
      default: return s;
    }
  },
  controls(s, w) {
    const day = dayOf(s, serverNow());
    const pot = s.pots[s.pick];
    return [
      runButton(w, s.clock.since !== null && day < DAYS), { id: "again", type: "button", label: w("again"), icon: PiArrowCounterClockwiseBold },
      { id: "test", type: "choice", label: w("test"), value: Object.keys(tests).find((id) => same(tests[id], s.pots)) ?? "", options: Object.keys(tests).map((id) => ({ id, label: w(id) })) },
      { id: "pick", type: "choice", label: w("pot"), value: s.pick, options: [0, 1, 2].map((id) => ({ id, label: String(id + 1) })) },
      ...Object.entries(limits).map(([id, [max, step]]) => ({ id, type: "step", label: w(`${id}Set`), value: pot[id], min: 0, max, step })),
      { id: "day", type: "step", label: w("day"), value: Math.floor(day), min: 0, max: DAYS, step: 1 },
    ];
  },
};

const Leaf = ({ size, fill, edge }) => <><path d={`M0 0C${size * 0.2} ${-size * 0.52} ${size * 0.75} ${-size * 0.5} ${size} 0C${size * 0.7} ${size * 0.36} ${size * 0.2} ${size * 0.36} 0 0Z`} fill={fill} stroke={edge} strokeWidth="1.5" /><path d={`M2 0H${size * 0.86}M${size * 0.35} 0l${size * 0.16} ${-size * 0.2}M${size * 0.35} 0l${size * 0.16} ${size * 0.15}`} stroke={edge} strokeWidth="1" opacity=".6" fill="none" /></>;
// A bean plant growing from y = 0 upwards.
function Bean({ p }) {
  const K = 3.5; // units for a centimetre
  const tall = p.height * K;
  const color = p.dead ? "#a98a4f" : blend(blend("#e6e08a", "#4fa53b", p.green), "#b59a52", p.droop * 0.7);
  const edge = p.dead ? "#6e5527" : blend("#9a9140", "#276019", p.green);
  const bend = p.droop ** 1.5 * 62;
  const at = (k) => [Math.sin(k * 5) * 3 + bend * k ** 2.2, -tall * k * (1 - 0.32 * p.droop ** 1.5 * k)];
  const stem = Array.from({ length: 13 }, (_, n) => at(n / 12));
  const wide = 2.4 + Math.min(3.4, p.mass * 1.2);
  if (p.sprout < 1) return <g transform="translate(0 22)"><path d="M-8 -3C-7 -10 7 -10 8 -3C9 4 4 6 1 2C-2 6 -9 4 -8 -3Z" fill="#b5533c" stroke="#6e2a1b" strokeWidth="1.5" />{p.sprout > 0.3 && <path d={`M1 2q${3} ${10 * p.sprout} -2 ${22 * p.sprout}`} fill="none" stroke="#f4ecd2" strokeWidth="3" strokeLinecap="round" />}{p.sprout > 0.6 && <path d={`M0 -5q-6 ${-16 * (p.sprout - 0.5)} 4 ${-30 * (p.sprout - 0.5)}`} fill="none" stroke="#cfe08a" strokeWidth="3.4" strokeLinecap="round" />}</g>;
  const pairs = Math.min(6, p.leaves / 2);
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <path d={`M0 0q-3 16 -14 26M0 0q2 20 0 34M0 0q5 14 16 22`} fill="none" stroke="#efe3c2" strokeWidth="2.4" />
      <path d={`M${stem.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`} fill="none" stroke={edge} strokeWidth={wide + 2} /><path d={`M${stem.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`} fill="none" stroke={color} strokeWidth={wide} />
      {Array.from({ length: Math.ceil(pairs) }, (_, n) => {
        const born = Math.min(1, pairs - n);
        const k = clamp(0.3 + (0.7 * (n + 1)) / Math.max(2, pairs + 0.3), 0, 1);
        const [x, y] = at(k);
        const size = (17 + 17 * Math.min(1, p.mass / 1.2)) * (0.45 + 0.55 * born) * (n < pairs - 2 ? 1 : 0.8);
        return [-1, 1].map((side) => <g key={`${n}${side}`} transform={`translate(${x} ${y}) rotate(${(side > 0 ? -24 : -156) + side * p.droop * 92 + ((n * 23) % 17) - 8})`}><path d={`M0 0H${size * 0.4}`} stroke={edge} strokeWidth="2" /><g transform={`translate(${size * 0.35} 0)`}><Leaf size={size} fill={n % 2 ? color : blend(color, "#ffffff", 0.12)} edge={edge} /></g></g>);
      })}
      <g transform={`translate(${at(1)[0]} ${at(1)[1]})`}><path d="M0 2C-8 -2 -8 -12 0 -14C8 -12 8 -2 0 2Z" fill={blend(color, "#d8f0a8", p.dead ? 0 : 0.35)} stroke={edge} strokeWidth="1.5" /></g>
    </g>
  );
}
const COLORS = ["#16a34a", "#2563eb", "#d97706"];
const W = 166;
const SOIL = 246;
function Pot({ n, pot, p, chosen, onPress, w, number, big }) {
  const bright = pot.light / 100;
  const sky = blend("#39415c", "#dff3ff", ease(bright, 0, 0.55));
  const ink = bright > 0.25 ? "#1e293b" : "#e2e8f0";
  return (
    <Spot label={w("potN", { n: n + 1 })} pressed={chosen} onPress={onPress} transform={`translate(${n * W + 2} 0)`}>
      <rect x="2" y="2" width={W - 6} height="336" rx="14" fill={sky} stroke={chosen ? COLORS[n] : "#cbd5e1"} strokeWidth={chosen ? 4.5 : 1.5} />
      {bright > 0 && <path d={`M${W / 2 - 24} 34L8 ${SOIL - 20}H${W - 12}L${W / 2 + 20} 34Z`} fill="#fde68a" opacity={bright * 0.5} />}
      <path d={`M${W / 2 - 2} 2V14`} stroke="#475569" strokeWidth="4" /><path d={`M${W / 2 - 30} 32Q${W / 2 - 24} 10 ${W / 2 - 2} 10T${W / 2 + 26} 32Z`} fill="#64748b" stroke="#334155" strokeWidth="2" /><ellipse cx={W / 2 - 2} cy="34" rx="16" ry="7" fill={blend("#94a3b8", "#fff3a3", ease(bright, 0, 0.4))} stroke="#b08a1e" strokeWidth={bright ? 1.5 : 0} />
      {[10, 20, 30, 40, 50].map((cm) => <g key={cm} opacity=".75"><path d={`M8 ${SOIL - cm * 3.5}h${cm % 50 ? 6 : 10}`} stroke={ink} strokeWidth="1.5" /><Word x="19" y={SOIL - cm * 3.5 + 4} anchor="start" size={11} color={ink} style={{ fontWeight: 400 }}>{cm}</Word></g>)}
      <path d={`M36 ${SOIL - 6}H${W - 40}L${W - 50} 306H46Z`} fill="url(#bi-pot)" stroke="#8a3f1d" strokeWidth="2.5" strokeLinejoin="round" />
      <path d={`M44 ${SOIL + 6}H${W - 48}L${W - 56} 300H52Z`} fill={blend("#b98d60", "#5a3820", pot.water / 100)} />
      {pot.water > 85 && <ellipse cx={W / 2 - 2} cy={SOIL + 4} rx="36" ry="4" fill="#7cc4ef" opacity=".9" />}
      <rect x="31" y={SOIL - 12} width={W - 66} height="13" rx="4" fill="#d9703f" stroke="#8a3f1d" strokeWidth="2.5" />
      <g transform={`translate(${W / 2 - 2} ${SOIL - 1})`}>{p.sprout < 1 ? <g transform="translate(0 16)"><Bean p={p} /></g> : <Bean p={p} />}</g>
      <rect x="10" y="311" width={W - 22} height="22" rx="11" fill="#fff" opacity=".92" />
      <g style={{ pointerEvents: "none" }}><circle cx="23" cy="322" r="5" fill="#f5b91f" /><Word x="31" y="326.5" anchor="start" size={big ? 17 : 12.5}>{pot.light}</Word><path d="M62 315q7 8 0 13q-7 -5 0 -13z" fill="#2f8fe0" /><Word x="70" y="326.5" anchor="start" size={big ? 17 : 12.5}>{pot.water}</Word><path d="M103 315v7" stroke="#dc2626" strokeWidth="4" strokeLinecap="round" /><circle cx="103" cy="325" r="4.2" fill="#dc2626" /><Word x="111" y="326.5" anchor="start" size={big ? 17 : 12.5}>{`${pot.temp}°`}</Word></g>
      <Word x={W - 14} y="62" anchor="end" size={big ? 25 : 17} color={ink} style={{ fontWeight: 800 }}>{`${number(p.height, 0)} cm`}</Word>
      <Word x={W - 14} y={big ? 86 : 79} anchor="end" size={big ? 20 : 13} color={ink}>{w(stateOf(p))}</Word>
      <circle cx="21" cy="21" r="13" fill={COLORS[n]} /><Word x="21" y="26.5" size={15} color="#fff" style={{ fontWeight: 800 }}>{n + 1}</Word>
    </Spot>
  );
}

export default function Plantgrowth() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const day = dayOf(s, serverNow());
  const running = s.clock.since !== null && day < DAYS;
  useRedraw(running);
  const over = s.clock.since !== null && day >= DAYS && !tool.watching;
  useEffect(() => { if (over) act("pause"); }, [over, act]);
  const lives = useMemo(() => s.pots.map(grow), [s.pots]);
  const now = lives.map((days) => plantAt(days, day));
  const differ = varied(s.pots);
  const name = differ.length === 1 ? w(differ[0]).toLocaleLowerCase(tool.locale) : "";
  const key = differ.length === 1 ? "say" : differ.length ? "sayMany" : "saySame";
  const most = Math.max(1, ...now.map((p) => p.mass));
  return (
    <Lab tool={tool} drag={{ x: "day", y: "water" }} hint={w("hint")} note={w("note")}>
      <p className="lab-sc-say" role="status"><b>{w(key, { name })}</b><span>{w(`${key}Text`, { name })}</span></p>
      <div className="lab-sc-split" style={{ "--side": "14.4rem" }}>
        <Scene width={500} height={340} limit={300} label={w("scene", { n: Math.floor(day) })}>
          {(narrow) => <g><defs><Fade id="bi-pot" from="#e98250" to="#b9532a" /><Ball id="bi-sun" light="#fff" color="#fde68a" dark="#f59e0b" /></defs>
          {s.pots.map((pot, n) => <Pot key={n} n={n} pot={pot} p={now[n]} chosen={n === s.pick} onPress={tool.watching ? null : () => act("pick", n)} w={w} number={number} big={narrow} />)}</g>}
        </Scene>
        <Canvas width={230} height={340} label={w("graph")}>
          <Word x="14" y="28" anchor="start" size={20} style={{ fontWeight: 800 }}>{w("dayN", { n: Math.floor(day) })}</Word>
          <Plot x={34} y={66} width={182} height={116} across={[0, DAYS]} up={[0, 50]} marks={[0, 10, 20, 30, 40, 50]} title={w("graph")} foot={w("days")} lines={lives.map((days, n) => ({ color: COLORS[n], points: [...days.slice(0, Math.floor(day) + 1).map((p) => [p.day, p.height]), [day, now[n].height]] }))} />
          <Word x="14" y="228" anchor="start" size={13}>{`${w("mass")} (g)`}</Word>
          {now.map((p, n) => <g key={n} transform={`translate(14 ${240 + n * 31})`}><circle cx="9" cy="10" r="9" fill={COLORS[n]} /><Word x="9" y="14.5" size={12.5} color="#fff">{n + 1}</Word><rect x="26" y="2" width="126" height="16" rx="8" fill="#eef2f7" /><rect x="26" y="2" width={126 * (p.mass / most)} height="16" rx="8" fill={COLORS[n]} /><Word x="202" y="15" anchor="end" size={14} style={{ fontWeight: 800 }}>{number(p.mass)}</Word></g>)}
        </Canvas>
      </div>
    </Lab>
  );
}
