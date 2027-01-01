/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { lazy, Suspense, useMemo, useRef } from "react";
import { serverNow } from "../../pair";
import Scene from "../kit/Scene";
import { bodyFile } from "./bodyFiles";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import { airPerMinute, flowAt, IN, levelAt, phaseOf, volumeAt } from "./breathing.logic";
import { between, blend, fraction, track } from "./biology.logic";
import { Ball, Plot, Word } from "./biologyParts";
import { clamp, elapsed, flag, goodClock, oneOf, paused, range, settings, started, stopped } from "./science.logic";
import { Arrow, Facts, Lab, runButton, runWords, useNumber, useRedraw } from "./scienceParts";

const words = {
  ...runWords,
  view: ["Görünüm", "View"], model: ["3B Model", "3D Model"], body: ["Çizim", "Drawing"], throat: ["Yutak", "Throat"], larynx: ["Gırtlak", "Larynx"], bottle: ["Şişe Modeli", "Bottle Model"], activity: ["Etkinlik", "Activity"], sleep: ["Uyku", "Sleep"], calm: ["Dinlenme", "Rest"], walk: ["Yürüyüş", "Walk"], run: ["Koşu", "Run"],
  rate: ["Dakikada Nefes", "Breaths In A Minute"], depth: ["Nefesin Derinliği (L)", "Depth Of A Breath (L)"], level: ["Diyaframı Çek (%)", "Pull The Diaphragm (%)"], names: ["Adları Göster", "Show Names"],
  in: ["Nefes Alma", "Breathing In"], out: ["Nefes Verme", "Breathing Out"], hold: ["Nefes Tutuluyor", "Breath Held"],
  inText: ["Diyafram kasılıp düzleşir, kaburgalar yukarı ve dışa açılır. Göğüs boşluğu büyür, hava içeri girer.", "The diaphragm contracts and flattens, the ribs move up and out. The chest gets larger and air flows in."],
  outText: ["Diyafram gevşeyip kubbeleşir, kaburgalar iner. Göğüs boşluğu küçülür, hava dışarı çıkar.", "The diaphragm relaxes into a dome, the ribs go down. The chest gets smaller and air flows out."],
  inBottle: ["Lastik zar aşağı çekilince şişenin içindeki basınç düşer, balonlar hava ile dolar.", "When the rubber sheet is pulled down, the pressure in the bottle falls and the balloons fill with air."], outBottle: ["Lastik zar bırakılınca şişenin içindeki basınç artar, balonlar söner.", "When the rubber sheet is let go, the pressure in the bottle rises and the balloons empty."],
  holdText: ["Diyaframı aşağı çekerek nefes aldırın, yukarı iterek nefes verdirin.", "Pull the diaphragm down to breathe in, push it up to breathe out."],
  nose: ["Burun Boşluğu", "Nasal Cavity"], windpipe: ["Soluk Borusu", "Windpipe"], bronchus: ["Bronş", "Bronchus"], lung: ["Akciğer", "Lung"], rib: ["Kaburga", "Rib"], diaphragm: ["Diyafram", "Diaphragm"],
  tube: ["Boru = Soluk Borusu", "Tube = Windpipe"], balloon: ["Balon = Akciğer", "Balloon = Lung"], jar: ["Şişe = Göğüs Kafesi", "Bottle = Rib Cage"], sheet: ["Zar = Diyafram", "Sheet = Diaphragm"],
  volume: ["Akciğerdeki Hava", "Air In The Lungs"], minute: ["Bir Dakikada", "In One Minute"], pressure: ["Akciğerdeki Basınç", "Pressure In The Lungs"], lower: ["Dışarıdan Düşük", "Lower Than Outside"], higher: ["Dışarıdan Yüksek", "Higher Than Outside"], equal: ["Dışarıyla Eşit", "Same As Outside"],
  graph: ["Akciğerdeki Hava (L)", "Air In The Lungs (L)"], seconds: ["Son 12 Saniye", "Last 12 Seconds"], sac: ["Alveolde Gaz Değişimi", "Gas Exchange In An Alveolus"], blood: ["Kan", "Blood"], air: ["Hava", "Air"],
  oxygen: ["Oksijen (Alınan → Verilen)", "Oxygen: In → Out"], carbon: ["CO₂ (Alınan → Verilen)", "CO₂: In → Out"], scene: ["Solunum: {name}", "Breathing: {name}"], handle: ["Diyafram: yukarı ve aşağı ok tuşlarıyla hareket eder", "Diaphragm: moves with the up and down arrow keys"],
  hint3d: ["Modeli sürükleyip çevirin. Diyaframı aşağı çekin ya da kaydırıcıyı kullanın: akciğerlere hava dolar.", "Drag to turn the model. Pull the diaphragm down, or use the slider, and the lungs fill with air."],
  hint: ["Mavi tutamacı yukarı ve aşağı sürükleyin.", "Drag the blue handle up and down."],
  note: ["3B model gerçek vücut taramalarından yapılmıştır (BodyParts3D, © The Database Center for Life Science, CC BY 4.0). Değerler bir yetişkin için yaklaşıktır: sakin bir nefes yarım litre kadardır ve nefes verildikten sonra da akciğerlerde yaklaşık 2,4 litre hava kalır. Hareketler daha iyi görülsün diye büyütülmüştür. Alınan havada yaklaşık %21 oksijen ve %0,04 karbondioksit, verilen havada yaklaşık %16 oksijen ve %4 karbondioksit vardır; geri kalanının çoğu azottur. Şişe modelinde kaburgalar hareket etmez. Tıbbi bilgi yerine geçmez.", "The 3D model is made from real body scans (BodyParts3D, © The Database Center for Life Science, CC BY 4.0). Values are approximate for an adult: a calm breath is about half a litre, and about 2.4 litres stay in the lungs even after breathing out. Movements are enlarged to be seen better. Air breathed in holds about 21% oxygen and 0.04% carbon dioxide, air breathed out about 16% and 4%; most of the rest is nitrogen. In the bottle model the ribs do not move. This is not medical advice."],
};
const activities = { sleep: [12, 0.4], calm: [14, 0.5], walk: [20, 1.1], run: [34, 2.2] };
const fields = settings({ view: oneOf("model", "body", "bottle"), rate: range(8, 50, 1), depth: range(0.3, 3, 0.1), names: flag });
// The clock counts breaths.
const phaseNow = (s, now) => fraction(elapsed(s.clock, now, s.rate / 60));
const goodView = (view) => view === null || (Array.isArray(view) && view.length === 6 && view.every((v) => Number.isFinite(v) && Math.abs(v) < 200));
export const def = {
  id: "breathing",
  words,
  quiet: ["turned"],
  initial: () => ({ view: "model", turned: null, rate: 14, depth: 1.5, names: true, clock: started(stopped(), serverNow()) }),
  check(saved) {
    const s = { turned: null, ...saved };
    return fields.check(s) && goodView(s.turned) && goodClock(s.clock) ? s : null;
  },
  reduce(s, action, value) {
    const now = serverNow();
    const keep = (next) => (next === s || s.clock.since === null ? next : { ...next, clock: started(paused(s.clock, now, s.rate / 60), now) });
    switch (action) {
      case "start": return s.clock.since === null ? { ...s, clock: started(s.clock, now) } : s;
      case "pause": return s.clock.since === null ? s : { ...s, clock: paused(s.clock, now, s.rate / 60) };
      case "turned": return goodView(value) ? { ...s, turned: value } : s;
      case "activity": return Object.hasOwn(activities, value) ? keep({ ...s, rate: activities[value][0], depth: activities[value][1] }) : s;
      case "level": {
        if (typeof value !== "number" || !Number.isFinite(value)) return s;
        const to = clamp(value, 0, 100) / 100;
        const was = levelAt(phaseNow(s, now));
        return { ...s, clock: stopped(phaseOf(to, to < was)) };
      }
      default: return keep(fields.put(s, action, value));
    }
  },
  controls: (s, w) => [
    runButton(w, s.clock.since !== null),
    { id: "activity", type: "choice", label: w("activity"), value: Object.keys(activities).find((id) => activities[id][0] === s.rate && activities[id][1] === s.depth) ?? "", options: Object.keys(activities).map((id) => ({ id, label: w(id) })) },
    ...fields.controls(s, w, ["view", "rate", "depth", "names"]),
    { id: "level", type: "step", label: w("level"), value: Math.round(levelAt(phaseNow(s, serverNow())) * 100), min: 0, max: 100, step: 5 },
  ],
};

