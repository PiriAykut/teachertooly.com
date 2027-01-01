/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useEffect } from "react";
import { PiDropBold, PiDropHalfBottomBold, PiHandPalmBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas, Handle } from "../kit/ui";
import useTool from "../kit/useTool";
import { liquids } from "./density.logic";
import { holes, jetOf, joined, levelAfter, places, pressureAt, TANK, vases, vaseVolume } from "./mechanics.logic";
import { amber, blue, Dial, Fade, green, placeWords, Plot, red, Two, useName, violet } from "./mechanicsParts";
import { niceStep } from "./motion.logic";
import { clamp, elapsed, flag, goodClock, oneOf, range, settings, started, stopped } from "./science.logic";
import { Arrow, Facts, Lab, Spot, T, useNumber, useRedraw } from "./scienceParts";

const words = {
  ...placeWords,
  mode: ["Deney", "Experiment"], depth: ["Derinlik", "Depth"], shapes: ["Kap Şekli", "Container Shape"], jets: ["Delikli Kap", "Pierced Tank"], vessels: ["Bileşik Kaplar", "Joined Vessels"],
  liquid: ["Sıvı", "Liquid"], alcohol: ["Alkol", "Alcohol"], oil: ["Zeytinyağı", "Olive Oil"], water: ["Su", "Water"], sea: ["Deniz Suyu", "Sea Water"], honey: ["Bal", "Honey"], mercury: ["Cıva", "Mercury"],
  vase: ["Kap", "Container"], straight: ["Düz", "Straight"], funnel: ["Genişleyen", "Widening"], flask: ["Daralan", "Narrowing"], wavy: ["Kıvrımlı", "Curved"],
  deep: ["Derinlik (cm)", "Depth (cm)"], air: ["Açık Hava Basıncını Ekle", "Add Air Pressure"], pressure: ["Sıvı Basıncı", "Liquid Pressure"], total: ["Toplam Basınç", "Total Pressure"],
  dense: ["d", "ρ"], formula: ["P = h · d · g", "P = ρ · g · h"], axisP: ["Basınç (kPa)", "Pressure (kPa)"], axisH: ["Derinlik (cm)", "Depth (cm)"], probe: ["Basınç ölçer: sürükleyin", "Pressure probe: drag it"], line: ["Derinlik çizgisi: sürükleyin", "Depth line: drag it"],
  sayDepth: ["Derine indikçe basınç artar. Aynı derinlikte sağa sola gitmek basıncı değiştirmez.", "The deeper, the higher the pressure. Moving sideways at one depth changes nothing."], sayShapes: ["Kabın şekli ve sıvının miktarı fark etmez: aynı derinlikte basınç aynıdır.", "The shape and the amount of liquid make no difference: at one depth the pressure is the same."],
  same: ["Aynı Basınç", "Same Pressure"], amount: ["Sıvı Miktarı", "Amount Of Liquid"],
  open: ["Suyu Akıt", "Let It Flow"], close: ["Suyu Durdur", "Stop The Flow"], refill: ["Kabı Doldur", "Fill The Tank"], steady: ["Su Seviyesini Sabit Tut", "Keep The Level Up"], stand: ["Sehpanın Yüksekliği (cm)", "Height Of The Stand (cm)"],
  hole0: ["Üst Delik", "Upper Hole"], hole1: ["Orta Delik", "Middle Hole"], hole2: ["Alt Delik", "Lower Hole"], plug: ["{name}: aç ya da tıka", "{name}: open or plug"], plugged: ["Tıkalı", "Plugged"],
  sayJets: ["Basınç dipte en büyüktür; su en hızlı alt delikten fışkırır.", "The pressure is highest at the bottom, so water leaves the lowest hole fastest."], sayLow: ["En hızlı akan yine alttaki su, ama yere çabuk vardığı için daha uzağa gidemiyor. Sehpayı yükseltin.", "The lowest jet is still the fastest, but it meets the ground so soon that it does not go furthest. Raise the stand."], sayEmpty: ["Su deliklerin altına indi; basınç farkı kalmadı.", "The water is below the holes; no pressure pushes it out."],
  tapOpen: ["Musluğu Aç", "Open The Tap"], tapClose: ["Musluğu Kapat", "Close The Tap"], left: ["Sol Kolun Seviyesi (cm)", "Level On The Left (cm)"], right: ["Sağ Kolların Seviyesi (cm)", "Level On The Right (cm)"],
  sayShut: ["Musluk kapalı. Açılınca sıvı hangi yöne akar, nerede durur?", "The tap is closed. Which way will the liquid flow when it opens, and where will it stop?"], sayFlow: ["Sıvı, basıncın büyük olduğu taraftan küçük olduğu tarafa akıyor.", "The liquid flows from the higher pressure to the lower one."], sayEven: ["Seviyeler eşit: kolların biçimi farklı olsa da sıvı hepsinde aynı yükseklikte durur.", "The levels are equal: whatever their shape, the liquid stands at the same height in every arm."],
  scene: ["{name}: sıvı basıncı deneyi", "{name}: liquid pressure experiment"],
  hintDepth: ["Basınç ölçeri sıvının içinde sürükleyin.", "Drag the probe through the liquid."], hintShapes: ["Kesikli çizgiyi yukarı aşağı sürükleyin.", "Drag the dashed line up and down."], hintJets: ["Bir deliğe dokunarak onu tıkayın ya da açın.", "Tap a hole to plug or open it."], hintVessels: ["Seviyeleri ayarlayın, sonra musluğu açın.", "Set the levels, then open the tap."],
  note: ["Sıvıların yoğunluğu oda sıcaklığındaki yaklaşık değerdir ve derinlikle değişmez kabul edilir. Fışkıran su için Torricelli bağıntısı kullanılır; sürtünme ve suyun dağılması katılmaz, gerçekte su biraz daha yakına düşer. Jüpiter’in katı yüzeyi yoktur; değerler, basıncın Dünya’daki hava basıncına yakın olduğu düzey içindir. Çok ince borularda sıvının biraz yükselmesi (kılcallık) gösterilmez. Cıva zehirlidir; bu yalnızca bir benzetimdir.", "Densities are approximate values at room temperature and taken as the same at every depth. Jets follow Torricelli’s law without friction or spray; real ones land a little closer. Jupiter has no solid surface; its values are for the level where the pressure is near that of our air. The slight rise of liquids in very thin tubes (capillarity) is not shown. Mercury is poisonous; this is only a simulation."],
};
const fields = settings({
  mode: oneOf("depth", "shapes", "jets", "vessels"), liquid: oneOf(...Object.keys(liquids)), vase: oneOf(...Object.keys(vases)), deep: range(0, 100), side: range(-1, 1, 0.01), air: flag, place: oneOf(...Object.keys(places)),
  steady: flag, stand: range(0, 80, 10), left: range(5, 50), right: range(5, 50),
});
const levelOf = (s, now) => (s.steady || s.jets.since === null ? s.level : levelAfter(s.level, s.open, elapsed(s.jets, now)));
const armsOf = (s, now) => (s.tap ? joined(s.left, s.right, elapsed(s.flow, now)) : { left: s.left, right: s.right, done: true });

