/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { lazy, Suspense, useMemo } from "react";
import { serverNow } from "../../pair";
import Model from "../kit/Scene";
import { bodyFile } from "./bodyFiles";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import { beat, ecg, perMinute, stroke } from "./heart.logic";
import { blend, fraction, track } from "./biology.logic";
import { Ball, Scene } from "./biologyParts";
import { elapsed, flag, goodClock, oneOf, paused, range, settings, started } from "./science.logic";
import { Arrow, Facts, Lab, runButton, runWords, T, useNumber, useRedraw } from "./scienceParts";

const words = {
  ...runWords,
  view: ["Görünüm", "View"], model: ["3B Model", "3D Model"], heart: ["Kesit Çizimi", "Section Drawing"], open: ["İçini Göster", "Show Inside"], chest: ["Göğüste Yerini Göster", "Show Its Place In The Chest"], coronary: ["Koroner Damarlar", "Coronary Vessels"], circuit: ["Kan Dolaşımı", "Blood Circuits"],
  activity: ["Etkinlik", "Activity"], sleep: ["Uyku", "Sleep"], calm: ["Dinlenme", "Rest"], walk: ["Yürüyüş", "Walk"], run: ["Koşu", "Run"],
  bpm: ["Nabız (Atış/Dakika)", "Pulse (Beats/Minute)"], slow: ["Ağır Çekim", "Slow Motion"], names: ["Adları Göster", "Show Names"], loop: ["Gösterilen Dolaşım", "Circuit Shown"], all: ["İkisi De", "Both"], small: ["Küçük Dolaşım", "Lung Circuit"], big: ["Büyük Dolaşım", "Body Circuit"],
  atria: ["Kulakçıklar Kasılıyor", "The Atria Contract"], atriaText: ["Kan kulakçıklardan karıncıklara itilir. İkili ve üçlü kapakçıklar açık.", "Blood is pushed from the atria into the ventricles. The mitral and tricuspid valves are open."],
  ventricles: ["Karıncıklar Kasılıyor", "The Ventricles Contract"], ventriclesText: ["Kan atardamarlara pompalanır. Yarım ay kapakçıkları açık, diğerleri kapalı.", "Blood is pumped into the arteries. The semilunar valves are open, the others closed."],
  rest: ["Kalp Gevşiyor", "The Heart Relaxes"], restText: ["Kan toplardamarlardan gelir, kalp dolar. Yarım ay kapakçıkları kapalı.", "Blood comes in from the veins and the heart fills. The semilunar valves are closed."],
  svc: ["Üst Ana Toplardamar", "Superior Vena Cava"], ivc: ["Alt Ana Toplardamar", "Inferior Vena Cava"], ra: ["Sağ Kulakçık", "Right Atrium"], rv: ["Sağ Karıncık", "Right Ventricle"], la: ["Sol Kulakçık", "Left Atrium"], lv: ["Sol Karıncık", "Left Ventricle"], tri: ["Üçlü Kapakçık", "Tricuspid Valve"], mitral: ["İkili Kapakçık (Mitral)", "Mitral Valve"], semi: ["Yarım Ay Kapakçığı", "Semilunar Valve"], aorta: ["Aort", "Aorta"], pa: ["Akciğer Atardamarı", "Pulmonary Artery"], pv: ["Akciğer Toplardamarı", "Pulmonary Veins"],
  smallText: ["Sağ karıncık → akciğer atardamarı → akciğerler → akciğer toplardamarı → sol kulakçık. Kan oksijen alır, karbondioksit bırakır.", "Right ventricle → pulmonary artery → lungs → pulmonary veins → left atrium. Blood takes up oxygen and drops carbon dioxide."],
  bigText: ["Sol karıncık → aort → organlar → ana toplardamarlar → sağ kulakçık. Kan oksijen ve besin bırakır, karbondioksit alır.", "Left ventricle → aorta → organs → venae cavae → right atrium. Blood drops oxygen and nutrients and takes up carbon dioxide."],
  lungs: ["Akciğerler", "Lungs"], organs: ["Vücut Organları", "Body Organs"], pulse: ["Nabız", "Pulse"], perBeat: ["Bir Atışta", "In One Beat"], perMin: ["Bir Dakikada", "In One Minute"], perDay: ["Bir Günde", "In One Day"], beatsUnit: ["atış/dk", "beats/min"], ecg: ["Kalbin Elektrik Sinyali (EKG)", "Electric Signal Of The Heart (ECG)"], litre: ["litre", "litres"],
  scene: ["Kalbin önden kesiti: {name}", "Section of the heart from the front: {name}"], sceneCircuit: ["Küçük ve büyük kan dolaşımı", "The lung and body circuits of the blood"],
  rightSide: ["Kişinin Sağı", "Person’s Right"], leftSide: ["Kişinin Solu", "Person’s Left"],
  scene3d: ["Atan gerçek kalp modeli: {name}", "Model of a real beating heart: {name}"],
  hint3d: ["Modeli sürükleyip çevirin. Nabzı artırın: kalbin dinlenme süresi kısalır, pompalanan kan artar.", "Drag to turn the model. Raise the pulse: the heart rests for less time and pumps more blood."],
  hint: ["Nabzı artırın: kalbin dinlenme süresi kısalır, pompalanan kan artar.", "Raise the pulse: the heart rests for less time and pumps more blood."],
  note: ["3B model gerçek vücut taramalarından yapılmıştır (BodyParts3D, © The Database Center for Life Science, CC BY 4.0); hareketi, renkleri ve kan hücrelerinin büyüklüğü şematiktir. Kesit çizimi basitleştirilmiştir: damarların yeri ve kalınlığı ölçekli değildir, iki yarım ay kapakçığı aynı düzlemde çizilmiştir. Mavi, oksijeni az kan demektir; gerçekte o da koyu kırmızıdır. Değerler sağlıklı, antrenmansız bir yetişkin içindir; çocuklarda nabız daha yüksektir. EKG şematiktir, tanı için kullanılmaz. Tıbbi bilgi yerine geçmez.", "The 3D model is made from real body scans (BodyParts3D, © The Database Center for Life Science, CC BY 4.0); its movement, colours and the size of the blood cells are schematic. The section drawing is simplified: the place and width of the vessels are not to scale and the two semilunar valves are drawn in one plane. Blue means blood with little oxygen; it is really dark red. Values are for a healthy, untrained adult; children have a faster pulse. The ECG is schematic and not for diagnosis. This is not medical advice."],
};
const activities = { sleep: 55, calm: 70, walk: 100, run: 150 };
const fields = settings({ view: oneOf("model", "heart", "circuit"), open: flag, chest: flag, bpm: range(40, 180, 5), slow: flag, names: flag, loop: oneOf("all", "small", "big") });
// The clock counts beats.
const rateOf = (s) => (s.bpm / 60) * (s.slow ? 0.25 : 1);
const extras = { open: true, chest: false, turned: null };
const goodView = (view) => view === null || (Array.isArray(view) && view.length === 6 && view.every((v) => Number.isFinite(v) && Math.abs(v) < 200));
export const def = {
  id: "heart",
  words,
  quiet: ["turned"],
  initial: () => ({ ...extras, view: "model", bpm: 70, slow: true, names: true, loop: "all", clock: started({ at: 0, since: null }, serverNow()) }),
  check(saved) {
    const s = { ...extras, ...saved };
    return fields.check(s) && goodView(s.turned) && goodClock(s.clock) ? s : null;
  },
  reduce(s, action, value) {
    const now = serverNow();
    const put = (key, to) => {
      const next = fields.put(s, key, to);
      if (next === s || s.clock.since === null) return next;
      return { ...next, clock: started(paused(s.clock, now, rateOf(s)), now) };
    };
    if (action === "start") return s.clock.since === null ? { ...s, clock: started(s.clock, now) } : s;
    if (action === "pause") return s.clock.since === null ? s : { ...s, clock: paused(s.clock, now, rateOf(s)) };
    if (action === "activity") return Object.hasOwn(activities, value) ? put("bpm", activities[value]) : s;
    if (action === "turned") return goodView(value) ? { ...s, turned: value } : s;
    const next = put(action, value);
    return action === "chest" && next !== s ? { ...next, turned: null } : next;
  },
  controls: (s, w) => [
    runButton(w, s.clock.since !== null),
    { id: "activity", type: "choice", label: w("activity"), value: Object.keys(activities).find((id) => activities[id] === s.bpm) ?? "", options: Object.keys(activities).map((id) => ({ id, label: w(id) })) },
    ...fields.controls(s, w, ["view", s.view === "model" && "open", s.view === "circuit" && "loop", "slow", "bpm", s.view !== "circuit" && "names", s.view === "model" && "chest"]),
  ],
};

