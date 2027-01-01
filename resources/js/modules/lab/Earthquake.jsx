/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { PiBackpackBold, PiHandPalmBold, PiPauseBold, PiPlayBold, PiPulseBold, PiUsersThreeBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import { on, runs } from "./earth.logic";
import "./earth.css";
import { arrivals, damage, energy, ground, intensity, length, PER_SECOND, VP, VS } from "./earthquake.logic";
import { clamp, elapsed, flag, goodClock, oneOf, range, settings, started, stopped } from "./science.logic";
import { Arrow, Facts, Lab, runWords, T, useNumber, useRedraw } from "./scienceParts";

const words = {
  ...runWords,
  shake: ["Depremi Başlat", "Start The Earthquake"], go: ["Sürdür", "Continue"], size: ["Büyüklük (M)", "Magnitude (M)"], depth: ["Derinlik (km)", "Depth (km)"], distance: ["Uzaklık (km)", "Distance (km)"], soil: ["Zemin", "Ground"], rock: ["Kaya", "Rock"], soft: ["Yumuşak (Alüvyon)", "Soft (Sediment)"], safety: ["Ne Yapmalıyız?", "What Should We Do?"],
  focus: ["İç Merkez (Odak)", "Focus"], epicentre: ["Dış Merkez", "Epicentre"], fault: ["Fay", "Fault"], p: ["P Dalgası", "P Wave"], s: ["S Dalgası", "S Wave"], strong: ["Dayanıklı", "Strong"], weak: ["Dayanıksız", "Weak"], graph: ["Sismograf Kaydı", "Seismograph Record"], second: ["sn", "s"],
  ready: ["Hazır", "Ready"], readyText: ["Depremi başlatıp dalgaların yerleşim yerine ulaşmasını izleyin.", "Start the earthquake and watch the waves reach the town."], moving: ["Dalgalar Yayılıyor", "The Waves Spread"], movingText: ["Kırılan faydan P ve S dalgaları her yöne yayılır. P dalgası daha hızlıdır.", "P and S waves spread from the broken fault in all directions. P waves are faster."],
  pHere: ["P Dalgası Ulaştı", "The P Wave Is Here"], pText: ["İlk gelen dalga zayıftır; asıl sarsıntı arkadan gelen S dalgasıyladır.", "The first wave is weak; the real shaking comes with the S wave behind it."], sHere: ["S Dalgası Ulaştı", "The S Wave Is Here"], sText: ["Zemini yana sallayan S dalgası daha yavaş ama daha güçlüdür.", "The S wave shakes the ground sideways; it is slower but stronger."],
  over: ["Uzaklık = {n} sn × {k} km ≈ {d} km", "Distance = {n} s × {k} km ≈ {d} km"], overText: ["P ile S dalgası arasındaki süre, depremin ne kadar uzakta olduğunu gösterir.", "The time between P and S waves tells how far away the earthquake was."],
  strength: ["Hissedilen Şiddet", "Intensity Felt"], gap: ["S – P Süresi", "S – P Time"], energy: ["M 5’e Göre Enerji", "Energy Compared With M 5"], times: ["{n} kat", "{n} ×"], strongHouse: ["Dayanıklı Bina", "Strong Building"], weakHouse: ["Dayanıksız Bina", "Weak Building"],
  d0: ["Hasar Yok", "No Damage"], d1: ["Hafif Hasar", "Light Damage"], d2: ["Orta Hasar", "Medium Damage"], d3: ["Ağır Hasar", "Heavy Damage"],
  before: ["Depremden Önce", "Before"], beforeText: ["Dolapları duvara sabitleyin. Deprem çantası hazırlayın, toplanma alanınızı öğrenin.", "Fix cupboards to the wall. Pack an emergency bag and learn where your assembly point is."], during: ["Deprem Sırasında", "During"], duringText: ["Çök, kapan, tutun. Pencereden uzak durun; merdivene ve asansöre koşmayın.", "Drop, cover, hold on. Keep away from windows; do not run to stairs or lifts."], after: ["Depremden Sonra", "After"], afterText: ["Sarsıntı bitince sakince çıkıp toplanma alanına gidin. Acil durumda 112’yi arayın.", "When the shaking stops, leave calmly and go to the assembly point. Call the emergency number if needed."],
  scene: ["Yerin kesiti, fay, deprem dalgaları ve iki bina", "Section of the ground with a fault, earthquake waves and two buildings"],
  note: ["Büyüklük, depremin enerjisini anlatır ve tektir; şiddet ise etkisidir, yere göre değişir. Dalga hızları ortalama alınmıştır (P: 6 km/sn, S: 3,5 km/sn). Şiddet ve hasar kaba bir kestirimdir; gerçek sonuç binaya, zemine ve faya bağlıdır. Binalar ve sarsıntı büyütülerek çizilmiştir, yüzey dalgaları gösterilmemiştir. Depremin zamanı önceden bilinemez; sağlam binalar ve hazırlık can kurtarır.", "Magnitude tells the energy of an earthquake and is one number; intensity is its effect and differs from place to place. Wave speeds are averages (P: 6 km/s, S: 3.5 km/s). Intensity and damage are rough estimates; the real outcome depends on the building, the ground and the fault. Buildings and shaking are enlarged, and surface waves are left out. Nobody can tell in advance when an earthquake will happen; sound buildings and being prepared save lives."],
};
const fields = settings({ size: range(4, 8, 0.1), depth: range(5, 40), distance: range(20, 200, 5), soil: oneOf("rock", "soft"), safety: flag });
const RATE = 4; // seconds of the earthquake in one second
const endOf = (s) => length(arrivals(s.distance, s.depth));
const timeOf = (s, now) => Math.min(endOf(s), elapsed(s.clock, now, RATE));
export const def = {
  id: "earthquake",
  words,
  initial: () => ({ size: 7, depth: 15, distance: 60, soil: "soft", safety: false, clock: started(stopped(6), serverNow()) }),
  check: (s) => (fields.check(s) && goodClock(s.clock) && s.clock.at >= 0 && s.clock.at <= 1000 ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    switch (action) {
      case "shake": return { ...s, clock: started(stopped(), now) };
      case "start": return timeOf(s, now) < endOf(s) ? runs(s, action, now, RATE) : s;
      case "pause": return on(s) ? { ...s, clock: stopped(timeOf(s, now)) } : s;
      default: return fields.put(s, action, value);
    }
  },
  controls(s, w) {
    const t = timeOf(s, serverNow());
    return [
      { id: "shake", type: "button", label: w("shake"), icon: PiPulseBold, main: true },
      t > 0 && t < endOf(s) && { id: on(s) ? "pause" : "start", type: "button", label: w(on(s) ? "pause" : "go"), icon: on(s) ? PiPauseBold : PiPlayBold },
      ...fields.controls(s, w, ["soil", "safety", "size", "distance", "depth"]),
    ];
  },
};

const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
const [EPI, TOP, KM] = [150, 118, 2.75];
const cracks = ["M-20 -12l8 -9l-5 -8l9 -9", "M12 -34l-7 -9l8 -7M20 -8l-9 -10l6 -6", "M-22 -52l12 9l-4 8M4 -2l-6 -14l9 -6l-7 -12M22 -60l-12 12"];
function House({ x, move, harm, face, roof, name, bend }) {
  const lean = harm === 3 ? 4 : 0;
  // Each floor goes a little further than the one below it.
  const at = (floor) => move * (1 + floor * bend) + lean * floor * 0.9;
  return (
    <g transform={`translate(${x} ${TOP + 2})`}>
      {[0, 1, 2, 3].map((n) => { const [a, b] = [at(n), at(n + 1)]; return <g key={n}><path d={`M${a - 27} ${-n * 17}L${b - 27} ${-(n + 1) * 17}H${b + 27}L${a + 27} ${-n * 17}Z`} fill={face} stroke={roof} strokeWidth="1.8" />{[-17, -4, 9].map((c) => <path key={c} d={`M${(a * 2 + b) / 3 + c} ${-n * 17 - 5}L${(a + b * 2) / 3 + c} ${-n * 17 - 13}h8L${(a * 2 + b) / 3 + c + 8} ${-n * 17 - 5}Z`} fill={n === 0 && c === -4 ? roof : "#e0f2fe"} stroke={roof} strokeWidth=".8" />)}</g>; })}
      <rect x={at(4) - 30} y="-73" width="60" height="6" rx="2" fill={roof} />
      {cracks.slice(0, harm).map((d) => <path key={d} d={d} transform={`translate(${at(2)} 0)`} fill="none" stroke="#1f2937" strokeWidth="2.6" strokeLinejoin="round" />)}
      <T x="0" y="-84" size="s" halo className="lab-sc-wide">{name}</T>
    </g>
  );
}

export default function Earthquake() {
  const tool = useTool(def);
  const { state: s, w } = tool;
  const number = useNumber(tool);
  const t = timeOf(s, serverNow());
  const times = arrivals(s.distance, s.depth);
  const end = endOf(s);
  useRedraw(on(s) && t < end);
  const strength = intensity(s.size, times.far, s.soil === "soft");
  const loud = clamp((strength - 1.5) / 7, 0.06, 1);
  const now = ground(t, times) * loud;
  const town = EPI + s.distance * KM;
  const [fx, fy] = [EPI, TOP + s.depth * KM];
  const hurt = t > times.s + 3;
  const [weak, strong] = [damage(strength, false), damage(strength, true)];
  const [X, mid] = [(at) => 62 + (at / end) * 722, 316];
  const line = [];
  for (let at = 0; at <= t; at += end / 620) line.push(`${X(at).toFixed(1)},${(mid - ground(at, times) * loud * 34).toFixed(1)}`);
  const gap = times.s - times.p;
  const stage = t === 0 ? ["ready", "readyText"] : t < times.p ? ["moving", "movingText"] : t < times.s ? ["pHere", "pText"] : t < end ? ["sHere", "sText"] : ["over", "overText"];
  const ring = (speed, color, width, key) => { const r = t * speed * KM; const shown = r > 0 && r < 760; return shown && <g key={key} opacity={1 - r / 900}><circle cx={fx} cy={fy} r={r} fill="none" stroke={color} strokeWidth={width} />{[10, 20].map((d) => r > d && <circle key={d} cx={fx} cy={fy} r={r - d} fill="none" stroke={color} strokeWidth={width * 0.45} opacity=".5" />)}</g>; };
  const move = now * 11;
  return (
    <Lab tool={tool} drag={{ y: "size", parts: { focus: { y: { id: "depth", span: -370 / KM } }, town: { x: { id: "distance", span: 800 / KM } } } }} more={["depth"]} note={w("note")}>
      <p className="lab-sc-say" role="status"><b>{w(stage[0], { n: number(gap), k: number(PER_SECOND), d: number(times.far, 0) })}</b><span>{w(stage[1])}</span></p>
      <Canvas width={800} height={370} label={w("scene")}>
        <linearGradient id="ea-eq-sky" x2="0" y2="1"><stop offset="0" stopColor="#bfe3f7" /><stop offset="1" stopColor="#f2f9fd" /></linearGradient>
        <linearGradient id="ea-eq-rock" x2="0" y2="1"><stop offset="0" stopColor="#c69c6d" /><stop offset=".45" stopColor="#a5754f" /><stop offset="1" stopColor="#6b4634" /></linearGradient>
        <clipPath id="ea-eq-ground"><rect y={TOP} width="800" height="142" /></clipPath>
        <rect width="800" height={TOP} fill="url(#ea-eq-sky)" />
        <path d={`M0 ${TOP}V82L60 48L120 88L190 62L270 104L380 76L470 108L590 84L690 104L800 78V${TOP}Z`} fill="#b7cfc4" opacity=".7" />
        <g clipPath="url(#ea-eq-ground)">
          <rect y={TOP} width="800" height="142" fill="url(#ea-eq-rock)" />
          <path d={`M0 ${TOP + 42}Q200 ${TOP + 32} 400 ${TOP + 44}T800 ${TOP + 38}M0 ${TOP + 88}Q200 ${TOP + 78} 400 ${TOP + 92}T800 ${TOP + 84}`} fill="none" stroke="#5b3b2b" strokeWidth="2" opacity=".35" />
          {s.soil === "soft" && <path d={`M${town - 130} ${TOP}H${town + 130}Q${town} ${TOP + 52} ${town - 130} ${TOP}Z`} fill="#e9d3a3" stroke="#b99b63" strokeWidth="1.5" />}
          <path d={`M${fx - (fy - TOP) * 0.35 - 2} ${TOP}L${fx + 142 * 0.35} ${fy + 142}`} stroke="#2b1712" strokeWidth="4" strokeDasharray="12 5" />
          {ring(VP, "#2563eb", 3.5, "p")}{ring(VS, "#dc2626", 6, "s")}
        </g>
        <rect y={TOP - 3} width="800" height="8" fill="#6ca65c" />
        <line x1={EPI} x2={EPI} y1={TOP} y2={fy} stroke="#fff" strokeWidth="2" strokeDasharray="4 5" />
        <path d={`M${EPI} ${TOP - 3}l-9 -17h18z`} fill="#dc2626" stroke="#fff" strokeWidth="1.5" /><T x={EPI} y={TOP - 27} size="s" halo>{w("epicentre")}</T>
        <g data-pull="focus" transform={`translate(${fx} ${fy})`}><circle r="26" fill="transparent" /><circle r={13 + 4 * Math.sin(t * 2)} fill="#fbbf24" opacity=".45" /><path d="M0 -12L3.5 -4L12 -3.5L5.5 2L8 11L0 6L-8 11L-5.5 2L-12 -3.5L-3.5 -4Z" fill="#fde047" stroke="#b91c1c" strokeWidth="2" /></g>
        <T x={fx - 20} y={Math.min(fy + 6, 252)} anchor="end" size="s" color="#fff" className="lab-sc-wide">{w("focus")}</T>
        <T x={town} y={TOP + 24} size="s" color="#3f2a1e" className="lab-sc-wide">{w(s.soil)}</T>
        <g data-pull="town"><House x={town - 38} move={move} harm={hurt ? strong : 0} bend={0.14} face="#dbeafe" roof="#1e40af" name={w("strong")} />
        <House x={town + 38} move={move * 1.15} harm={hurt ? weak : 0} bend={0.34} face="#fde7c8" roof="#9a5b1c" name={w("weak")} /></g>
        <rect x="598" y="196" width="192" height="58" rx="12" fill="#fff" opacity=".88" />
        {[["p", "#2563eb", 213], ["s", "#dc2626", 238]].map(([id, color, y]) => <g key={id}><line x1="612" x2="640" y1={y} y2={y} stroke={color} strokeWidth={id === "p" ? 4 : 6} /><T x="650" y={y + 5} anchor="start" size="s">{`${w(id)}: ${number(id === "p" ? VP : VS)} km/${w("second")}`}</T></g>)}
        <rect y="260" width="800" height="110" fill="#fffdf5" /><path d="M0 260H800" stroke="#cbd5e1" strokeWidth="2" />
        {Array.from({ length: end / 10 + 1 }, (_, n) => <g key={n}><line x1={X(n * 10)} x2={X(n * 10)} y1="278" y2="352" stroke="#e7dfc8" strokeWidth="1.5" /><T x={X(n * 10) - (n * 10 === end ? 8 : 0)} y="366" size="s" soft className="lab-sc-wide" style={{ fontSize: 12 }}>{n * 10}</T></g>)}
        <T x="62" y="275" anchor="start" size="s" soft className="lab-sc-wide">{`${w("graph")} (${w("second")})`}</T>
        <line x1="62" x2="784" y1={mid} y2={mid} stroke="#d6ccb0" />
        {[["p", times.p, "#2563eb"], ["s", times.s, "#dc2626"]].map(([id, at, color]) => t >= at && <g key={id}><line x1={X(at)} x2={X(at)} y1="280" y2="352" stroke={color} strokeWidth="2.5" /><T x={X(at) - 6} y="292" anchor="end" color={color} style={{ fontWeight: 800 }}>{id.toUpperCase()}</T></g>)}
        {t >= times.s && <><Arrow x1={(X(times.p) + X(times.s)) / 2} y1={346} x2={X(times.s) - 2} y2={346} color="#475569" width={2} head={8} /><Arrow x1={(X(times.p) + X(times.s)) / 2} y1={346} x2={X(times.p) + 2} y2={346} color="#475569" width={2} head={8} /></>}
        {line.length > 1 && <polyline points={line.join(" ")} fill="none" stroke="#0f172a" strokeWidth="1.8" strokeLinejoin="round" />}
        <path d={`M14 ${mid - now * 34}h${X(t) - 22}`} stroke="#64748b" strokeWidth="2" opacity=".35" /><rect x="8" y={mid - now * 34 - 11} width="34" height="22" rx="5" fill="#475569" /><path d={`M${X(t) + 9} ${mid - now * 34 - 5}l-9 5l9 5z`} fill="#dc2626" />
      </Canvas>
      {s.safety ? (
        <ul className="lab-ea-steps">
          {[["before", PiBackpackBold], ["during", PiHandPalmBold], ["after", PiUsersThreeBold]].map(([id, Icon]) => <li key={id}><Icon aria-hidden="true" /><b>{w(id)}</b><span>{w(`${id}Text`)}</span></li>)}
        </ul>
      ) : <Facts items={[{ label: w("strength"), value: ROMAN[Math.round(strength)] }, { label: w("gap"), value: `${number(gap)} ${w("second")}` }, { label: w("energy"), value: w("times", { n: number(energy(s.size), s.size < 6 ? 1 : 0) }) }, { label: w("strongHouse"), value: w(`d${strong}`), color: "#1e40af" }, { label: w("weakHouse"), value: w(`d${weak}`), color: "#9a5b1c" }]} />}
    </Lab>
  );
}