export const def = {
  id: "liquidpressure",
  words,
  initial: () => ({ mode: "depth", liquid: "water", vase: "straight", deep: 60, side: 0.1, air: false, place: "earth", level: TANK, open: [true, true, true], jets: started(stopped(), serverNow()), steady: true, stand: 60, left: 45, right: 12, tap: false, flow: stopped() }),
  check: (s) => (fields.check(s) && Number.isFinite(s.level) && s.level >= 0 && s.level <= TANK && s.open.length === 3 && s.open.every((one) => typeof one === "boolean") && typeof s.tap === "boolean" && goodClock(s.jets) && goodClock(s.flow) ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    // The water so far is settled before anything about the flow changes.
    const settled = (running = s.jets.since !== null) => ({ ...s, level: levelOf(s, now), jets: running ? started(stopped(), now) : stopped() });
    switch (action) {
      case "open": return s.jets.since === null ? settled(true) : s;
      case "close": return s.jets.since === null ? s : settled(false);
      case "refill": return { ...settled(), level: TANK };
      case "steady": return typeof value !== "boolean" || value === s.steady ? s : { ...settled(), steady: value, ...(value ? { level: TANK } : {}) };
      case "hole": return [0, 1, 2].includes(value) ? { ...settled(), open: s.open.map((one, n) => (n === value ? !one : one)) } : s;
      case "hole0": case "hole1": case "hole2": { const n = Number(action.slice(4)); return typeof value !== "boolean" || value === s.open[n] ? s : { ...settled(), open: s.open.map((one, m) => (m === n ? value : one)) }; }
      case "tap": { const at = armsOf(s, now); return { ...s, left: at.left, right: at.right, tap: !s.tap, flow: s.tap ? stopped() : started(stopped(), now) }; }
      case "left": case "right": {
        const at = armsOf(s, now);
        const old = { ...s, left: at.left, right: at.right };
        const next = fields.put(old, action, value);
        return next === old ? s : { ...next, flow: s.tap ? started(stopped(), now) : stopped() };
      }
      case "probe": { const next = fields.put(fields.put(s, "deep", value?.deep), "side", value?.side); return next; }
      default: return fields.put(s, action, value);
    }
  },
  controls(s, w) {
    const now = serverNow();
    const mode = fields.controls(s, w, ["mode"]);
    if (s.mode === "jets") {
      const running = s.jets.since !== null;
      return [
        ...mode, { id: running ? "close" : "open", type: "button", label: w(running ? "close" : "open"), icon: running ? PiHandPalmBold : PiDropBold, main: true },
        { id: "refill", type: "button", label: w("refill"), icon: PiDropHalfBottomBold },
        ...fields.controls(s, w, ["steady"]), ...[0, 1, 2].map((n) => ({ id: `hole${n}`, type: "toggle", label: w(`hole${n}`), value: s.open[n] })), ...fields.controls(s, w, ["stand"]),
      ];
    }
    if (s.mode === "vessels") {
      const at = armsOf(s, now);
      const level = Object.fromEntries(["left", "right"].map((key) => [key, Math.round(clamp(at[key], 5, 50))]));
      return [...mode, { id: "tap", type: "button", label: w(s.tap ? "tapClose" : "tapOpen"), icon: s.tap ? PiHandPalmBold : PiDropBold, main: true }, ...fields.controls({ ...s, ...level }, w, ["liquid", "left", "right", "place"])];
    }
    return [...mode, ...fields.controls(s, w, [s.mode === "depth" && "vase", "liquid", "deep", "place", s.mode === "depth" && "air"])];
  },
};

