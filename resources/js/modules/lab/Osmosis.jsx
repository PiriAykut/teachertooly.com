/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useEffect, useReducer, useRef } from "react";
import { PiArrowCounterClockwiseBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas, stillness, useFrame } from "../kit/ui";
import useTool from "../kit/useTool";
import { blend, chance, fraction } from "./biology.logic";
import { Ball, Fade, Plot, Scene, Word } from "./biologyParts";
import { burstAt, INSIDE, PORE, PORES, release, settled, sides, solution, TANK, volumeAt, wander } from "./osmosis.logic";
import { clamp, elapsed, goodClock, oneOf, range, settings, started, stopped, within } from "./science.logic";
import { Arrow, Facts, Lab } from "./scienceParts";

const words = {
  mode: ["Deney", "Experiment"], diffusion: ["Difüzyon", "Diffusion"], animal: ["Alyuvar", "Red Blood Cell"], plant: ["Bitki Hücresi", "Plant Cell"],
  out: ["Dışarıdaki Tuz (%)", "Salt Outside (%)"], place: ["Ortam", "Surroundings"], pure: ["Saf Su", "Pure Water"], same: ["Hücreyle Aynı", "Same As The Cell"], salty: ["Tuzlu Su", "Salt Water"], sea: ["Deniz Suyu", "Sea Water"], fresh: ["Yeni Hücre", "New Cell"],
  small: ["Küçük Tanecik", "Small Particles"], big: ["Büyük Tanecik", "Big Particles"], warm: ["Sıcaklık (°C)", "Temperature (°C)"], again: ["Yeniden Bırak", "Release Again"], left: ["Sol Taraf", "Left Side"], right: ["Sağ Taraf", "Right Side"],
  mixing: ["Yayılıyor", "Spreading"], mixingText: ["Küçük tanecikler çok olan yerden az olan yere geçer. Büyükler zardaki deliklere sığmaz.", "Small particles move from where there are many to where there are few. Big ones do not fit through the pores."],
  even: ["Denge", "Equilibrium"], evenText: ["İki tarafta yaklaşık aynı sayıda küçük tanecik var. Hareket sürer ama sayılar artık pek değişmez.", "Both sides have about the same number of small particles. They keep moving, but the numbers hardly change."],
  hypo: ["Hipotonik Ortam", "Hypotonic Surroundings"], iso: ["İzotonik Ortam", "Isotonic Surroundings"], hyper: ["Hipertonik Ortam", "Hypertonic Surroundings"],
  hypoanimal: ["Dışarısı hücreden daha seyreltik: su hücreye girer, hücre şişer.", "Outside is more dilute than the cell: water enters and the cell swells."], isoanimal: ["Giren ve çıkan su eşittir, hücrenin biçimi değişmez.", "As much water enters as leaves, so the cell keeps its shape."], hyperanimal: ["Dışarısı hücreden daha derişik: su dışarı çıkar, hücre büzülür.", "Outside is more concentrated than the cell: water leaves and the cell shrinks."],
  hypoplant: ["Su kofula dolar, hücre duvara dayanır ve dik durur (turgor). Duvar patlamayı önler.", "Water fills the vacuole and the cell presses on its wall and stays firm (turgor). The wall keeps it from bursting."], isoplant: ["Giren ve çıkan su eşittir. Hücre gevşektir.", "As much water enters as leaves. The cell is limp."], hyperplant: ["Koful su kaybeder, hücre zarı duvardan ayrılır (plazmoliz). Bitki solar.", "The vacuole loses water and the membrane comes away from the wall (plasmolysis). The plant wilts."],
  burst: ["Hücre Patladı", "The Cell Burst"], burstText: ["Hayvan hücresinin duvarı yoktur. Fazla su girince zar yırtıldı (hemoliz).", "An animal cell has no wall. Too much water came in and the membrane tore (haemolysis)."],
  size: ["Hücrenin Hacmi", "Volume Of The Cell"], flow: ["Net Su Geçişi", "Net Movement Of Water"], inward: ["İçeri", "Inward"], outward: ["Dışarı", "Outward"], none: ["Yok", "None"], inside: ["Hücrenin İçi", "Inside The Cell"], outside: ["Dışarısı", "Outside"], graph: ["Hacim (Normalin %’si)", "Volume (% Of Normal)"], seconds: ["Zaman", "Time"],
  water: ["Su", "Water"], salt: ["Çözünen Madde", "Solute"], wall: ["Duvar", "Cell Wall"], membrane: ["Zar", "Membrane"], vacuole: ["Koful", "Vacuole"], scene: ["{name}: {state}", "{name}: {state}"],
  note: ["Şematik model: tanecikler ölçekli değildir, gerçekte sayıları çok fazladır. Su molekülleri iki yöne de geçer; oklar net geçişi gösterir. Tuz oranları sofra tuzu (NaCl) içindir ve hücre içinin derişimi buna eş değer olarak verilmiştir: alyuvar için yaklaşık %0,9. Bitki hücrelerinde bu değer türden türe değişir. Alyuvar, tuz yaklaşık %0,45’in altına inince patlamaya başlar. Hız öğretim için seçilmiştir. Bitki zarının duvardan ayrılması yavaş ve düzensiz olabilir.", "Schematic model: particles are not to scale and really far more numerous. Water molecules pass both ways; arrows show the net movement. Salt values are for table salt (NaCl), and the concentration inside the cell is given as its equivalent: about 0.9% for a red blood cell. For plant cells it differs between species. Red blood cells begin to burst when salt falls below about 0.45%. The speed is chosen for teaching. A plant cell’s membrane may come away from the wall slowly and unevenly."],
};
const places = { pure: 0, same: INSIDE, salty: 2, sea: 3.5 };
const fields = settings({ mode: oneOf("diffusion", "animal", "plant"), out: range(0, 4, 0.1), small: range(0, 90, 10), big: range(0, 20, 2), warm: range(5, 80, 5) });
const volumeNow = (s, now) => volumeAt(s.mode, s.out, s.from, elapsed(s.clock, now));
const popped = (s, now) => { const at = burstAt(s.mode, s.out, s.from); return at !== null && elapsed(s.clock, now) >= at; };
export const def = {
  id: "osmosis",
  words,
  initial: () => ({ mode: "animal", out: 2, small: 60, big: 8, warm: 25, round: 0, from: 1, clock: started(stopped(), serverNow()) }),
  check: (s) => (fields.check(s) && Number.isInteger(s.round) && within(s.round, 0, 1e9) && within(s.from, 0.2, 2) && goodClock(s.clock) ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    const anew = { from: 1, clock: started(stopped(), now) };
    const pour = (out) => {
      const next = fields.put(s, "out", out);
      if (next === s) return s;
      return { ...next, ...anew, from: s.mode === "diffusion" || popped(s, now) ? 1 : clamp(volumeNow(s, now), 0.2, 2) };
    };
    switch (action) {
      case "out": return pour(value);
      case "place": return Object.hasOwn(places, value) ? pour(places[value]) : s;
      case "fresh": return { ...s, ...anew };
      case "again": return { ...s, round: (s.round + 1) % 1e6 };
      case "mode": { const next = fields.put(s, action, value); return next === s ? s : { ...next, ...anew }; }
      case "small": case "big": { const next = fields.put(s, action, value); return next === s ? s : { ...next, round: (s.round + 1) % 1e6 }; }
      default: return fields.put(s, action, value);
    }
  },
  controls: (s, w) => (s.mode === "diffusion" ? [
    { id: "again", type: "button", label: w("again"), icon: PiArrowCounterClockwiseBold, main: true }, ...fields.controls(s, w, ["mode", "small", "big", "warm"]),
  ] : [
    { id: "fresh", type: "button", label: w("fresh"), icon: PiArrowCounterClockwiseBold, main: true }, ...fields.controls(s, w, ["mode"]),
    { id: "place", type: "choice", label: w("place"), value: Object.keys(places).find((id) => places[id] === s.out) ?? "", options: Object.keys(places).map((id) => ({ id, label: w(id) })) },
    ...fields.controls(s, w, ["out"]),
  ]),
};

