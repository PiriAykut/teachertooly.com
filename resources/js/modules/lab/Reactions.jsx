/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { PiArrowCounterClockwiseBold, PiDropBold, PiFastForwardBold, PiFireBold, PiLightbulbBold, PiPaletteBold, PiSnowflakeBold, PiWarningBold, PiWavesBold, PiWindBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import Strip from "../kit/Strip";
import useTool from "../kit/useTool";
import { along, chem, colourAt, ease, mixed, pseudo } from "./chem.logic";
import { Beaker, Bench, Bubbles, Burner, Dropper, Drops, Equation, Flame, Flask, Foam, Pic, Pics, Say, Shade, Tube, useIds } from "./chemParts";
import { experiments, START, texts, totalOf } from "./reactions.data";
import { stageAt } from "./reactions.logic";
import { elapsed, goodClock, oneOf, paused, settings, started, stopped } from "./science.logic";
import { Lab, runButton, runWords, T, useNumber, useRedraw } from "./scienceParts";
import { pick } from "../../words";

const words = {
  ...runWords, again: ["Yeniden Yap", "Do It Again"], end: ["Sonucu Göster", "Show The Result"], exp: ["Deney", "Experiment"], amount: ["Madde Miktarı", "Amount"], little: ["Az", "A Little"], medium: ["Orta", "Medium"], much: ["Çok", "A Lot"], moment: ["Deneyin Anı (%)", "Moment Of The Experiment (%)"],
  temp: ["Sıcaklık", "Temperature"], before: ["Önce", "Before"], after: ["Sonra", "After"], catalyst: ["Katalizör: {name}", "Catalyst: {name}"],
  acid: ["Asit-Karbonat Tepkimesi", "Acid And Carbonate"], break: ["Ayrışma (Analiz)", "Decomposition"], single: ["Yer Değiştirme (Redoks)", "Single Displacement (Redox)"], double: ["Çözünme-Çökelme", "Precipitation"], neutral: ["Nötrleşme (Asit-Baz)", "Neutralisation (Acid-Base)"], gasin: ["Çökelme", "Precipitation"], complex: ["Ayıraç Deneyi", "Indicator Test"], burn: ["Yanma", "Combustion"], join: ["Birleşme (Sentez)", "Combination (Synthesis)"], slow: ["Yavaş Yükseltgenme", "Slow Oxidation"],
  gas: ["Gaz Çıkışı", "Gas Forms"], cold: ["Isı Alır", "Takes In Heat"], heat: ["Isı Verir", "Gives Off Heat"], solid: ["Katı Oluşumu", "A Solid Forms"], colour: ["Renk Değişimi", "Colour Change"], light: ["Işık Yayılması", "Gives Off Light"], smoke: ["Beyaz Duman", "White Smoke"],
  complexEq: ["I2 + nişasta → mavi-siyah iyot-nişasta bileşiği", "I2 + starch → blue-black iodine-starch complex"], starchName: ["Nişasta", "Starch"],
  wet: ["Su + Hava", "Water + Air"], airless: ["Su, Hava Yok", "Water, No Air"], dry: ["Kuru Hava", "Dry Air"], oil: ["Yağ", "Oil"], drier: ["Nem Alıcı", "Drying Agent"], day: ["{n}. Gün", "Day {n}"],
  sim: ["Bu bir benzetimdir; evde denemeyin.", "This is a simulation; do not try it at home."], scene: ["Deney: {name}", "Experiment: {name}"], particles: ["Tanecikler: {text}", "Particles: {text}"],
  note: ["Süreler kısaltılmıştır: çivinin bakırla kaplanması, gümüş ağacı ve paslanma gerçekte saatler ya da günler sürer. Sıcaklık değişimleri yaklaşıktır; derişime ve miktara bağlıdır. Tanecik resmi yalnızca türleri gösterir, sayıları ve büyüklükleri ölçekli değildir. Pas aslında su içeren demir(III) oksittir (Fe₂O₃·nH₂O); okulda Fe(OH)₃ ile gösterilir. Bu maddeler yakıcı, zehirli ya da patlayıcı olabilir: gerçek deneyler yalnız laboratuvarda, öğretmenle, gözlük ve eldivenle yapılır.", "Times are shortened: coating the nail, the silver tree and rusting really take hours or days. Temperature changes are approximate and depend on concentration and amount. The particle picture shows kinds only; numbers and sizes are not to scale. Rust is really hydrated iron(III) oxide (Fe₂O₃·nH₂O), shown in school as Fe(OH)₃. These substances can burn, poison or explode: real experiments belong in a laboratory, with a teacher, goggles and gloves."],
};
const signIcons = { gas: PiWindBold, cold: PiSnowflakeBold, heat: PiFireBold, solid: PiWavesBold, colour: PiPaletteBold, light: PiLightbulbBold, smoke: PiDropBold };
const ids = Object.keys(experiments);
const fields = settings({ exp: oneOf(...ids), amount: oneOf("little", "medium", "much") });
const timeOf = (s, now) => Math.min(totalOf(s.exp), elapsed(s.clock, now));
export const def = {
  id: "reactions",
  words,
  initial: () => ({ exp: "vinegar", amount: "medium", clock: started(stopped(0), serverNow()) }),
  check: (s) => (fields.check(s) && goodClock(s.clock) && s.clock.at >= 0 ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    const t = timeOf(s, now);
    switch (action) {
      case "start": return { ...s, clock: started(stopped(t >= totalOf(s.exp) ? 0 : t), now) };
      case "pause": return s.clock.since === null ? s : { ...s, clock: stopped(Math.min(t, paused(s.clock, now).at)) };
      case "again": return { ...s, clock: started(stopped(0), now) };
      case "end": return { ...s, clock: stopped(totalOf(s.exp)) };
      case "moment": return Number.isFinite(value) ? { ...s, clock: stopped((Math.min(100, Math.max(0, value)) / 100) * totalOf(s.exp)) } : s;
      // Another experiment waits to be started: first the class guesses.
      case "exp": { const next = fields.put(s, action, value); return next === s ? s : { ...next, clock: stopped(0) }; }
      case "amount": return fields.put(s, action, value);
      default: return s;
    }
  },
  controls(s, w) {
    const t = timeOf(s, serverNow());
    const over = t >= totalOf(s.exp);
    return [
      over ? { id: "again", type: "button", label: w("again"), icon: PiArrowCounterClockwiseBold, main: true } : runButton(w, s.clock.since !== null),
      { id: "end", type: "button", label: w("end"), icon: PiFastForwardBold, disabled: over },
      ...fields.controls(s, w, ["exp", "amount"], { exp: (id) => pick(texts[id][0], w.site ?? w.lang) }),
      { id: "moment", type: "step", label: w("moment"), value: Math.round((t / totalOf(s.exp)) * 100), min: 0, max: 100, step: 1 },
    ];
  },
};

const [WIDE, TALL, TABLE] = [452, 360, 302];
const X = 226;
const Y = 322;
const sizes = { beaker: { w: 158, h: 168 }, flask: { w: 178, h: 186 }, cylinder: { w: 66, h: 158 } };

function Smoke({ x, y, t, color = "#ffffff", count = 9, wide = 30, high = 130, opacity = 0.6 }) {
  return Array.from({ length: count }, (_, n) => { const way = (t * 0.35 + pseudo(n, 5)) % 1; return <circle key={n} cx={x + Math.sin(way * 5 + n) * wide * way + (pseudo(n, 6) - 0.5) * wide * 0.6} cy={y - way * high} r={6 + way * 17} fill={color} opacity={opacity * (1 - way) * Math.min(1, way * 5)} />; });
}
// A tube tipped over the vessel; x, y: its mouth.
function Pouring({ x, y, to, p, t, color }) {
  const turn = -62 - 52 * ease(along(t, 0, 0.9));
  const gone = along(t, START, START + 0.8);
  if (gone >= 1) return null;
  const flows = p > 0.02 && p < 0.99;
  return (
    <g opacity={1 - gone}>
      {flows && <path d={`M${x - 2} ${y}q-7 3 -7 16V${to}`} fill="none" stroke={mixed(color, "#1e3a8a", 0.12)} strokeWidth="7" strokeLinecap="round" opacity=".85" />}
      {flows && [0, 1].map((n) => { const way = (t * 1.6 + n / 2) % 1; return <ellipse key={n} cx={x - 9} cy={to} rx={6 + way * 34} ry={2 + way * 6} fill="none" stroke="#fff" strokeWidth="2" opacity={1 - way} />; })}
      <g transform={`translate(${x + gone * 50} ${y - gone * 20}) rotate(${turn})`}>
        <path d={`M-20 8H${-20 + 40 * (0.2 + 0.7 * (1 - p))}V96q-4 15 -18 15T-20 92Z`} fill={color} stroke={mixed(color, "#1e3a8a", 0.25)} strokeWidth="1" opacity={1 - p * 0.75} />
        <path d="M-20 2V92a20 20 0 0 0 40 0V2" fill="none" stroke="#7b93ad" strokeWidth="3" strokeLinecap="round" /><ellipse cx="0" cy="2" rx="24" ry="4" fill="none" stroke="#7b93ad" strokeWidth="2.5" />
      </g>
    </g>
  );
}
function Powder({ x, y, to, floor, t, p, r, color }) {
  const gone = along(t, START, START + 0.7);
  return (
    <>
      {p > 0 && Array.from({ length: 34 }, (_, n) => { const from = 0.7 + pseudo(n) * 1.7; const way = (t - from) / 0.5; return way > 0 && way < 1 && <rect key={n} x={x - 7 + (pseudo(n, 2) - 0.5) * 20 * way} y={y + (to - y) * way * way} width="4.5" height="4.5" rx="1.2" fill={color} stroke="#cbd5e1" strokeWidth=".7" />; })}
      {p > 0.15 && r < 0.8 && Array.from({ length: 30 }, (_, n) => pseudo(n, 9) < p * 1.1 - r * 1.3 && <circle key={n} cx={x - 8 + (pseudo(n, 3) - 0.5) * 92} cy={floor - 4 - pseudo(n, 4) * 8} r="4" fill={color} stroke="#cbd5e1" strokeWidth=".8" />)}
      {gone < 1 && <g opacity={1 - gone} transform={`translate(${x + 6} ${y}) rotate(${-8 - 26 * ease(along(t, 0.2, 1))})`}><path d="M10 -2L150 -12v8L10 6Z" fill="#94a3b8" stroke="#64748b" strokeWidth="1.5" /><ellipse cx="4" cy="1" rx="24" ry="8" fill="#cbd5e1" stroke="#64748b" strokeWidth="2" />{p < 0.97 && <ellipse cx="2" cy={-4} rx={20 * (1 - p * 0.8)} ry={9 * (1 - p)} fill={color} stroke="#cbd5e1" />}</g>}
    </>
  );
}
const chunks = [[-44, -2, 15], [-15, -3, 17], [18, -2, 15], [46, -2, 13], [-28, -25, 13], [5, -26, 14], [32, -23, 12]];
function Solid({ kind, x, y, r, shrink = 0, drop, strong }) {
  const fall = (1 - drop) * (1 - drop) * -230;
  if (kind === "zinc" || kind === "marble") {
    const [face, edge, shine] = kind === "zinc" ? ["#94a3b8", "#475569", "#e2e8f0"] : ["#f1efec", "#a8a29e", "#ffffff"];
    return <g transform={`translate(0 ${fall})`}>{chunks.slice(0, Math.round(3.5 * strong + 1)).map(([dx, dy, size], n) => { const k = size * (1 - shrink * r); return <g key={n} transform={`translate(${x + dx * (1 - shrink * r * 0.25)} ${y - 4 - k * 0.72 + dy * (1 - shrink * r)}) rotate(${n * 37})`}><path d={`M${-k} ${k * 0.2}L${-k * 0.5} ${-k * 0.8}L${k * 0.45} ${-k * 0.75}L${k} ${k * 0.1}L${k * 0.5} ${k * 0.8}L${-k * 0.55} ${k * 0.75}Z`} fill={face} stroke={edge} strokeWidth="1.8" strokeLinejoin="round" /><path d={`M${-k * 0.5} ${-k * 0.45}L${k * 0.25} ${-k * 0.5}`} stroke={shine} strokeWidth="3" strokeLinecap="round" /></g>; })}</g>;
  }
  if (kind === "nail") {
    const coat = Math.min(1, r * 1.3);
    return (
      <g transform={`translate(${x - 44} ${y - 12 + fall}) rotate(24)`}>
        <path d="M-4.500 -150H4.500V-8L0 4L-4.500 -8Z" fill="#8a98a8" stroke="#475569" strokeWidth="1.5" /><rect x="-12" y="-157" width="24" height="8" rx="2.500" fill="#8a98a8" stroke="#475569" strokeWidth="1.5" /><path d="M-1.500 -146V-14" stroke="#e2e8f0" strokeWidth="2" />
        <g opacity={coat}><path d={`M-${4.5 + coat * 2.5} -94q${4.5 + coat * 2.5} -7 ${9 + coat * 5} 0V-8L0 ${5 + coat * 2}L-${4.5 + coat * 2.5} -8Z`} fill="#b4532a" />{Array.from({ length: 34 }, (_, n) => <circle key={n} cx={(pseudo(n) - 0.5) * (12 + coat * 6)} cy={-92 + n * 2.7} r={2 + pseudo(n, 2) * 2.4 * coat} fill={["#c2652a", "#a34722", "#d98a55"][n % 3]} />)}</g>
      </g>
    );
  }
  // A copper coil; silver needles grow on it.
  return (
    <g transform={`translate(${x} ${fall})`}>
      <path d={`M0 ${y - 190}V${y - 104}`} stroke="#b45309" strokeWidth="5" strokeLinecap="round" />{[0, 1, 2, 3, 4, 5, 6].map((n) => <ellipse key={n} cx="0" cy={y - 98 + n * 14} rx="23" ry="6" fill="none" stroke={n % 2 ? "#b45309" : "#d07a3d"} strokeWidth="5" />)}
      {r > 0 && Array.from({ length: 130 }, (_, n) => { const turn = pseudo(n) * Math.PI * 2; const long = (5 + pseudo(n, 2) * 25) * Math.min(1, r * 1.5 * (0.5 + pseudo(n, 3))) * (0.7 + strong * 0.3); const [cx, cy] = [(pseudo(n, 4) - 0.5) * 50, y - 104 + pseudo(n, 5) * 94]; return <path key={n} d={`M${cx.toFixed(1)} ${cy.toFixed(1)}l${(Math.cos(turn) * long).toFixed(1)} ${(Math.sin(turn) * long * 0.8).toFixed(1)}`} stroke={n % 3 ? "#e2e8f0" : "#94a3b8"} strokeWidth="2.2" strokeLinecap="round" />; })}
    </g>
  );
}
// A solid that forms in the liquid: first a cloud, then flakes that sink to a layer.
function Settling({ x, floor, line, half, r, t, color, strong, slow }) {
  if (r <= 0) return null;
  const cloud = Math.min(1, r * 5) * (1 - along(r, slow ? 0.8 : 0.45, slow ? 1.4 : 1) * 0.85);
  const bed = ease(along(r, slow ? 0.5 : 0.25, 1)) * (slow ? 9 : 26) * strong;
  const edge = mixed(color, "#64748b", 0.3);
  return (
    <>
      {Array.from({ length: 13 }, (_, n) => { const size = 15 + pseudo(n) * 17; return <ellipse key={n} cx={x + (pseudo(n, 2) - 0.5) * 2 * (half - size - 4) + Math.sin(t * 0.9 + n) * 5} cy={Math.min(floor - size * 0.7 - 2, line + size * 0.7 + 4 + pseudo(n, 3) * (floor - line) * (0.35 + 0.65 * Math.min(1, r * 3)))} rx={size} ry={size * 0.65} fill={color} opacity={cloud * 0.75} />; })}
      {r < 1 && Array.from({ length: 40 }, (_, n) => { const way = (t * (0.16 + pseudo(n) * 0.14) + pseudo(n, 2)) % 1; return <circle key={n} cx={x + (pseudo(n, 3) - 0.5) * 2 * (half - 8) + Math.sin(way * 9 + n) * 4} cy={line + 6 + (floor - line - 12) * way} r={1.8 + pseudo(n, 4) * 2.4} fill={color} stroke={edge} strokeWidth=".8" opacity={Math.min(1, r * 4)} />; })}
      {bed > 1 && <path d={`M${x - half + 2} ${floor - 10}V${floor - bed}${Array.from({ length: 8 }, (_, n) => `q${(half - 2) / 8} ${n % 2 ? 7 : -7} ${(half - 2) / 4} 0`).join("")}V${floor - 10}q0 8 -12 8H${x - half + 14}q-12 0 -12 -8Z`} fill={color} stroke={edge} strokeWidth="1.6" />}
    </>
  );
}
function Meter({ temp, number, w, to }) {
  return (
    <g>
      <path d={`M62 ${Y - 52}V${Y - 200}Q62 ${Y - 244} ${to.x - 60} ${Y - 244}H${to.x - 8}Q${to.x} ${Y - 244} ${to.x} ${Y - 232}V${to.y}`} fill="none" stroke="#475569" strokeWidth="2.5" />
      <path d={`M${to.x} ${to.y - 96}V${to.y}`} stroke="#94a3b8" strokeWidth="6" strokeLinecap="round" /><path d={`M${to.x - 1} ${to.y - 96}V${to.y - 4}`} stroke="#e2e8f0" strokeWidth="2" />
      <Shade x={62} y={Y + 1} rx={56} /><rect x="12" y={Y - 62} width="100" height="62" rx="10" fill="#334155" /><rect x="19" y={Y - 55} width="86" height="34" rx="5" fill="#d9f2dc" />
      <T x="62" y={Y - 31} size="l" color="#14532d">{`${number(temp)} °C`}</T><T x="62" y={Y - 7} size="s" color="#e2e8f0">{w("temp")}</T>
    </g>
  );
}

function General({ one, at, t, number, w }) {
  const { r, pour, strong, lively, temp } = at;
  const { w: wide, h: high } = sizes[one.vessel];
  const poured = one.add.how === "pour" ? pour * 30 * (one.vessel === "cylinder" ? 0.4 : 1) : 0;
  const level = one.level + poured + (one.add.how === "piece" ? 7 * Math.min(1, pour * 2) : 0);
  const surface = Y - level;
  const colour = one.sudden ? mixed(...one.liquid, along(r, 0.55, 0.8)) : one.settle ? colourAt([[0, one.liquid[0]], [0.25, one.slow ? one.liquid[1] : mixed(one.liquid[0], one.settle, 0.55)], [1, one.liquid[1]]], r) : mixed(...one.liquid, r);
  const half = one.vessel === "flask" ? wide / 2 - ((wide - 46) / 2) * (level / (high * 0.68)) : wide / 2;
  const drop = one.add.how === "piece" ? Math.min(1, pour * 2.2) : 1;
  const Vessel = { beaker: Beaker, flask: Flask, cylinder: Tube }[one.vessel];
  const top = Y - high;
  const foam = (one.foam ?? 0) * strong * (r < 0.25 ? ease(r * 4) : 1 - along(r, 0.35, 1) * 0.85);
  const rush = one.eruption ? ease(Math.min(1, r * 2.2)) * strong : 0;
  const room = high - level;
  return (
    <>
      <Vessel x={X} y={Y} w={wide} h={high} level={level} fill={colour} opacity={(one.settle || one.chain) && r > 0 ? 0.94 : 0.85} flat={one.vessel === "cylinder" || undefined}>
        {one.solid && <Solid kind={one.solid} x={X} y={Y} r={r} shrink={one.shrink} drop={drop} strong={strong} />}
        {one.settle && <Settling x={X} floor={Y} line={surface} half={half} r={r} t={t} color={one.settle} strong={strong} slow={one.slow} />}
        {one.chain && r > 0 && r < 1 && [0, 1, 2, 3, 4].map((n) => <ellipse key={n} cx={X + (n - 2) * 24 + Math.sin(t + n) * 8} cy={surface + 14 + n * 3 + r * 22} rx={20 + r * 16} ry={10 + r * 14} fill={one.liquid[1]} opacity={0.55 * (1 - r)} />)}
        {one.bubbles && lively > 0 && <Bubbles x={X} half={one.solid ? 54 : half * 0.86} low={Y - 12} high={surface + 3} count={one.bubbles * lively * strong} t={t} color={mixed("#ffffff", "#7fa8c9", 0.25)} />}
        {one.add.how === "blow" && t > 0.6 && r < 1 && <Bubbles x={X + 10} half={13} low={Y - 20} high={surface + 3} count={12 * strong} t={t} r={6} speed={0.8} color="#8fb4d1" />}
        {foam > 2 && <Foam x={X} half={Math.max(24, half - 12 - (one.vessel === "flask" ? foam * 0.28 : 0))} y={surface + 3} high={foam} t={t} />}
        {rush > 0 && <><rect x={X - 31} y={surface - room * Math.min(1, rush * 1.5)} width="62" height={room * Math.min(1, rush * 1.5) + 4} fill="#fdf0cf" /><Foam x={X} half={25} y={surface + 3} high={room * Math.min(1, rush * 1.5)} t={t} color="#fffaf0" edge="#e9cf9a" /></>}
      </Vessel>
      {one.add.how !== "blow" && <Meter temp={temp} number={number} w={w} to={{ x: X - (one.vessel === "cylinder" ? 16 : one.vessel === "flask" ? 10 : 58), y: one.vessel === "cylinder" ? Y - 14 : Y - 30 }} />}
      {rush > 0.55 && (() => {
        const over = ease((rush - 0.55) / 0.45);
        return (
          <>
            <Foam x={X} half={33} over={8 * over} y={top + 6} high={12 + 36 * over} t={t} color="#fffaf0" edge="#e9cf9a" />
            {[1, -1].map((side) => Array.from({ length: Math.round(15 * over) }, (_, n) => <circle key={`${side}${n}`} cx={X + side * (41 + pseudo(n, side + 3) * 11)} cy={top + 6 + n * 10.5} r={8 + pseudo(n, 7) * 4} fill="#fffaf0" stroke="#e9cf9a" strokeWidth=".9" />))}
            {over > 0.7 && <Foam x={X} half={70 + 34 * (over - 0.7) * 3 * strong} y={Y + 10} high={16} t={t} color="#fffaf0" edge="#e9cf9a" />}
            {temp > 40 && r < 1 && <Smoke x={X} y={top - 40} t={t} count={6} opacity={0.5} high={60} />}
          </>
        );
      })()}
      {one.add.how === "pour" && <Pouring x={X + 26} y={top - 28} to={surface} p={pour} t={t} color={one.add.color} />}
      {one.add.how === "powder" && <Powder x={X + 10} y={top - 26} to={surface} floor={Y} t={t} p={pour} r={r} color={one.add.color} />}
      {one.add.how === "drops" && r < 0.75 && <><Dropper x={X} y={top - 8} fill={one.add.color} />{pour > 0 && <Drops x={X} y={top - 6} to={surface} t={t} color={one.add.color} rate={1.3} />}</>}
      {one.add.how === "blow" && <><path d={`M${WIDE} ${top - 44}H${X + 24}Q${X + 10} ${top - 44} ${X + 10} ${top - 28}V${Y - 16}`} fill="none" stroke="#7b93ad" strokeWidth="10" strokeLinejoin="round" /><path d={`M${WIDE} ${top - 44}H${X + 24}Q${X + 10} ${top - 44} ${X + 10} ${top - 28}V${Y - 16}`} fill="none" stroke="#eef6fb" strokeWidth="5" strokeLinejoin="round" /><T x={X + 120} y={top - 58} size="l">← CO₂</T></>}
    </>
  );
}
const Magnesium = ({ t, at: { r, strong }, id }) => {
  const burning = r > 0 && r < 0.96;
  const long = 130 + 20 * strong;
  const front = 300 - long + long * 0.92 * r;
  const lineY = (x) => 176 - (x - 150) * 0.12 + Math.sin(x / 14) * 4;
  const ribbon = (from, to) => Array.from({ length: Math.max(2, Math.round((to - from) / 5)) }, (_, n, all = Math.max(2, Math.round((to - from) / 5))) => { const x = from + ((to - from) * n) / (all - 1); return `${n ? "L" : "M"}${x.toFixed(1)} ${lineY(x).toFixed(1)}`; }).join("");
  const glow = burning ? 0.85 + Math.sin(t * 31) * 0.08 + Math.sin(t * 17) * 0.07 : 0;
  return (
    <>
      <defs><radialGradient id={id("g")}><stop offset="0" stopColor="#fff" /><stop offset=".3" stopColor="#fff" stopOpacity=".9" /><stop offset=".6" stopColor="#dbeafe" stopOpacity=".4" /><stop offset="1" stopColor="#dbeafe" stopOpacity="0" /></radialGradient></defs>
      <Shade x={156} y={Y + 2} rx={40} />{burning && <rect width={WIDE} height={TALL} rx="14" fill="#0b1226" opacity={0.62 * glow} />}
      <Burner x={300 - long + 4} y={Y} size={r > 0.15 ? 0.1 : 70} t={t} on={r < 0.15} />
      <ellipse cx={240} cy={Y - 3} rx="74" ry="9" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2.5" /><path d={`M166 ${Y - 3}q10 16 74 16t74 -16`} fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2.5" />
      {r > 0.2 && Array.from({ length: Math.round(46 * r * strong) }, (_, n) => <circle key={n} cx={240 + (pseudo(n) - 0.5) * 90 * (1 - pseudo(n, 3) * 0.6)} cy={Y - 5 - pseudo(n, 3) * 9} r="4" fill="#fff" stroke="#cbd5e1" strokeWidth=".8" />)}
      <path d={ribbon(Math.max(300 - long, front), 312)} fill="none" stroke="#64748b" strokeWidth="8" /><path d={ribbon(Math.max(300 - long, front), 312)} fill="none" stroke="#e2e8f0" strokeWidth="3.5" />
      <path d="M306 150L440 112M306 158L440 136" stroke="#475569" strokeWidth="7" strokeLinecap="round" /><circle cx="404" cy="132" r="5" fill="#cbd5e1" />
      {r > 0 && <path d={ribbon(300 - long, front)} fill="none" stroke="#fff" strokeWidth="6" strokeDasharray="5 4" opacity={r > 0.9 ? 1 - (r - 0.9) * 8 : 0.8} />}
      {burning && <><Smoke x={front} y={lineY(front) - 20} t={t} high={150} count={12} /><circle cx={front} cy={lineY(front)} r={150 * glow} fill={`url(#${id("g")})`} />{Array.from({ length: 12 }, (_, n) => { const turn = n * 0.52 + Math.sin(t * 20 + n) * 0.1; const far = 36 + pseudo(Math.floor(t * 14) + n) * 42; return <path key={n} d={`M${front + Math.cos(turn) * 12} ${lineY(front) + Math.sin(turn) * 12}L${front + Math.cos(turn) * far} ${lineY(front) + Math.sin(turn) * far}`} stroke="#fff" strokeWidth="3" strokeLinecap="round" />; })}</>}
    </>
  );
};
const Sodium = ({ t, at: { r, pour, strong } }) => {
  const [w, h, level] = [330, 104, 70];
  const surface = Y - level;
  const place = (time) => { const a = time * 1.9; return [X + Math.sin(a) * 118 + Math.sin(a * 2.7) * 22, surface - 1 + Math.cos(a * 1.35) * 12]; };
  const ball = 15 * Math.cbrt(Math.max(0, 1 - r * 1.06)) * (0.75 + strong * 0.25);
  const [x, y] = r > 0 ? place(t - START) : [X, surface - (1 - Math.min(1, pour * 1.3)) ** 2 * 190];
  const pink = mixed("#dff1fb", "#ef6ab0", ease(r) * (0.6 + 0.35 * strong));
  return (
    <>
      <Beaker x={X} y={Y} w={w} h={h} level={level} fill={pink} marks={false}>
        {r > 0 && Array.from({ length: 22 }, (_, n) => { const when = t - START - n * 0.09; if (when < 0) return null; const [a, b] = place(when); return <ellipse key={n} cx={a} cy={b + 4 + n * 1.3} rx={9 + n * 1.5} ry={4 + n * 0.7} fill="#ec4899" opacity={(0.4 - n * 0.017) * (r < 1 ? 1 : 0)} />; })}
        {r > 0 && r < 0.95 && Array.from({ length: 11 }, (_, n) => { const way = (t * 2.2 + pseudo(n)) % 1; return <circle key={n} cx={x + Math.cos(n * 1.7) * (6 + way * 18)} cy={y - 2 - Math.abs(Math.sin(n * 1.7)) * 13 * way} r={3 * (1 - way * 0.5)} fill="#fff" stroke="#94a3b8" strokeWidth=".8" opacity={1 - way * 0.7} />; })}
        {ball > 1 && <><circle cx={x} cy={y - ball * 0.55} r={ball} fill="#b6bfca" stroke="#64748b" strokeWidth="1.6" /><circle cx={x - ball * 0.3} cy={y - ball * 0.9} r={ball * 0.3} fill="#fff" opacity=".85" /></>}
        {r > 0.25 && r < 0.93 && <Flame x={x} y={y - ball * 0.9} size={34 + strong * 12} t={t} colors={["#f59e0b", "#fcd34d", "#fffbeb"]} />}
        {r > 0.93 && r < 1 && Array.from({ length: 12 }, (_, n) => <path key={n} d={`M${x} ${y}l${Math.cos(n * 0.55) * (r - 0.9) * 600} ${-Math.abs(Math.sin(n * 0.55)) * (r - 0.9) * 600}`} stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" strokeDasharray="6 9" />)}
      </Beaker>
      {r > 0 && r < 1 && <Smoke x={x} y={y - 40} t={t} count={7} high={110} opacity={0.55} />}
      {pour < 1 && r === 0 && <path d={`M${x - 5} ${y - 20}L${x + 60} ${y - 180}M${x + 6} ${y - 16}L${x + 84} ${y - 172}`} stroke="#64748b" strokeWidth="5" strokeLinecap="round" opacity={1 - along(pour, 0.7, 1)} />}
    </>
  );
};
const Ironsulphur = ({ t, at: { r, strong }, id }) => {
  const [floor, high] = [232, 62 + 12 * strong];
  const front = r * 1.1;
  return (
    <>
      <defs><radialGradient id={id("h")}><stop offset="0" stopColor="#fb923c" stopOpacity=".7" /><stop offset="1" stopColor="#fb923c" stopOpacity="0" /></radialGradient></defs>
      <path d={`M344 ${Y}V40M344 130H262`} stroke="#64748b" strokeWidth="9" strokeLinecap="round" /><path d={`M288 ${Y - 4}h112v8h-112z`} fill="#475569" /><Shade x={344} y={Y + 5} rx={64} /><rect x="252" y="118" width="26" height="24" rx="5" fill="#475569" />
      <Burner x={X} y={Y} size={r > 0.35 ? 0 : 52} t={t} on={r < 0.35} />
      {r > 0 && r < 1 && <circle cx={X} cy={floor - high * Math.min(1, front)} r="66" fill={`url(#${id("h")})`} opacity={0.8 + Math.sin(t * 9) * 0.15} />}
      <Tube x={X} y={floor} w={54} h={180}>
        {Array.from({ length: 190 }, (_, n) => {
          const up = pseudo(n, 2);
          const wide = up * high < 18 ? Math.sqrt(Math.max(0, 27 ** 2 - (27 - up * high - 4) ** 2)) - 4 : 22;
          const since = front - up; // the glow goes upwards
          const own = n % 2 ? "#64748b" : "#eab308";
          const fill = r <= 0 || since < 0 ? own : since < 0.22 ? mixed("#fff3b0", "#f97316", since / 0.22) : mixed("#dc2626", "#23262d", along(since, 0.22, 0.5));
          return <circle key={n} cx={X + (pseudo(n) - 0.5) * 2 * Math.max(2, wide)} cy={floor - 5 - up * high} r="4.600" fill={r >= 1 ? "#2b2f37" : fill} />;
        })}
      </Tube>
      {r > 0.05 && r < 1 && <Smoke x={X} y={60} t={t} color="#fef9c3" count={6} high={54} wide={18} />}
    </>
  );
};
const Rust = ({ at: { r }, w }) => [["wet", 92], ["airless", 226], ["dry", 360]].map(([name, x]) => (
  <g key={name}>
    <Shade x={x} y={Y + 2} rx={40} />
    <Tube x={x} y={Y - 2} w={62} h={212} level={name === "wet" ? 76 : name === "airless" ? 138 : 0} fill={name === "wet" ? mixed("#cfe9f8", "#e7c9a0", r * 0.8) : "#cfe9f8"} flat>
      {name === "airless" && <><rect x={x - 30} y={Y - 166} width="60" height="28" fill="#f5d565" opacity=".9" /><T x={x} y={Y - 147} size="s">{w("oil")}</T></>}
      {name === "dry" && Array.from({ length: 22 }, (_, n) => <circle key={n} cx={x - 24 + (n % 7) * 8} cy={Y - 9 - Math.floor(n / 7) * 7} r="4.500" fill="#fff" stroke="#94a3b8" />)}
      <g transform={`translate(${x - 6} ${Y - (name === "dry" ? 32 : 12)}) rotate(7)`}>
        <path d="M-5 -112H5V-10L0 2L-5 -10Z" fill={name === "wet" ? mixed("#8a98a8", "#a04a14", r) : "#8a98a8"} stroke="#475569" strokeWidth="1.5" /><rect x="-13" y="-120" width="26" height="9" rx="2.500" fill={name === "wet" ? mixed("#8a98a8", "#8a3f12", r) : "#8a98a8"} stroke="#475569" strokeWidth="1.5" />
        {name === "wet" && Array.from({ length: 60 }, (_, n) => pseudo(n, 8) < r * 1.1 && <circle key={n} cx={(pseudo(n) - 0.5) * 15} cy={-118 + pseudo(n, 2) * 112} r={2 + pseudo(n, 3) * 3.4 * r} fill={["#b45309", "#92400e", "#d97706"][n % 3]} />)}
      </g>
    </Tube>
    {name !== "wet" && <path d={`M${x - 25} ${Y - 226}h50l-5 26h-40z`} fill="#c08552" stroke="#8a5a2b" strokeWidth="2" />}
    <T x={x} y={Y + 20} halo>{w(name)}</T>
  </g>
));

const tints = { H: "#e2e8f0", O: "#fca5a5", N: "#93c5fd", C: "#cbd5e1", Cl: "#86efac", Na: "#c4b5fd", Ag: "#e2e8f0", Cu: "#fdba74", Fe: "#fbbf77", Zn: "#cbd5e1", Ca: "#fde68a", S: "#fde047", I: "#d8b4fe", Mg: "#d9f99d" };
// The kinds of particles before and after. What falls out of the solution lies at the bottom.
function Particles({ one, r, t, w, lang }) {
  const shown = ease(along(r, 0.2, 0.7));
  const side = (list, opacity, name) => {
    const size = (text) => Math.max(17, chem(text).length * 4.3 + 5) * 2;
    const long = (many) => many.reduce((sum, text) => sum + size(text), 0);
    const all = one.scene || long(list) * 2 > 290 ? list : [...list, ...list];
    const gap = (332 - long(all)) / (all.length + 1);
    return (
      <g opacity={opacity}>
        {all.map((text, n) => {
          const falls = text === one.falls && name === "after";
          const wide = size(text) / 2;
          const x = 4 + long(all.slice(0, n)) + gap * (n + 1) + wide + Math.sin(t * 0.8 + n * 2.1) * (falls ? 0 : Math.min(6, gap * 0.45));
          const y = falls ? 80 : 62 + Math.sin(t * 1.1 + n * 1.9) * 8 + (n % 2 ? 12 : -10);
          return <g key={`${n}${text}`}><rect x={x - wide} y={y - 16} width={wide * 2} height="32" rx="16" fill={tints[text.match(/^[A-Z][a-z]?/)[0]]} stroke="#475569" strokeWidth="1.5" /><T x={x} y={y + 5} color="#0f172a">{chem(text)}</T></g>;
        })}
      </g>
    );
  };
  return (
    <Pic width={340} height={104} label={w("particles", { text: (shown > 0.5 ? one.after : one.before).map((text) => chem(text, lang)).join(", ") })}>
      <rect width="340" height="104" rx="14" fill="#f1f7fd" />
      {one.chain && <><path d={`M14 62${"q14 -44 26 0t26 0".repeat(6)}`} fill="none" stroke="#c9a86a" strokeWidth="7" strokeLinecap="round" /><T x="330" y="97" size="s" anchor="end" soft>{w("starchName")}</T></>}
      {one.chain ? [0, 1, 2, 3].map((n) => { const [x, y] = [48 + n * 78, mixedY(shown, n, t)]; return <g key={n}><rect x={x - 17} y={y - 13} width="34" height="26" rx="13" fill="#a855f7" stroke="#581c87" strokeWidth="1.5" /><T x={x} y={y + 5} color="#fff">I₂</T></g>; }) : <>{shown < 0.5 ? side(one.before, 1 - shown * 2, "before") : side(one.after, shown * 2 - 1, "after")}</>}
      <T x="12" y="17" anchor="start" size="s" soft>{w(shown > 0.5 ? "after" : "before")}</T>
    </Pic>
  );
}
const mixedY = (shown, n, t) => 20 + n % 2 * 3 + shown * 42 + Math.sin(t * 1.4 + n) * 3 * (1 - shown);

export default function Reactions() {
  const tool = useTool(def);
  const { state: s, act, w, lang } = tool;
  const number = useNumber(tool);
  const id = useIds();
  const t = timeOf(s, serverNow());
  const one = experiments[s.exp];
  const at = stageAt(s.exp, t, s.amount);
  const total = totalOf(s.exp);
  useRedraw(s.clock.since !== null && t < total);
  const tell = (pair) => pick(pair, lang);
  const [name, ...told] = texts[s.exp].map(tell);
  const known = at.part === 2;
  return (
    <Lab tool={tool} drag={{ x: "moment" }} without={["exp"]} more={["moment"]} note={w("note")}
      top={<Strip current={s.exp} className="lab-sc-list lab-ch-list" role="group" aria-label={w("exp")}>{ids.map((one2) => <button key={one2} type="button" aria-pressed={one2 === s.exp} onClick={() => act("exp", one2)}><i style={{ background: experiments[one2].swatch }} />{tell(texts[one2][0])}</button>)}</Strip>}>
      <Say head={name}>{told[at.part]}</Say>
      <Pics side="21rem">
        <Pic width={WIDE} height={TALL} label={w("scene", { name })}>
          <Bench width={WIDE} height={TALL} top={TABLE} />
          {one.scene === "magnesium" ? <Magnesium t={t} at={at} id={id} /> : one.scene === "sodium" ? <Sodium t={t} at={at} /> : one.scene === "ironsulphur" ? <Ironsulphur t={t} at={at} id={id} /> : one.scene === "rust" ? <Rust at={at} w={w} /> : <General one={one} at={at} t={t} number={number} w={w} />}
          {one.scene === "rust" && <T x={X} y="44" size="l">{w("day", { n: 1 + Math.floor(at.r * 9) })}</T>}
          <g className="lab-ch-time"><rect x="20" y={TALL - 9} width={WIDE - 40} height="5" rx="2.500" fill="#fff" opacity=".6" /><rect x="20" y={TALL - 9} width={((WIDE - 40) * t) / total} height="5" rx="2.500" fill="rgb(var(--brand-600))" /></g>
        </Pic>
        <div className="lab-ch-side lab-ch-run">
          <Equation lang={lang}>{one.special ? w("complexEq") : `${one.eq[0]} → ${known ? one.eq[1] : "?"}`}</Equation>
          <Particles one={one} r={at.r} t={t} w={w} lang={lang} />
          <ol className="lab-ch-steps">{told.map((text, n) => <li key={text} data-on={n <= at.part || undefined}>{n <= at.part ? text : "…"}</li>)}</ol>
          <ul className="lab-ch-signs">
            <li data-main>{w(one.kind)}{one.catalyst ? ` · ${w("catalyst", { name: one.catalyst })}` : ""}</li>
            {known && one.signs.map((sign) => { const Icon = signIcons[sign]; return <li key={sign}><Icon aria-hidden="true" />{w(sign)}</li>; })}
          </ul>
          <p className="lab-ch-warn"><PiWarningBold aria-hidden="true" />{w("sim")}</p>
        </div>
      </Pics>
    </Lab>
  );
}