// Pale above, deeper below.
const tints = { alcohol: ["#eef6ff", "#b6d4f5"], oil: ["#f8ecad", "#d9b93a"], water: ["#b9e2fb", "#3d9be0"], sea: ["#9ed8f0", "#1f78b8"], honey: ["#fbd27a", "#cf7a10"], mercury: ["#e3e8ee", "#8793a3"] };
const names = ["hole0", "hole1", "hole2"];
const colors = [violet, amber, red];

// The walls of a vase from the top left round to the top right, which is also the edge of the liquid.
// `rim`: how far the walls go straight on above the liquid.
function outline(id, x, top, height, unit, rim = 0) {
  const points = Array.from({ length: 31 }, (_, n) => { const u = n / 30; return [vases[id](u) * unit, top + height * (1 - u)]; });
  if (rim) points.push([points[30][0], top - rim]);
  const put = ([half, y], sign) => `${(x + sign * half).toFixed(1)} ${y.toFixed(1)}`;
  return `M${[...points].reverse().map((p) => put(p, -1)).join("L")}L${points.map((p) => put(p, 1)).join("L")}`;
}

function Depth({ s, tool, number }) {
  const { act, w } = tool;
  const id = useName();
  const { g, pressure: outside } = places[s.place];
  const [cx, top, high, unit] = [188, 42, 250, 168];
  const half = vases[s.vase](1 - s.deep / 100) * unit;
  const [x, y] = [cx + s.side * (half - 20), top + (s.deep / 100) * high];
  const value = pressureAt(s.liquid, s.deep, g);
  const plus = s.air ? outside : 0;
  const full = pressureAt(s.liquid, 100, g) + plus;
  const step = niceStep(full, 5);
  const max = Math.ceil(full / step - 1e-9) * step;
  const drag = (kind, at) => {
    if (kind === "down" && (at.x > 380 || at.y < top - 30)) return false;
    const deep = Math.round(clamp(((at.y - top) / high) * 100, 0, 100));
    if (kind !== "up") act("probe", { deep, side: Number(clamp((at.x - cx) / (vases[s.vase](1 - deep / 100) * unit - 20), -1, 1).toFixed(2)) });
    return undefined;
  };
  const long = 12 + 26 * Math.min(1, (value + plus) / max);
  return (
    <>
      <p className="lab-sc-say" role="status"><b>{w("formula")}</b><span>{w("sayDepth")}</span></p>
      <Two a={540} b={250}>
        <Canvas className="lab-me-main" width={540} height={322} label={w("scene", { name: w("depth") })} onPoint={tool.watching ? undefined : drag}>
          <defs><Fade id={`${id}l`} colors={tints[s.liquid]} down /><clipPath id={`${id}c`}><path d={`${outline(s.vase, cx, top, high, unit)}Z`} /></clipPath></defs>
          <rect y={top + high + 4} width="540" height="30" fill="#e2e8f0" />
          <path d={`${outline(s.vase, cx, top, high, unit)}Z`} fill={`url(#${id}l)`} />
          <g clipPath={`url(#${id}c)`}>
            {s.liquid !== "mercury" && [-46, 30, 64, -12].map((dx, n) => <circle key={dx} className="lab-me-bubble" cx={cx + dx} cy={top + high - 8} r={3 + (n % 3)} fill="#fff" style={{ "--up": "-232px", "--time": `${6 + n * 1.3}s`, "--wait": `${-n * 2}s` }} />)}
            <line x1="0" x2="380" y1={y} y2={y} stroke="#0f172a" strokeWidth="1.5" strokeDasharray="6 6" opacity=".4" />
            <rect x="0" y={top} width="380" height="5" fill="#fff" opacity=".75" />
          </g>
          <path d={outline(s.vase, cx, top, high, unit, 14)} fill="none" stroke="#64748b" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" />
          {[0, 20, 40, 60, 80, 100].map((cm) => <g key={cm}><line x1="362" x2="374" y1={top + cm * 2.5} y2={top + cm * 2.5} stroke="#64748b" strokeWidth="2" /><T x="380" y={top + cm * 2.5 + 5} anchor="start" size="s" soft className={cm % 40 ? "lab-sc-wide" : ""}>{cm}</T></g>)}
          <line x1="368" x2="368" y1={top} y2={top + high} stroke="#64748b" strokeWidth="2" />
          <path d={`M${x} ${y}C${x} ${y - 120} ${x + 60} 14 ${Math.min(x + 110, 330)} 16S474 20 474 60`} fill="none" stroke="#334155" strokeWidth="5" strokeLinecap="round" />
          <Dial x={474} y={104} r={58} value={value + plus} max={max} unit="kPa" number={number} />
          <T x="474" y="204" size="l" color="#b91c1c">{`${number(value + plus, 2)} kPa`}</T>
          <T x="474" y="226" size="s" soft>{w(s.air ? "total" : "pressure")}</T>
          <T x="474" y="259" size="l" color="#1d4ed8">{`h = ${number(s.deep)} cm`}</T>
          <T x="474" y="286">{`${w("dense")} = ${number(liquids[s.liquid], 2)} g/cm³`}</T>
          {(value + plus) > 0 && Array.from({ length: 8 }, (_, n) => { const a = (n * Math.PI) / 4; return <Arrow key={n} x1={x + Math.cos(a) * (17 + long)} y1={y + Math.sin(a) * (17 + long)} x2={x + Math.cos(a) * 17} y2={y + Math.sin(a) * 17} color={red} width={3.5} head={10} />; })}
          {tool.watching ? <circle cx={x} cy={y} r="14" fill="#334155" stroke="#fff" strokeWidth="3" /> : <Handle x={x} y={y} label={w("probe")} onKey={(dx, dy) => act("probe", { deep: s.deep + dy * 2, side: s.side + dx * 0.1 })}><circle r="15" fill="#334155" stroke="#fff" strokeWidth="3" /><circle r="6" fill="#fca5a5" /><circle r="26" fill="transparent" /></Handle>}
        </Canvas>
        <Canvas className="lab-me-side" width={250} height={322} label={w("axisP")}>
          <Plot x={46} y={42} width={186} height={250} maxX={max} maxY={100} stepX={niceStep(max, 3)} stepY={20} labelX={w("axisP")} labelY={w("axisH")} number={number} down
            curves={[...["water", "honey", "alcohol"].filter((one) => one !== s.liquid && s.liquid !== "mercury").map((one) => ({ points: [[plus, 0], ...[1, 2, 3, 4].map((n) => [plus + pressureAt(one, n * 25, g), n * 25])], color: tints[one][1], thick: 2, pale: true })), { points: [[plus, 0], [full, 100]], color: blue }]} now={{ x: value + plus, y: s.deep }} />
        </Canvas>
      </Two>
    </>
  );
}