function Tank({ s, w, list, count }) {
  const bar = (x, kind, n, color) => { const all = s[kind] || 1; const high = (count[kind][n] / all) * 196; return <g key={`${kind}${n}`}><rect x={x} y="52" width="30" height="196" rx="8" fill="#eef2f7" /><rect x={x} y={248 - high} width="30" height={high} rx="8" fill={color} /><Word x={x + 15} y={242 - Math.min(high, 180)} size={16} style={{ fontWeight: 800 }} halo>{count[kind][n]}</Word></g>; };
  return (
    <>
      <defs><Fade id="bi-water" from="#eaf7ff" to="#cfeafb" /><Ball id="bi-small" light="#ffc1cf" color="#f43f6e" dark="#b3123e" /><Ball id="bi-big" light="#c8f3d3" color="#37b16a" dark="#176b3b" /></defs>
      <g transform="translate(14 18)">
        <rect x="-5" y="-5" width={TANK.width + 10} height={TANK.height + 10} rx="14" fill="url(#bi-water)" stroke="#5b87a5" strokeWidth="5" />
        {list.map((p, n) => (p.kind === "big" ? <path key={n} d="M-14 0L-7 -12H7L14 0L7 12H-7Z" transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${(n * 47) % 60})`} fill="url(#bi-big)" stroke="#14532d" strokeWidth="1.5" /> : <circle key={n} cx={p.x.toFixed(1)} cy={p.y.toFixed(1)} r={p.r} fill="url(#bi-small)" stroke="#9f1239" strokeWidth="1" />))}
        {[0, ...PORES].map((at, n) => { const [from, to] = [n ? at + PORE : 0, PORES[n] ? PORES[n] - PORE : TANK.height]; return <rect key={n} x={TANK.wall - 6} y={from} width="12" height={to - from} rx="6" fill="#f5b84b" stroke="#96610c" strokeWidth="2.2" />; })}
      </g>
      <Word x="656" y="30" size={13.5}>{`${w("left")} | ${w("right")}`}</Word>
      {bar(588, "small", 0, "#f43f6e")}{bar(622, "small", 1, "#f43f6e")}{bar(660, "big", 0, "#37b16a")}{bar(694, "big", 1, "#37b16a")}
      <circle cx="620" cy="268" r="7" fill="url(#bi-small)" /><path d="M-10 0L-5 -9H5L10 0L5 9H-5Z" transform="translate(693 268)" fill="url(#bi-big)" />
    </>
  );
}

const C = [200, 168];
// An outline of 72 points: round, or with the spikes of a cell that has lost water.
const outline = (r, spikes, wave = 0) => Array.from({ length: 72 }, (_, n) => { const a = (n / 72) * Math.PI * 2; const k = r * (1 + spikes * 0.17 * Math.cos(a * 11) ** 3 + wave * 0.018 * Math.sin(a * 3)); return `${n ? "L" : "M"}${(C[0] + Math.cos(a) * k).toFixed(1)} ${(C[1] + Math.sin(a) * k).toFixed(1)}`; }).join("") + "Z";
function Blood({ size, gone, now }) {
  const r = 78 * Math.cbrt(size) * (size > 1 ? 1 + (size - 1) * 0.12 : 1);
  if (gone !== null) {
    const k = Math.min(1, gone / 1.6);
    return <g>{Array.from({ length: 34 }, (_, n) => { const a = chance(n) * 6.3; const far = (30 + chance(n + 60) * 60) * (1 + k * 1.1); return <circle key={n} cx={C[0] + Math.cos(a) * far} cy={C[1] + Math.sin(a) * far * 0.9} r={3 + chance(n + 9) * 4} fill="#dc2626" opacity={0.75 - k * 0.45} />; })}{[0, 1, 2, 3, 4, 5].map((n) => { const a = n * 1.05 + 0.3; const far = 92 + k * 22; return <path key={n} d="M-34 10Q-12 -14 8 -6T36 6" transform={`translate(${C[0] + Math.cos(a) * far} ${C[1] + Math.sin(a) * far}) rotate(${(a * 180) / Math.PI + 90})`} fill="none" stroke="#b91c1c" strokeWidth="6" strokeLinecap="round" opacity=".85" />; })}</g>;
  }
  const dent = clamp(1.35 - size, 0, 0.5) * 2; // the hollow in the middle goes as it fills
  return <g><path d={outline(r, clamp((0.86 - size) * 3.4, 0, 1), Math.sin(now * 2))} fill="url(#bi-rbc)" stroke="#991b1b" strokeWidth="4" strokeLinejoin="round" /><ellipse cx={C[0]} cy={C[1]} rx={r * 0.46} ry={r * 0.42} fill="url(#bi-dent)" opacity={dent} /><path d={`M${C[0] - r * 0.66} ${C[1] - r * 0.3}Q${C[0] - r * 0.5} ${C[1] - r * 0.66} ${C[0] - r * 0.1} ${C[1] - r * 0.76}`} fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".5" /></g>;
}
function Plant({ size }) {
  const k = Math.sqrt(Math.min(1, size));
  const [half, tall] = [126 * k, 104 * k];
  const soft = 12 + (1 - k) * 150;
  const bulge = size > 1 ? (size - 1) * 130 : 0;
  const box = (a, b, r) => `M${C[0] - a + r} ${C[1] - b}Q${C[0]} ${C[1] - b - bulge} ${C[0] + a - r} ${C[1] - b}Q${C[0] + a} ${C[1] - b} ${C[0] + a} ${C[1] - b + r}Q${C[0] + a + bulge} ${C[1]} ${C[0] + a} ${C[1] + b - r}Q${C[0] + a} ${C[1] + b} ${C[0] + a - r} ${C[1] + b}Q${C[0]} ${C[1] + b + bulge} ${C[0] - a + r} ${C[1] + b}Q${C[0] - a} ${C[1] + b} ${C[0] - a} ${C[1] + b - r}Q${C[0] - a - bulge} ${C[1]} ${C[0] - a} ${C[1] - b + r}Q${C[0] - a} ${C[1] - b} ${C[0] - a + r} ${C[1] - b}Z`;
  const v = clamp((size - 0.3) / 0.7, 0.12, 1.05) ** 0.5;
  return (
    <g strokeLinejoin="round">
      <path d={box(135, 113, 16)} fill="#eaf6fb" stroke="#4d8b31" strokeWidth="13" /><path d={box(135, 113, 16)} fill="none" stroke="#a4d17e" strokeWidth="6" />
      <path d={box(half, tall, soft)} fill="url(#bi-plasm)" stroke="#8a9a2f" strokeWidth="3.5" />
      <ellipse cx={C[0] + 12 * k} cy={C[1] + 6} rx={92 * k * v} ry={70 * k * v} fill="url(#bi-sap)" stroke="#4b8fc4" strokeWidth="3" />
      {[[-0.8, -0.6], [-0.4, -0.83], [0.25, -0.84], [0.78, -0.66], [-0.82, 0.45], [-0.3, 0.86], [0.35, 0.86], [0.8, 0.6]].map(([x, y], n) => <g key={n} transform={`translate(${C[0] + x * half * 0.9} ${C[1] + y * tall * 0.94}) rotate(${n * 37}) scale(${0.7 + k * 0.3})`}><ellipse rx="13" ry="7.5" fill="#5dad3c" stroke="#2f6b1c" strokeWidth="1.8" /><path d="M-7 0H7M-4 -3v6M0 -4v8M4 -3v6" stroke="#2f6b1c" strokeWidth="1.3" /></g>)}
      <g transform={`translate(${C[0] - half * 0.72} ${C[1] + 4}) scale(${0.75 + k * 0.25})`}><circle r="17" fill="#c9a4e4" stroke="#6b3b94" strokeWidth="2.5" /><circle cx="3" cy="-2" r="6" fill="#7c3aad" /></g>
    </g>
  );
}
function CellScene({ s, size, gone, now, way }) {
  const reach = s.mode === "plant" ? 142 : 78 * Math.cbrt(size);
  const inner = s.mode === "plant" ? 84 * Math.sqrt(size) : 64 * Math.cbrt(size);
  const wob = (n, a = 7) => [Math.sin(now * 1.3 + n * 2.1) * a, Math.cos(now * 1.1 + n * 1.7) * a];
  const outer = Array.from({ length: 62 }, (_, n) => [18 + chance(n + 300) * 370, 18 + chance(n + 400) * 300]).filter(([x, y]) => (s.mode === "plant" ? Math.abs(x - C[0]) > 156 || Math.abs(y - C[1]) > 134 : Math.hypot(x - C[0], y - C[1]) > reach + 20 || gone !== null));
  return (
    <g>
      <defs><Fade id="bi-water" from="#eaf7ff" to="#cfeafb" /><Ball id="bi-rbc" light="#ff9b94" color="#e5383b" dark="#a71d2a" /><radialGradient id="bi-dent"><stop offset="0" stopColor="#8f1420" stopOpacity=".6" /><stop offset=".7" stopColor="#b3212b" stopOpacity=".35" /><stop offset="1" stopColor="#b3212b" stopOpacity="0" /></radialGradient><Ball id="bi-plasm" light="#f7fbdc" color="#e3efb0" dark="#c6d97e" /><Ball id="bi-sap" light="#eefaff" color="#b9e2f8" dark="#85c3e8" /></defs>
      {outer.map(([x, y], n) => { const [a, b] = wob(n); return n % 62 < 30 ? <g key={n} fill="#38a5e8"><circle cx={x + a} cy={y + b} r="5" stroke="#fff" /><circle cx={x + a - 4.5} cy={y + b - 4} r="2.4" fill="#bfe5fb" /><circle cx={x + a + 4.5} cy={y + b - 4} r="2.4" fill="#bfe5fb" /></g> : null; })}
      {outer.slice(0, Math.round(s.out * 13)).map(([x, y], n) => { const [a, b] = wob(n + 90); return <rect key={n} x={x + a + 11} y={y + b + 9} width="10" height="10" rx="2.5" fill="#f59e0b" stroke="#92400e" strokeWidth="1.5" />; })}
      {s.mode === "plant" ? <Plant size={size} /> : <Blood size={size} gone={gone} now={now} />}
      {gone === null && Array.from({ length: 12 }, (_, n) => { const a = n * 2.4 + 0.5; const far = Math.sqrt((n + 0.7) / 12) * inner * 0.86; const [x, y] = wob(n + 30, 4); return <rect key={n} x={C[0] + (s.mode === "plant" ? 10 : 0) + Math.cos(a) * far + x - 5} y={C[1] + Math.sin(a) * far * 0.78 + y - 5} width="10" height="10" rx="2.5" fill="#f59e0b" stroke="#92400e" strokeWidth="1.5" />; })}
      {way !== 0 && gone === null && [20, 65, 115, 160, 200, 245, 295, 340].map((deg, n) => {
        const a = (deg * Math.PI) / 180;
        const edge = s.mode === "plant" ? Math.min(135 / Math.abs(Math.cos(a)), 113 / Math.abs(Math.sin(a))) : reach;
        const [far, near] = [edge + 34, edge - 26];
        const P = (r) => [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r];
        const [from, to] = way > 0 ? [P(far), P(near)] : [P(near), P(far)];
        const k = fraction(now * 0.7 + n * 0.13);
        return <g key={deg} opacity={clamp(Math.abs(way) * 5, 0.35, 1)}><Arrow x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} color="#0369a1" width={5} head={15} /><circle cx={from[0] + (to[0] - from[0]) * k} cy={from[1] + (to[1] - from[1]) * k} r="5" fill="#7dd3fc" stroke="#fff" strokeWidth="1.5" /></g>;
      })}
    </g>
  );
}

export default function Osmosis() {
  const tool = useTool(def);
  const { state: s, w } = tool;
  const percent = (value, digits = 1) => new Intl.NumberFormat(tool.locale, { style: "percent", maximumFractionDigits: digits }).format(value / 100);
  const [, draw] = useReducer((n) => n + 1, 0);
  const box = useRef({});
  const key = `${s.small}-${s.big}-${s.round}`;
  if (box.current.key !== key) box.current = { key, list: release(s.small, s.big) };
  const still = stillness();
  const speed = 125 * Math.sqrt((s.warm + 273) / 298) * (0.45 + s.warm / 45);
  const diffusion = s.mode === "diffusion";
  useFrame(!still, (seconds) => { if (diffusion) wander(box.current.list, Math.min(0.033, seconds), speed); draw(); });
  useEffect(() => {
    if (!still) return undefined;
    for (let n = 0; n < 900; n += 1) wander(box.current.list, 0.033, 90);
    const timer = setInterval(draw, 1000);
    draw();
    return () => clearInterval(timer);
  }, [still, key]);
  const time = serverNow();
  const now = still ? 0 : (time / 1000) % 10000;
  const count = sides(box.current.list);
  const passed = elapsed(s.clock, time);
  const size = diffusion ? 1 : volumeNow(s, time);
  const at = diffusion ? null : burstAt(s.mode, s.out, s.from);
  const gone = at !== null && passed >= at ? passed - at : null;
  const type = solution(s.out);
  const way = diffusion || gone !== null ? 0 : settled(s.mode, s.out) - size;
  const moving = Math.abs(way) > 0.012;
  const even = s.small > 0 && count.small[1] >= s.small * 0.42;
  const title = diffusion ? w(even ? "even" : "mixing") : w(gone !== null ? "burst" : type);
  const span = 15;
  const trace = Array.from({ length: 76 }, (_, n) => (n / 75) * Math.min(span, passed, at ?? span)).map((t) => [t, volumeAt(s.mode, s.out, s.from, t) * 100]);
  return (
    <Lab tool={tool} drag={{ x: "out" }} note={w("note")}>
      <p className="lab-sc-say" role="status" style={{ minHeight: "3.2rem" }}><b>{title}</b><span>{w(diffusion ? (even ? "evenText" : "mixingText") : gone !== null ? "burstText" : `${type}${s.mode}`)}</span></p>
      {diffusion ? <Scene width={736} height={306} label={w("scene", { name: w("diffusion"), state: title })}><Tank s={s} w={w} list={box.current.list} count={count} /></Scene> : (
        <div className="lab-sc-split" style={{ "--side": "18rem" }}>
          <Scene width={426} height={336} limit={300} label={w("scene", { name: w(s.mode), state: title })} names={s.mode === "plant" ? [{ id: "wall", text: w("wall"), at: [334, 120], to: [346, 30], side: 1 }, { id: "membrane", text: w("membrane"), at: [C[0] + 126 * Math.sqrt(Math.min(1, size)), 190], to: [346, 318], side: 1 }, { id: "vacuole", text: w("vacuole"), at: [224, 196], to: [70, 318], side: -1 }] : []} style={{ background: `linear-gradient(#eefaff, ${blend("#d3edfb", "#fde9b8", s.out / 6)})` }}><CellScene s={s} size={size} gone={gone} now={now} way={moving ? way : 0} /></Scene>
          <Canvas width={288} height={336} label={w("graph")}>
            {[["outside", s.out], ["inside", gone !== null ? null : INSIDE * ((1 - 0.35) / Math.max(0.1, size - 0.35))]].map(([id, value], n) => <g key={id} transform={`translate(16 ${30 + n * 46})`}><Word x="0" y="0" anchor="start" size={14}>{w(id)}</Word><Word x="256" y="0" anchor="end" size={15} style={{ fontWeight: 800 }}>{value === null ? "—" : percent(value)}</Word><rect y="8" width="256" height="12" rx="6" fill="#eef2f7" /><rect y="8" width={256 * clamp((value ?? 0) / 4, 0, 1)} height="12" rx="6" fill="#f59e0b" /></g>)}
            <Plot x={40} y={144} width={234} height={134} across={[0, span]} up={[0, 200]} marks={[0, 50, 100, 150, 200]} lines={[{ color: gone !== null ? "#dc2626" : "#0284c7", points: trace }]} title={w("graph")} foot={w("seconds")} />
            <g transform="translate(22 320)"><circle r="6" fill="#38a5e8" /><Word x="12" y="5" anchor="start" size={13}>{w("water")}</Word><rect x="88" y="-6" width="11" height="11" rx="2.5" fill="#f59e0b" stroke="#92400e" /><Word x="106" y="5" anchor="start" size={13}>{w("salt")}</Word></g>
          </Canvas>
        </div>
      )}
      <Facts items={diffusion ? [{ label: `${w("small")}: ${w("left")} | ${w("right")}`, value: `${count.small[0]} | ${count.small[1]}`, color: "#f43f6e" }, { label: `${w("big")}: ${w("left")} | ${w("right")}`, value: `${count.big[0]} | ${count.big[1]}`, color: "#37b16a" }] : [{ label: w("size"), value: gone !== null ? "—" : percent(size * 100, 0) }, { label: w("flow"), value: w(!moving || gone !== null ? "none" : way > 0 ? "inward" : "outward"), color: "#0369a1" }]} />
    </Lab>
  );
}