const RED = "#e0393e";
const BLUE = "#3f74d8";
const wallRed = "#a8282f";
const wallBlue = "#274c9b";

// The two circuits as a figure of eight. Left in the picture: blood with little oxygen.
const loops = {
  small: track([[345, 208], [352, 176], [358, 140], [346, 112], [290, 106], [252, 84], [262, 52], [318, 44], [370, 56], [422, 44], [478, 52], [488, 84], [462, 112], [420, 130], [408, 158]]),
  big: track([[408, 158], [404, 200], [414, 236], [470, 250], [520, 268], [518, 302], [450, 308], [370, 296], [290, 308], [222, 302], [214, 262], [226, 206], [262, 166], [330, 160]]),
};
const changes = { small: [0.34, 0.66], big: [0.38, 0.7] }; // where the capillaries are
function Circuits({ s, w, beats }) {
  const tone = (loop, part) => { const [a, b] = changes[loop]; const k = Math.min(1, Math.max(0, (part - a) / (b - a))); return loop === "small" ? blend(BLUE, RED, k) : blend(RED, BLUE, k); };
  return (
    <g>
      <defs><Ball id="bi-lung" light="#fde2e4" color="#f6b3bd" dark="#dd8795" /><Ball id="bi-muscle2" light="#e58d80" color="#c65a54" dark="#8c2f37" /></defs>
      <path d="M370 -4V26M370 24Q368 34 340 40M370 24Q372 34 400 40" fill="none" stroke="#7fa7bd" strokeWidth="13" strokeLinecap="round" /><path d="M370 -4V26M370 24Q368 34 340 40M370 24Q372 34 400 40" fill="none" stroke="#e2f1f8" strokeWidth="8" strokeLinecap="round" strokeDasharray="6 2" />
      <g fill="url(#bi-lung)" fillOpacity=".93" stroke="#b0596b" strokeWidth="2.5"><path d="M350 24C318 -2 262 14 232 102Q286 92 344 106Q352 70 350 24Z" /><path d="M390 24C422 -2 478 14 508 102Q454 92 410 106Q386 92 398 74Q388 60 390 24Z" /></g>
      <path d="M200 316C186 270 230 246 290 258Q370 268 450 258C510 246 556 270 540 316Q370 334 200 316Z" fill="#fdebd8" stroke="#d9a777" strokeWidth="2.5" />
      <path d="M318 148C296 166 306 206 350 226C372 236 392 236 408 224C440 204 446 166 424 146C404 130 384 134 371 146C358 132 336 134 318 148Z" fill="url(#bi-muscle2)" stroke="#6d1f29" strokeWidth="2.5" />
      <g strokeWidth="2"><path d="M322 154q20 -12 40 0v20h-42z" fill={BLUE} stroke={wallBlue} /><path d="M320 180h42v38q-36 -8 -42 -38z" fill={BLUE} stroke={wallBlue} /><path d="M380 154q20 -12 40 0l2 20h-42z" fill={RED} stroke={wallRed} /><path d="M380 180h42q-4 32 -34 42l-8 -2z" fill={RED} stroke={wallRed} /></g>
      {Object.entries(loops).map(([id, line]) => (
        <g key={id} opacity={s.loop === "all" || s.loop === id ? 1 : 0.16} style={{ transition: "opacity .3s" }} fill="none">
          {Array.from({ length: 44 }, (_, n) => { const pts = [0, 0.5, 1.08].map((m) => line.at((n + m) / 44)); const [a, b] = changes[id]; const thin = n / 44 > a && n / 44 < b; return <path key={n} d={`M${pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L")}`} stroke={tone(id, n / 44)} strokeWidth={thin ? 8 : 15} strokeLinecap={thin ? "butt" : "round"} />; })}
          {Array.from({ length: 30 }, (_, n) => { const [x, y, turn] = line.at(fraction(beats * 0.07 + n / 30)); return <ellipse key={n} cx={x} cy={y} rx="4.6" ry="3" transform={`rotate(${turn} ${x} ${y})`} fill="#fff" opacity=".85" />; })}
          {[0.2, 0.8].map((at) => { const [x, y, turn] = line.at(at); return <path key={at} d="M-9 -12L12 0L-9 12Z" transform={`translate(${x} ${y}) rotate(${turn})`} fill={tone(id, at)} stroke="#fff" strokeWidth="2" />; })}
        </g>
      ))}
      <T x="560" y="106" anchor="start" style={{ fontSize: 16 }} halo>{w("lungs")}</T><T x="370" y="280" style={{ fontSize: 16 }} halo>{w("organs")}</T>
      {[["O₂", 556, 46, 512, 64, "#be123c"], ["CO₂", 184, 46, 230, 64, "#1d4ed8", true]].map(([text, x, y, x2, y2, color, out]) => <g key={text}><T x={x} y={y} color={color} style={{ fontSize: 19 }}>{text}</T><Arrow x1={out ? x2 : x - 8} y1={out ? y2 : y + 8} x2={out ? x + 10 : x2} y2={out ? y + 8 : y2} color={color} width={4} /></g>)}
      <Arrow x1={528} y1={284} x2={574} y2={266} color="#be123c" width={4} /><T x="596" y="266" color="#be123c" style={{ fontSize: 19 }}>O₂</T>
      <Arrow x1={164} y1={264} x2={210} y2={284} color="#1d4ed8" width={4} /><T x="140" y="266" color="#1d4ed8" style={{ fontSize: 19 }}>CO₂</T>
    </g>
  );
}
const Flat = lazy(() => import("./heartFlat"));
const make = async (stage, THREE) => (await import("./heart3d")).default(stage, THREE);
make.warm = () => Promise.all([bodyFile("circulation"), import("./heart3d")]);
const homes = { heart: { at: [0.05, 0.0, 0], far: 7.1, turn: 0.16, tilt: 0.42, wide: 1.1 }, chest: { at: [0, -0.6, 0], far: 25, turn: 0.1, tilt: 0.1, wide: 1.1 } };
// Where the lines of the names end, in the scan (./heart3d.js turns metres into the scene's units).
const MID = [0.018, 1.312, 0.014];
const places = {
  whole: { svc: [-0.014, 1.372, 0.02], aorta: [0.006, 1.37, 0.032], pa: [0.029, 1.35, 0.045], ra: [-0.027, 1.312, 0.045], rv: [0.01, 1.285, 0.068], lv: [0.071, 1.285, 0.045], la: [0.057, 1.325, 0.03], coronary: [0.045, 1.3, 0.066], ivc: [-0.013, 1.235, 0.02] },
  open: { svc: [-0.014, 1.372, 0.018], aorta: [0.0085, 1.364, 0.03], pa: [0.033, 1.354, 0.03], ra: [-0.022, 1.315, 0.014], rv: [0.01, 1.28, 0.03], lv: [0.05, 1.281, 0.014], la: [0.032, 1.33, -0.015], tri: [-0.002, 1.293, 0.032], mitral: [0.034, 1.303, 0.01], semi: [0.0195, 1.326, 0.019], pv: [0.07, 1.296, -0.012], ivc: [-0.013, 1.235, 0.02] },
};
for (const set of Object.values(places)) for (const id of Object.keys(set)) set[id] = set[id].map((v, n) => (v - MID[n]) * 20);
const now = (s) => { const beats = elapsed(s.clock, serverNow(), rateOf(s)); return { beats, b: beat(s.bpm, fraction(beats)) }; };