function Shapes({ s, tool, number }) {
  const { act, w } = tool;
  const id = useName();
  const { g } = places[s.place];
  const [top, high, unit] = [74, 200, 92];
  const spots = { straight: 92, flask: 232, wavy: 400, funnel: 622 };
  const y = top + (s.deep / 100) * high;
  const value = pressureAt(s.liquid, s.deep, g);
  const max = pressureAt(s.liquid, 100, g);
  const drag = (kind, at) => { if (kind !== "up") act("deep", Math.round(clamp(((at.y - top) / high) * 100, 0, 100))); };
  return (
    <>
      <p className="lab-sc-say" role="status"><b>{w("same")}</b><span>{w("sayShapes")}</span></p>
      <Canvas className="lab-me-main lab-me-wide" width={760} height={314} label={w("scene", { name: w("shapes") })} onPoint={tool.watching ? undefined : drag}>
        <defs><Fade id={`${id}l`} colors={tints[s.liquid]} down /></defs>
        <rect y={top + high + 4} width="760" height="50" fill="#e2e8f0" />
        {Object.entries(spots).map(([one, x]) => (
          <g key={one}>
            <path d={`${outline(one, x, top, high, unit)}Z`} fill={`url(#${id}l)`} />
            <path d={outline(one, x, top, high, unit, 11)} fill="none" stroke="#64748b" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
            <rect className="lab-sc-wide" x={x - 46} y="16" width="92" height="34" rx="10" fill="#fff" stroke={red} strokeWidth="2.5" />
            <T x={x} y="39" color="#b91c1c" style={{ fontWeight: 800 }} className="lab-sc-wide">{`${number(value, value < 100 ? 2 : 1)} kPa`}</T>
            <T x={x} y={top + high + 32} size="s">{w(one)}</T>
          </g>
        ))}
        <line x1="10" x2="750" y1={y} y2={y} stroke="#1d4ed8" strokeWidth="2.5" strokeDasharray="9 7" />
        {Object.entries(spots).map(([one, x]) => { const long = 12 + 24 * (value / max); return <g key={one}>{[0, 1, 2, 3].map((n) => { const a = (n * Math.PI) / 2; return s.deep > 0 && <Arrow key={n} x1={x + Math.cos(a) * (9 + (n % 2 ? long : long * 0.4))} y1={y + Math.sin(a) * (9 + long)} x2={x + Math.cos(a) * 9} y2={y + Math.sin(a) * 9} color={red} width={3.5} head={9} />; })}<circle cx={x} cy={y} r="8" fill="#334155" stroke="#fff" strokeWidth="2.5" /></g>; })}
        {tool.watching ? null : <Handle x={732} y={y} label={w("line")} onKey={(_, dy) => act("deep", s.deep + dy * 2)}><circle r="15" fill={blue} stroke="#fff" strokeWidth="3" /><path d="M-5 -3l5 -5l5 5M-5 3l5 5l5 -5" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></Handle>}
      </Canvas>
      <Facts items={[{ label: `${w("pressure")} (${number(s.deep)} cm)`, value: `${number(value, 2)} kPa`, color: red }, ...Object.keys(spots).map((one) => ({ label: `${w("amount")}: ${w(one)}`, value: `× ${number(vaseVolume(one), 1)}` }))]} />
    </>
  );
}