// One air sac and the blood vessel around it.
const around = track([[6, 128], [44, 150], [64, 186], [104, 214], [150, 218], [194, 204], [214, 172], [236, 146], [272, 128]]);
function Sac({ w, far, flow, full }) {
  return (
    <g>
      <defs><Ball id="bi-sac" light="#fff" color="#fdeff1" dark="#f8ced5" /></defs>
      <Word x="8" y="18" anchor="start" size={13.5}>{w("sac")}</Word>
      {Array.from({ length: 40 }, (_, n) => { const [a, b] = [around.at(n / 40), around.at((n + 1.15) / 40)]; return <path key={n} d={`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`} stroke={blend("#3f74d8", "#e0393e", (n / 40 - 0.25) / 0.5)} strokeWidth="27" strokeLinecap="round" />; })}
      <g transform={`translate(139 120) scale(${0.9 + full * 0.14}) translate(-139 -120)`}><path d="M122 34V58C84 62 66 92 70 124C76 166 104 184 139 184S202 166 208 124C212 92 194 62 156 58V34" fill="url(#bi-sac)" stroke="#d77a8d" strokeWidth="4" /></g>
      {Array.from({ length: 11 }, (_, n) => { const [x, y, turn] = around.at(fraction(far * 0.55 + n / 11)); return <ellipse key={n} cx={x} cy={y} rx="9" ry="6.4" transform={`rotate(${turn} ${x} ${y})`} fill={blend("#8ba9ec", "#ff8d86", (fraction(far * 0.55 + n / 11) - 0.25) / 0.5)} stroke="#fff" strokeOpacity=".5" />; })}
      {[0, 1, 2, 3, 4].map((n) => { const t = fraction(far * 0.9 + n / 5); const k = 0.35 + n * 0.09; const [x, y] = around.at(k); return <g key={n} opacity={Math.sin(Math.PI * t)}><circle cx={between(139 + (n - 2) * 10, x, t)} cy={between(126, y, t)} r="5.5" fill="#0ea5e9" stroke="#fff" /><circle cx={between(x - 12, 130 + (n - 2) * 12, t)} cy={between(y - 2, 84, t)} r="5.5" fill="#64748b" stroke="#fff" /></g>; })}
      <Word x="118" y="106" size={17} color="#0369a1">O₂</Word><Word x="166" y="106" size={17} color="#475569">CO₂</Word>
      <Word x="8" y="106" anchor="start" size={13}>{w("blood")}</Word>
      {flow > 0.02 ? <Arrow x1={139} y1={26} x2={139} y2={54} color="#0284c7" width={4} /> : flow < -0.02 && <Arrow x1={139} y1={54} x2={139} y2={26} color="#64748b" width={4} />}
    </g>
  );
}
const Flat = lazy(() => import("./breathingFlat"));
const make = async (stage, THREE) => (await import("./breathing3d")).default(stage, THREE);
make.warm = () => Promise.all([bodyFile("breathing"), import("./breathing3d")]);
const home = { at: [0, -0.15, 0], far: 10.9, turn: -0.3, tilt: 0.1, wide: 1 };
// Where the lines of the names end: metres in the scan, seen from its middle (./breathing3d.js).
const places = Object.fromEntries(Object.entries({ nose: [0, 1.58, 0.117], throat: [-0.01, 1.53, 0.02], larynx: [0.016, 1.49, 0.022], windpipe: [-0.008, 1.43, 0.004], bronchus: [-0.03, 1.342, -0.018], lung: [-0.085, 1.3, 0.05], rib: [0.118, 1.25, 0.05], diaphragm: [-0.05, 1.235, 0.07] }).map(([id, [x, y, z]]) => [id, [x * 10, (y - 1.36) * 10, z * 10]]));
const DROP = 0.4;
// Everything that follows from the moment: how full, how fast.
const airOf = (s) => {
  const turns = elapsed(s.clock, serverNow(), s.rate / 60), phase = fraction(turns), level = levelAt(phase);
  return { turns, phase, level, amount: (level * s.depth) / 3, flow: s.clock.since === null ? 0 : flowAt(phase, s.rate, s.depth) };
};