export default function Heart() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const running = s.clock.since !== null;
  useRedraw(running);
  const { beats, b } = now(s);
  const phase = fraction(beats);
  const data = useMemo(() => ({ read: () => now(s), running: s.clock.since !== null, open: s.open, chest: s.chest }), [s]);
  const inside = s.view !== "circuit";
  const flat = <Suspense fallback={null}><Flat s={s} w={w} b={b} beats={beats} /></Suspense>;
  const names = s.names && !s.chest ? Object.entries(places[s.open ? "open" : "whole"]).map(([id, at]) => ({ id, text: w(id), at })) : [];
  const span = 4; // beats on the strip
  const signal = Array.from({ length: 401 }, (_, n) => { const at = beats - span + (span * n) / 400; return `${(n * 1.85).toFixed(1)},${(52 - ecg(s.bpm, fraction(at)) * 38).toFixed(1)}`; }).join(" ");
  return (
    <Lab tool={tool} drag={{ x: "bpm" }} more={["names", "chest"]} hint={w(s.view === "model" ? "hint3d" : "hint")} note={w("note")}>
      {inside ? <p className="lab-sc-say" role="status" aria-live="off" style={{ minHeight: "1.7rem" }}><b>{w(b.stage)}</b><span>{w(`${b.stage}Text`)}</span></p> : null}
      {s.view === "model" ? (
        <Model make={make} data={data} home={homes[s.chest ? "chest" : "heart"]} view={s.turned} onView={tool.watching ? undefined : (view) => act("turned", view)} names={names} tall={0.66} label={w("scene3d", { name: w(b.stage) })} flat={flat} />
      ) : inside ? flat : <Scene width={740} height={334} crop={[120, 0, 500, 334]} label={w("sceneCircuit")} style={{ background: "linear-gradient(#f5faff, #fffaf5)" }}><Circuits s={s} w={w} beats={beats} /></Scene>}
      {inside ? (
        <Canvas width={740} height={76} label={w("ecg")} style={{ background: "#fff8f8" }}>
          <path d={Array.from({ length: 37 }, (_, n) => `M${n * 20} 0V76`).join("") + [18, 38, 58].map((y) => `M0 ${y}H740`).join("")} stroke="#fbdcdc" strokeWidth="1" />
          <polyline points={signal} fill="none" stroke="#dc2626" strokeWidth="2.8" strokeLinejoin="round" /><circle cx="740" cy={52 - ecg(s.bpm, phase) * 38} r="6" fill="#dc2626" />
          <T x="10" y="17" anchor="start" soft halo size="s" className="lab-sc-wide">{w("ecg")}</T>
        </Canvas>
      ) : <div className="lab-bi-pair">{["small", "big"].map((id) => <p key={id} className="lab-bi-route" data-dim={s.loop !== "all" && s.loop !== id ? "" : undefined}><b>{w(id)}</b>{w(`${id}Text`)}</p>)}</div>}
      <Facts items={[{ label: w("pulse"), value: `${s.bpm} ${w("beatsUnit")}`, color: RED }, { label: w("perBeat"), value: `${stroke(s.bpm)} mL` }, { label: w("perMin"), value: `${number(perMinute(s.bpm))} ${w("litre")}` }, { label: w("perDay"), value: `${number(perMinute(s.bpm) * 1440, 0)} ${w("litre")}` }]} />
    </Lab>
  );
}