function Jets({ s, tool, number }) {
  const { act, w } = tool;
  const id = useName();
  const level = levelOf(s, serverNow());
  const stand = s.stand / 100;
  const flowing = s.jets.since !== null;
  const scale = 200; // for a metre
  const ground = 300;
  const base = ground - stand * scale;
  const wall = 214;
  const jets = holes.map((hole, n) => ({ hole, y: base - hole * scale, on: s.open[n], ...jetOf(level, hole, stand) }));
  const live = jets.map((jet, n) => ({ ...jet, n })).filter((jet) => jet.on && jet.deep > 0.001);
  const far = live.reduce((best, jet) => (jet.range > (best?.range ?? 0) ? jet : best), null);
  const fast = live.at(-1);
  const beat = flowing ? (elapsed(s.jets, serverNow()) * 90) % 26 : 0;
  const say = !live.length ? (s.open.some(Boolean) ? "sayEmpty" : "sayJets") : far.n === fast.n ? "sayJets" : "sayLow";
  return (
    <>
      <p className="lab-sc-say" role="status"><span>{w(say)}</span></p>
      <Canvas className="lab-me-main lab-me-wide" width={760} height={334} label={w("scene", { name: w("jets") })} style={{ background: "linear-gradient(#f0f9ff,#fff)" }}>
        <defs><Fade id={`${id}l`} colors={tints.water} down /><Fade id={`${id}s`} colors={["#b98a5a", "#e0b887", "#a87847"]} /></defs>
        <rect y={ground} width="760" height="40" fill="#cbd5e1" />
        {stand > 0 && <><rect x="52" y={base + 3} width={wall - 40} height="12" rx="3" fill={`url(#${id}s)`} /><path d={`M70 ${base + 15}V${ground}M${wall - 6} ${base + 15}V${ground}`} stroke="#a87847" strokeWidth="10" /></>}
        {[0, 0.5, 1, 1.5].map((metre) => <g key={metre}><line x1={wall + metre * scale} x2={wall + metre * scale} y1={ground} y2={ground + 8} stroke="#475569" strokeWidth="2" /><T x={wall + metre * scale} y={ground + 27} size="s" className={metre % 1 ? "lab-sc-wide" : ""}>{`${number(metre * 100)} cm`}</T></g>)}
        <rect x="64" y={base - level * scale} width={wall - 64} height={level * scale} fill={`url(#${id}l)`} />
        <rect x="64" y={base - level * scale} width={wall - 64} height="4" fill="#fff" opacity=".8" />
        {[0.2, 0.4, 0.6].map((metre) => <g key={metre}><line x1="64" x2="80" y1={base - metre * scale} y2={base - metre * scale} stroke="#475569" strokeWidth="2" /><T x="86" y={base - metre * scale + (metre === 0.6 ? 16 : 5)} anchor="start" size="s" className="lab-sc-wide">{`${number(metre * 100)} cm`}</T></g>)}
        {flowing && live.map(({ n, y, speed, time, range: reach }) => {
          const path = Array.from({ length: 25 }, (_, k) => { const t = (time * k) / 24; return `${(wall + speed * t * scale).toFixed(1)} ${(y + 4.905 * t * t * scale).toFixed(1)}`; }).join("L");
          return (
            <g key={n}>
              <path d={`M${path}`} fill="none" stroke="#5db3ee" strokeWidth={9} strokeLinecap="round" opacity=".85" />
              <path d={`M${path}`} fill="none" stroke="#e0f2fe" strokeWidth="3" strokeLinecap="round" strokeDasharray="12 14" strokeDashoffset={-beat * (0.4 + speed / 3)} />
              <ellipse cx={wall + reach * scale} cy={ground + 2} rx="20" ry="5" fill="#5db3ee" />
              <circle cx={wall + reach * scale} cy={ground + 2} r="6" fill={colors[n]} stroke="#fff" strokeWidth="2" />
            </g>
          );
        })}
        <path d={`M64 ${base - TANK * scale - 14}V${base}H${wall}V${base - TANK * scale - 14}`} fill="none" stroke="#64748b" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" />
        {s.steady && flowing && <><path d="M20 12h72v12" fill="none" stroke="#94a3b8" strokeWidth="12" strokeLinejoin="round" /><rect x="88" y="24" width="8" height={Math.max(0, base - level * scale - 24)} fill="#5db3ee" /></>}
        {jets.map(({ on, speed, range: reach }, n) => { const y = 42 + n * 84; return <g key={n}><T x="528" y={y} anchor="start" size="s">{w(names[n])}</T><rect x="528" y={y + 9} width="212" height="16" rx="8" fill="#e2e8f0" /><rect x="528" y={y + 9} width={on ? 16 + (speed / 3.2) * 196 : 0} height="16" rx="8" fill={colors[n]} /><T x="528" y={y + 48} anchor="start">{on ? `${number(speed, 1)} m/s` : w("plugged")}</T>{on && <T x="740" y={y + 48} anchor="end">{`${number(reach * 100, 0)} cm`}</T>}</g>; })}
        {jets.map(({ y, deep, on }, n) => (
          <g key={n}>
            {deep > 0.001 && <Arrow x1={wall - 14 - deep * 130} y1={y} x2={wall - 8} y2={y} color={colors[n]} width={6} head={14} />}
            <Spot label={w("plug", { name: w(names[n]) })} pressed={on} onPress={tool.watching ? null : () => act("hole", n)}>
              <circle cx={wall} cy={y} r="22" fill="transparent" /><circle cx={wall} cy={y} r="9" fill={on ? "#fff" : colors[n]} stroke={colors[n]} strokeWidth="4" />
              {!on && <path d={`M${wall - 4} ${y - 4}l8 8m0 -8l-8 8`} stroke="#fff" strokeWidth="2.5" />}
            </Spot>
          </g>
        ))}
      </Canvas>
    </>
  );
}