export default function Breathing() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const running = s.clock.since !== null;
  useRedraw(running);
  const { turns, phase, level, amount: full, flow } = airOf(s);
  const way = !running ? "hold" : phase < IN ? "in" : "out";
  const data = useMemo(() => ({ read: () => airOf(s), running: s.clock.since !== null, arrows: s.names, free: !tool.watching }), [s, tool.watching]);
  const grip = useRef(0);
  const drag = (_, point, kind) => {
    if (kind === "down") { grip.current = point.y + full * DROP; return; }
    act("level", clamp(((grip.current - point.y) / DROP / s.depth) * 300, 0, 100));
  };
  const names = s.names ? Object.entries(places).map(([id, at]) => ({ id, text: w(id), at })) : [];
  const flat = <Suspense fallback={null}><Flat s={s} w={w} act={act} watching={tool.watching} level={level} flow={flow} way={way} /></Suspense>;
  const turnsPerSecond = s.rate / 60;
  const trace = Array.from({ length: 121 }, (_, n) => [n / 10, volumeAt(fraction(turns - (12 - n / 10) * turnsPerSecond), s.depth)]);
  const percent = new Intl.NumberFormat(tool.locale, { style: "percent", maximumFractionDigits: 2 });
  return (
    <Lab tool={tool} drag={{ x: "rate", y: "depth" }} more={["names", "rate"]} hint={w(s.view === "model" ? "hint3d" : "hint")} note={w("note")}>
      <p className="lab-sc-say" role="status" aria-live="off" style={{ minHeight: "3.1rem" }}><b>{w(way)}</b><span>{w(way === "hold" ? "holdText" : s.view === "bottle" ? `${way}Bottle` : `${way}Text`)}</span></p>
      <div className="lab-sc-split" style={{ "--side": "17rem" }}>
        {s.view === "model" ? <Scene make={make} data={data} home={home} view={s.turned} onView={tool.watching ? undefined : (view) => act("turned", view)} names={names} onDrag={tool.watching ? undefined : drag} tall={0.95} label={w("scene", { name: w(way) })} flat={flat} /> : flat}
        <Canvas width={280} height={362} label={w("graph")}>
          <g transform="translate(0 -4)"><Sac w={w} far={running ? turns : 0} flow={flow} full={full} /></g>
          <Plot x={28} y={268} width={244} height={70} across={[0, 12]} up={[0, 6]} marks={[0, 2, 4, 6]} lines={[{ color: "#0284c7", points: trace }]} title={w("graph")} foot={w("seconds")} />
        </Canvas>
      </div>
      <Facts items={[{ label: w("volume"), value: `${number(volumeAt(phase, s.depth))} L`, color: "#0284c7" }, { label: w("pressure"), value: w(flow > 0.02 ? "lower" : flow < -0.02 ? "higher" : "equal") }, { label: w("minute"), value: `${number(airPerMinute(s.rate, s.depth))} L` }, { label: w("oxygen"), value: `${percent.format(0.21)} → ${percent.format(0.16)}`, color: "#0ea5e9" }, { label: w("carbon"), value: `${percent.format(0.0004)} → ${percent.format(0.04)}`, color: "#64748b" }]} />
    </Lab>
  );
}