// Inner shapes of the arms, 50 cm = 250 units high, standing on the pipe at y = 316.
const floor = 316;
const arm = { left: `M70 46H170V${floor}H70Z`, right: `M400 46H440V${floor}H400ZM490 46H530L580 ${floor}H540ZM620 46H680V150Q730 190 680 236V${floor}H620V236Q570 190 620 150Z`, pipeL: `M70 ${floor - 2}H292V346H70Z`, pipeR: `M292 ${floor - 2}H680V346H292Z` };
const walls = `M70 40V346H680V236Q730 190 680 150V40M170 40V${floor}H400V40M440 40V${floor}H540L490 40M530 40L580 ${floor}H620V236Q570 190 620 150V40`;
function Vessels({ s, tool, number }) {
  const { act, w } = tool;
  const id = useName();
  const at = armsOf(s, serverNow());
  const { g } = places[s.place];
  const Y = (cm) => floor - cm * 5.2;
  const even = Math.abs(at.left - at.right) < 0.05;
  const way = Math.sign(at.left - at.right);
  const kPa = (cm) => pressureAt(s.liquid, cm, g);
  const say = !s.tap ? (even ? "sayEven" : "sayShut") : even ? "sayEven" : "sayFlow";
  const long = (cm) => 20 + 60 * (cm / 50);
  return (
    <>
      <p className="lab-sc-say" role="status" data-tone={even ? "good" : undefined}><span>{w(say)}</span></p>
      <Canvas className="lab-me-main lab-me-wide" width={760} height={372} label={w("scene", { name: w("vessels") })}>
        <defs>
          <linearGradient id={`${id}l`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="46" y2="346">{tints[s.liquid].map((color, n) => <stop key={n} offset={n} stopColor={color} />)}</linearGradient>
          <clipPath id={`${id}a`}><path d={arm.left + arm.pipeL} /></clipPath><clipPath id={`${id}b`}><path d={arm.right + arm.pipeR} /></clipPath>
        </defs>
        <path d={arm.left + arm.pipeL} fill="#f8fafc" /><path d={arm.right + arm.pipeR} fill="#f8fafc" />
        {[["a", at.left], ["b", at.right]].map(([key, cm]) => <g key={key} clipPath={`url(#${id}${key})`}><rect y={Y(cm)} width="760" height="372" fill={`url(#${id}l)`} /><rect y={Y(cm)} width="760" height="2" fill="#fff" opacity=".8" /></g>)}
        <path d={walls} fill="none" stroke="#64748b" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
        {[10, 20, 30, 40, 50].map((cm) => <g key={cm}><line x1="58" x2="66" y1={Y(cm)} y2={Y(cm)} stroke="#475569" strokeWidth="2" /><T x="52" y={Y(cm) + 5} anchor="end" size="s" soft className={cm % 20 ? "lab-sc-wide" : ""}>{cm}</T></g>)}
        <line x1="70" x2="715" y1={Y(at.left)} y2={Y(at.left)} stroke={blue} strokeWidth="2" strokeDasharray="7 7" opacity=".55" />
        {!even && <line x1="292" x2="715" y1={Y(at.right)} y2={Y(at.right)} stroke={amber} strokeWidth="2" strokeDasharray="7 7" opacity=".7" />}
        <T x="285" y={Y(at.left) - 9} color="#1d4ed8" halo>{`${number(at.left)} cm`}</T>
        {!even && <T x="345" y={Y(at.right) + (at.right > at.left ? -9 : 22)} color="#b45309" halo>{`${number(at.right)} cm`}</T>}
        <Arrow x1={274 - long(at.left)} y1={331} x2={274} y2={331} color={blue} width={6} head={14} />
        <Arrow x1={310 + long(at.right)} y1={331} x2={310} y2={331} color={amber} width={6} head={14} />
        <T x="170" y="367" color="#1d4ed8">{`${number(kPa(at.left), 2)} kPa`}</T><T x="420" y="367" color="#b45309">{`${number(kPa(at.right), 2)} kPa`}</T>
        <Spot label={w(s.tap ? "tapClose" : "tapOpen")} onPress={tool.watching ? null : () => act("tap")}>
          <rect x="262" y="282" width="60" height="80" fill="transparent" />
          <rect x="280" y="308" width="24" height="44" rx="5" fill="#475569" />
          <rect x="288" y="290" width="8" height="20" fill="#475569" />
          <rect x={s.tap ? 286 : 264} y={s.tap ? 262 : 284} width={s.tap ? 12 : 56} height={s.tap ? 40 : 12} rx="6" fill={s.tap ? green : red} />
          <circle cx="292" cy="330" r="8" fill={s.tap ? "#bbf7d0" : "#fecaca"} />
        </Spot>
        {s.tap && !even && <Arrow x1={292 - way * 42} y1={360} x2={292 + way * 42} y2={360} color={green} width={6} head={15} />}
      </Canvas>
    </>
  );
}

const screens = { depth: [Depth, "hintDepth"], shapes: [Shapes, "hintShapes"], jets: [Jets, "hintJets"], vessels: [Vessels, "hintVessels"] };
export default function Liquidpressure() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const [Show, hint] = screens[s.mode];
  // Nothing flows any more: the water is turned off.
  const level = levelOf(s, serverNow());
  useRedraw((s.mode === "jets" && s.jets.since !== null) || (s.mode === "vessels" && s.tap && !armsOf(s, serverNow()).done));
  const empty = s.mode === "jets" && !tool.watching && !s.steady && s.jets.since !== null && s.open.some(Boolean) && !holes.some((hole, n) => s.open[n] && level - hole > 0.001);
  useEffect(() => { if (empty) act("close"); }, [empty, act]);
  return (
    <Lab tool={tool} drag={{ y: { id: "deep", span: -130 } }} more={["place", "air"]} without={["hole0", "hole1", "hole2"]} hint={w(hint)} note={w("note")}>
      <Show s={s} tool={tool} number={number} />
    </Lab>
  );
}
