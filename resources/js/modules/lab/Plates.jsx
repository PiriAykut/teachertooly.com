/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { PiArrowCounterClockwiseBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import { mix, mod, noise, on, smooth } from "./earth.logic";
import { kinds, millionYears, MOST, MY } from "./plates.logic";
import { clamp, elapsed, flag, goodClock, oneOf, range, settings, started, stopped } from "./science.logic";
import { Arrow, Facts, Lab, runButton, runWords, T, useNumber, useRedraw } from "./scienceParts";

const words = {
  ...runWords,
  kind: ["Hareket", "Movement"], subduct: ["Okyanus – Kıta", "Ocean – Continent"], collide: ["Kıta – Kıta", "Continent – Continent"], diverge: ["Uzaklaşma", "Moving Apart"], slide: ["Yanal Kayma", "Sliding Past"],
  restart: ["Başa Sar", "Rewind"], moved: ["Levhaların Aldığı Yol (km)", "Distance Moved (km)"], speed: ["Hız (cm/yıl)", "Speed (cm/year)"], labels: ["Adları Göster", "Show Names"],
  subductTitle: ["Dalma-Batma", "Subduction"], subductText: ["Yoğun okyanus levhası kıtanın altına dalar: hendek, yanardağlar ve derin depremler oluşur.", "The dense ocean plate sinks under the continent, making a trench, volcanoes and deep earthquakes."],
  collideTitle: ["Kıtaların Çarpışması", "Continents Collide"], collideText: ["İki kıta da mantoya dalamaz; aradaki deniz kapanır, tabakalar kıvrılıp yükselir.", "Neither continent can sink; the sea between them closes and the layers fold and rise."],
  divergeTitle: ["Levhaların Uzaklaşması", "Plates Move Apart"], divergeText: ["Aralanan yerden magma yükselir ve soğuyup yeni okyanus kabuğu olur.", "Magma rises in the gap, cools and becomes new ocean floor."],
  slideTitle: ["Yanal Atımlı Fay", "Strike-Slip Fault"], slideText: ["Levhalar yan yana kayar; kabuk oluşmaz, yok olmaz. Takılan fay kırılınca deprem olur.", "The plates slide past each other; no crust is made or lost. When the stuck fault breaks, there is an earthquake."],
  type: ["Sınır Türü", "Kind Of Boundary"], near: ["Yaklaşan", "Converging"], far: ["Uzaklaşan", "Diverging"], side: ["Yanal Kayan", "Transform"], example: ["Dünyadan Örnek", "Example On Earth"], subductEx: ["And Dağları", "The Andes"], collideEx: ["Himalayalar", "The Himalayas"], divergeEx: ["Atlas Okyanusu Ortası", "Mid-Atlantic Ridge"], slideEx: ["Kuzey Anadolu Fayı", "North Anatolian Fault"],
  time: ["Geçen Süre", "Time Passed"], my: ["{n} milyon yıl", "{n} million years"],
  ocean: ["Okyanus Levhası", "Ocean Plate"], land: ["Kıta Levhası", "Continental Plate"], mantle: ["Manto", "Mantle"], trench: ["Hendek", "Trench"], volcanoes: ["Yanardağlar", "Volcanoes"], mountains: ["Kıvrım Dağları", "Fold Mountains"], ridge: ["Okyanus Ortası Sırtı", "Mid-Ocean Ridge"], young: ["Genç Kabuk", "Young Crust"], old: ["Yaşlı Kabuk", "Old Crust"], fault: ["Fay", "Fault"], quakes: ["Depremler", "Earthquakes"], sea: ["Deniz", "Sea"], river: ["Ötelenmiş Akarsu", "Shifted River"],
  scene: ["Yer kabuğunun kesiti", "Section of the Earth’s crust"],
  note: ["Çizimler ölçekli değildir: dağlar, yanardağlar ve akarsuyun kayması abartılmıştır. Gerçek levhalar yılda birkaç santimetre, tırnağın uzama hızına yakın bir hızla hareket eder. Kuzey Anadolu Fayı’nda Anadolu levhası yılda yaklaşık 2–2,5 cm batıya kayar; fay yüzyıllarca takılıp kalır, hareket depremle birden olur. Hareket burada sürekliymiş gibi gösterilmiştir.", "The drawings are not to scale: mountains, volcanoes and the shift of the river are exaggerated. Real plates move a few centimetres a year, about as fast as fingernails grow. On the North Anatolian Fault the Anatolian plate moves west by about 2–2.5 cm a year; the fault stays stuck for centuries and moves suddenly in an earthquake. Here the movement is shown as if it were steady."],
};
const fields = settings({ kind: oneOf(...kinds), speed: range(1, 10), labels: flag });
const kmOf = (s, now) => clamp(elapsed(s.clock, now, s.speed * 10 * MY), 0, MOST);
export const def = {
  id: "plates",
  words,
  initial: () => ({ kind: "subduct", speed: 7, labels: true, clock: started(stopped(120), serverNow()) }),
  check: (s) => (fields.check(s) && goodClock(s.clock) && s.clock.at >= 0 && s.clock.at <= MOST ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    const km = kmOf(s, now);
    switch (action) {
      case "start": return on(s) && km < MOST ? s : { ...s, clock: started(stopped(km >= MOST ? 0 : km), now) };
      case "pause": return on(s) ? { ...s, clock: stopped(km) } : s;
      case "restart": return { ...s, clock: stopped() };
      case "moved": return Number.isFinite(value) ? { ...s, clock: stopped(clamp(value, 0, MOST)) } : s;
      case "kind": { const next = fields.put(s, action, value); return next === s ? s : { ...next, clock: started(stopped(), now) }; }
      case "speed": { const next = fields.put(s, action, value); return next === s || !on(s) ? next : { ...next, clock: started(stopped(km), now) }; }
      default: return fields.put(s, action, value);
    }
  },
  controls(s, w) {
    const km = kmOf(s, serverNow());
    return [
      runButton(w, on(s) && km < MOST), { id: "restart", type: "button", label: w("restart"), icon: PiArrowCounterClockwiseBold, disabled: km === 0 },
      ...fields.controls(s, w, ["kind", "speed"]),
      { id: "moved", type: "step", label: w("moved"), value: Math.round(km), min: 0, max: MOST, step: 10 },
      ...fields.controls(s, w, ["labels"]),
    ];
  },
};

const CRUST = "#5d6b7c"; // ocean crust: basalt
const LITH = "#8b7f86"; // the stiff top of the mantle under it
const Quake = ({ x, y, k = 1 }) => <path transform={`translate(${x} ${y}) scale(${k})`} d="M0 -9L2.6 -3L9 -2.6L4 1.6L6 8L0 4.4L-6 8L-4 1.6L-9 -2.6L-2.6 -3Z" fill="#fde047" stroke="#b91c1c" strokeWidth="1.8" />;
// A turning current in the mantle.
const Flow = ({ x, y, way, t }) => <g transform={`translate(${x} ${y}) scale(${way} 1)`} opacity=".55"><ellipse rx="92" ry="26" fill="none" stroke="#fed7aa" strokeWidth="4" strokeDasharray="16 12" strokeDashoffset={-t * 0.6} /><path d="M-8 -34L10 -26L-8 -18Z" fill="#fed7aa" /></g>;
function Tag({ x, y, children, to, dark = false }) {
  const wide = children.length * 8 + 20;
  return <g className="lab-sc-wide">{to && <><line x1={x} y1={y} x2={to[0]} y2={to[1]} stroke={dark ? "#0f172a" : "#fff"} strokeWidth="2" /><circle cx={to[0]} cy={to[1]} r="3.5" fill={dark ? "#0f172a" : "#fff"} /></>}<rect x={x - wide / 2} y={y - 13} width={wide} height="26" rx="13" fill="#0f172a" opacity=".82" /><T x={x} y={y + 5} size="s" color="#fff">{children}</T></g>;
}

function Subduct({ km, tag, w }) {
  const p = km / MOST;
  // The path of the plate: level, a bend, then down at 45 degrees.
  const [bend, R] = [318, 130];
  const at = (far, off = 0) => {
    if (far < bend) return [far, 142 + off];
    const a = (far - bend) / R;
    if (a < Math.PI / 4) return [bend + (R - off) * Math.sin(a), 142 + R - (R - off) * Math.cos(a)];
    const more = (far - bend - (R * Math.PI) / 4) * Math.SQRT1_2;
    return [bend + (R - off) * Math.SQRT1_2 + more, 142 + R - (R - off) * Math.SQRT1_2 + more];
  };
  const end = 410 + p * 190;
  const strip = (a, b, off) => { const out = []; for (let far = a; far < b; far += 8) out.push(at(far, off)); out.push(at(b, off)); return out.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join("L"); };
  const slab = (top, low) => `M${strip(-20, end, top)}L${strip(-20, end, low).split("L").reverse().join("L")}Z`;
  const high = 18 + 62 * smooth(0, 0.9, p);
  const melt = smooth(0.25, 0.6, p);
  const cones = [[560, 1], [622, 0.8], [506, 0.66]];
  return (
    <>
      <path d="M0 108H440L400 162H0Z" fill="#3b93d6" /><path d="M0 108H406" stroke="#a5d8f7" strokeWidth="3" />
      <path d="M388 156Q398 112 430 106Q470 98 800 100V246H470Q440 220 388 156Z" fill="#8f8790" />
      <path d={`M388 156Q398 112 430 106Q460 ${100 - high * 0.3} 500 ${100 - high * 0.5}T620 ${98 - high * 0.35}T720 102H800V190H446Q410 178 388 156Z`} fill="#c9a06f" />
      <path d={`M398 128Q404 108 430 105Q460 ${99 - high * 0.3} 500 ${99 - high * 0.5}T620 ${97 - high * 0.35}T720 101H800V110H720Q660 ${112 - high * 0.3} 620 ${108 - high * 0.3}T500 ${112 - high * 0.45}T430 117Z`} fill="#6fa660" />
      <path d={slab(0, 52)} fill={LITH} /><path d={slab(0, 15)} fill={CRUST} /><path d={slab(-5, 1)} fill="#d8c48f" />
      {Array.from({ length: 14 }, (_, n) => { const far = mod(n * 46 + km * 1.1, 644) - 20; if (far > end - 4) return null; const [a, b] = [at(far, 2), at(far, 50)]; return <line key={n} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#3f3842" strokeWidth="2" opacity=".4" />; })}
      {cones.map(([x, k], n) => {
        const grown = k * smooth(0.3 + n * 0.08, 0.85, p);
        const base = 102 - high * (n === 0 ? 0.42 : n === 1 ? 0.35 : 0.5);
        return (
          <g key={x}>
            {melt > 0 && Array.from({ length: 4 }, (_, m) => { const u = mod(km * 0.012 + m / 4 + n * 0.13, 1); return <ellipse key={m} cx={mix(x - 26, x, u)} cy={mix(Math.min(330, 142 + (x - 340) * 0.78), base - 10, u)} rx={7 * k + 2} ry={10 * k + 2} fill="#fb7a26" opacity={melt * (u > 0.94 ? 0 : 0.95)} />; })}
            {grown > 0.02 && <><path d={`M${x - 44 * grown} ${base + 8}Q${x - 14 * grown} ${base - 20 * grown} ${x - 7 * grown} ${base - 52 * grown}H${x + 7 * grown}Q${x + 14 * grown} ${base - 20 * grown} ${x + 44 * grown} ${base + 8}Z`} fill="#6b4e42" /><path d={`M${x - 7 * grown} ${base - 52 * grown}h${14 * grown}l${3 * grown} ${14 * grown}l${-7 * grown} -5l${-6 * grown} 7l${-7 * grown} -6Z`} fill="#f97316" /></>}
            {grown > 0.5 && [0, 1, 2].map((m) => { const u = mod(km * 0.02 + m / 3 + n * 0.2, 1); return <circle key={m} cx={x + u * 26} cy={base - 52 * grown - 6 - u * 22} r={5 + u * 9} fill="#64748b" opacity={0.6 * (1 - u)} />; })}
          </g>
        );
      })}
      {p > 0.03 && [360, 410, 452, 496, 540].filter((far) => far < end - 8).map((far, n) => { const [x, y] = at(far, 4); return <Quake key={far} x={x} y={y} k={0.75 + 0.4 * Math.max(0, Math.sin(km * 0.13 + n * 1.9))} />; })}
      <Arrow x1={110} y1={222} x2={190} y2={222} color="#fff" width={10} head={26} />
      {tag && <><Tag x={110} y={172}>{w("ocean")}</Tag><Tag x={710} y={150}>{w("land")}</Tag><Tag x={330} y={72} to={[388, 138]} dark>{w("trench")}</Tag>{p > 0.45 && <Tag x={700} y={36} to={[578, 50]} dark>{w("volcanoes")}</Tag>}<Tag x={250} y={262} to={[388, 176]}>{w("quakes")}</Tag></>}
    </>
  );
}

function Collide({ km, tag, w }) {
  const p = km / MOST;
  const shut = smooth(0, 0.42, p); // the sea closes
  const k = smooth(0.34, 1, p); // the mountains rise
  const edge = 92 * (1 - shut);
  const wide = mix(60, 168, k);
  // A layer's height near the middle: folds that grow.
  const fold = (x, level) => {
    const u = (x - 400) / wide;
    const hump = Math.exp(-u * u * 1.6);
    return -k * hump * (mix(104, -78, level) + Math.sin(u * 9 + level) * mix(20, 9, level));
  };
  const line = (level, from, to) => { const out = []; for (let x = from; x <= to; x += 6) out.push(`${x},${(mix(112, 196, level) + fold(x, level)).toFixed(1)}`); return out; };
  const tones = ["#77a565", "#d9b380", "#b98a5e", "#d3a877", "#a67651", "#c29a72"];
  const half = (from, to, key) => (
    <g key={key}>
      <path d={`M${line(0.85, from, to).join("L")}L${key === "left" ? `400,${236 + k * 44}Q330,${236 + k * 40} 230,236L${from},236` : `${to},236L570,236Q470,${236 + k * 40} 400,${236 + k * 44}`}Z`} fill={LITH} />
      {[0, 0.1, 0.3, 0.5, 0.7, 0.85].map((level, n, all) => <path key={level} d={`M${line(level, from, to).join("L")}L${line(all[n + 1] ?? 1, from, to).reverse().join("L")}Z`} fill={tones[n]} stroke="#6b4634" strokeWidth=".8" strokeOpacity=".4" />)}
    </g>
  );
  const snow = k > 0.55 && line(0, 318, 482).filter((_, n) => n % 1 === 0).map((point) => point.split(",").map(Number)).filter(([, y]) => y < 56);
  return (
    <>
      {edge > 1 && <><path d={`M${400 - edge} 118H${400 + edge}L${400 + edge * 0.55} 158H${400 - edge * 0.55}Z`} fill="#3b93d6" /><path d={`M${400 - edge - 14} 152H${400 + edge + 14}V172H${400 - edge - 14}Z`} fill={CRUST} /><path d={`M${400 - edge * 0.8} 150Q400 166 ${400 + edge * 0.8} 150L${400 + edge} 158H${400 - edge}Z`} fill="#d8c48f" /></>}
      <g transform={`translate(${-edge} 0)`}>{half(-20 - 0, 400, "left")}</g><g transform={`translate(${edge} 0)`}>{half(400, 820, "right")}</g>
      {snow && snow.length > 2 && <path d={`M${snow.map((one) => one.join(",")).join("L")}L${snow.map(([x, y]) => `${x},${(y + 7 + noise(x) * 9).toFixed(1)}`).reverse().join("L")}Z`} fill="#fff" />}
      {[60, 130, 196, 620, 690, 752].map((x, n) => <g key={x} transform={`translate(${x + (x < 400 ? -edge : edge) * 0.9} ${112 + fold(x, 0)})`}><rect x="-2" y="-8" width="4" height="10" fill="#6b4a2b" /><path d={`M0 ${-32 - (n % 3) * 4}L10 -7H-10Z`} fill="#2f7a3e" /></g>)}
      {k > 0.05 && [[372, 170], [430, 150], [400, 205], [350, 128], [455, 192]].map(([x, y], n) => <Quake key={x} x={x} y={y} k={0.7 + 0.5 * Math.max(0, Math.sin(km * 0.12 + n * 2.1))} />)}
      <Arrow x1={88} y1={216} x2={168} y2={216} color="#fff" width={10} head={26} /><Arrow x1={712} y1={216} x2={632} y2={216} color="#fff" width={10} head={26} />
      {tag && <><Tag x={128} y={162}>{w("land")}</Tag><Tag x={672} y={162}>{w("land")}</Tag>{edge > 20 && <Tag x={400} y={70} to={[400, 126]} dark>{w("sea")}</Tag>}{k > 0.4 && <Tag x={606} y={34} to={[440, 46]} dark>{w("mountains")}</Tag>}</>}
    </>
  );
}

function Diverge({ km, tag, w }) {
  // New floor since the start, on each side; its stripes are as old as they are far away.
  const grown = km * 0.72;
  const bed = (far) => 150 - 34 * Math.exp(-far / 70) + Math.min(14, far * 0.03);
  const side = (way) => {
    const X = (far) => 400 + way * far;
    const piece = (a, b, top, low, fill, key) => { const out = []; for (let far = a; far < b; far += 10) out.push(far); out.push(b); return <path key={key} d={`M${out.map((far) => `${X(far).toFixed(1)},${(bed(far) + top(far)).toFixed(1)}`).join("L")}L${out.reverse().map((far) => `${X(far).toFixed(1)},${(bed(far) + low(far)).toFixed(1)}`).join("L")}Z`} fill={fill} />; };
    const stripes = [];
    for (let n = 0; n * 36 < grown; n += 1) { const [b, a] = [grown - n * 36, Math.max(0, grown - (n + 1) * 36)]; stripes.push(piece(a, b, () => 0, () => 17, `hsl(${mix(18, 212, Math.min(1, b / 330))} ${mix(70, 24, Math.min(1, b / 200))}% ${n % 2 ? 46 : 56}%)`, `s${n}`)); }
    return (
      <g key={way}>
        {piece(0, 420, () => 14, (far) => 20 + 52 * Math.min(1, far / 220), LITH, "lith")}
        {piece(Math.min(grown, 419), 420, () => 0, () => 17, CRUST, "old")}{stripes}
      </g>
    );
  };
  return (
    <>
      <rect y="66" width="800" height="130" fill="url(#ea-pl-sea)" /><path d="M0 66q20 -6 40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0" fill="none" stroke="#e0f2fe" strokeWidth="3" />
      <path d="M400 110Q470 210 560 262H240Q330 210 400 110Z" fill="url(#ea-pl-melt)" />
      {[-1, 1].map((way) => <path key={way} d={`M${Array.from({ length: 43 }, (_, n) => `${400 + way * n * 10},${(bed(n * 10) + 8).toFixed(1)}`).join("L")}L${400 + way * 420},262H400Z`} fill="#cf5a35" />)}
      <path d="M400 110Q470 210 560 262H240Q330 210 400 110Z" fill="url(#ea-pl-melt)" />
      {side(-1)}{side(1)}
      <path d="M391 118Q396 210 340 268H460Q404 210 409 118Z" fill="#fb7a26" opacity=".95" /><path d="M396 118Q400 190 380 268H420Q400 190 404 118Z" fill="#fde68a" />
      {[0, 1, 2, 3, 4].map((n) => { const u = mod(km * 0.014 + n / 5, 1); return <circle key={n} cx={400 + (noise(n) - 0.5) * 44 * (1 - u)} cy={mix(262, 122, u)} r={6 - u * 2} fill="#fff3b0" opacity={0.9 * (1 - smooth(0.85, 1, u))} />; })}
      {[[368, 140], [434, 144]].map(([x, y], n) => <Quake key={x} x={x} y={y} k={0.6 + 0.4 * Math.max(0, Math.sin(km * 0.12 + n * 3))} />)}
      <Arrow x1={180} y1={204} x2={100} y2={204} color="#fff" width={10} head={26} /><Arrow x1={620} y1={204} x2={700} y2={204} color="#fff" width={10} head={26} />
      {tag && <><Tag x={400} y={38} to={[400, 112]} dark>{w("ridge")}</Tag>{grown > 90 && <Tag x={262} y={104} to={[358, 140]}>{w("young")}</Tag>}<Tag x={704} y={112} to={[744, 168]}>{w("old")}</Tag></>}
    </>
  );
}

function Slide({ km, tag, w }) {
  // Seen from the near side the far side goes to the right, whichever side one stands on.
  const go = km * 0.2;
  const [back, mid, front] = [58, 128, 206];
  const lean = 0.55; // how far the top slants
  const X = (x, y) => x + (front - y) * lean;
  const quad = (x1, x2, y1, y2) => `M${X(x1, y1)} ${y1}H${X(x2, y1)}L${X(x2, y2)} ${y2}H${X(x1, y2)}Z`;
  const block = (y1, y2, move, tone, key) => (
    <g key={key} transform={`translate(${move} 0)`}>
      <path d={quad(-280, 1000, y1, y2)} fill={tone} />
      {Array.from({ length: 17 }, (_, n) => <path key={n} d={quad(-270 + n * 74, -233 + n * 74, y1, y2)} fill="#fff" opacity=".07" />)}
      <path d={quad(250, 272, y1, y2)} fill="#3b9ae1" />
      <path d={quad(470, 488, y1, y2)} fill="#475569" /><path d={`M${X(479, y1)} ${y1}L${X(479, y2)} ${y2}`} stroke="#fff" strokeWidth="2" strokeDasharray="8 7" />
      {[-90, 40, 130, 340, 400, 590, 660, 790].map((x, n) => { const y = y1 + 26 + (n % 2) * 30; return <g key={x} transform={`translate(${X(x, y)} ${y})`}><rect x="-2" y="-6" width="4" height="8" fill="#6b4a2b" /><path d="M0 -30L10 -5H-10Z" fill="#2f7a3e" /></g>; })}
    </g>
  );
  return (
    <>
      <g>{block(back, mid, go, "#86b96f", "far")}</g>
      <path d={`M0 ${mid}H800`} stroke="#3f2a1e" strokeWidth="5" />
      <clipPath id="ea-pl-near"><rect y={mid} width="800" height="260" /></clipPath>
      <g clipPath="url(#ea-pl-near)">{block(mid, front, -go, "#a3c77a", "near")}</g>
      <rect y={front} width="800" height="18" fill="#b98a5e" /><rect y={front + 18} width="800" height="26" fill="#a67651" /><rect y={front + 44} width="800" height="30" fill={LITH} />
      {Array.from({ length: 13 }, (_, n) => <path key={n} d={`M${mod(n * 68 - go, 884) - 40} ${front + 2}l8 14l-6 14l9 12`} fill="none" stroke="#3f2a1e" strokeWidth="1.8" opacity=".35" />)}
      {km > 4 && [150, 330, 560, 690].map((x, n) => <Quake key={x} x={x} y={mid} k={0.5 + 0.8 * Math.max(0, Math.sin(km * 0.1 + n * 1.7))} />)}
      <Arrow x1={640} y1={92} x2={720} y2={92} color="#fff" width={10} head={26} /><Arrow x1={190} y1={176} x2={110} y2={176} color="#fff" width={10} head={26} />
      {tag && <><Tag x={170} y={30} to={[116, mid]} dark>{w("fault")}</Tag>{km > 120 && <Tag x={400} y={30} to={[X(261, 100) + go, 96]} dark>{w("river")}</Tag>}</>}
    </>
  );
}
const scenes = { subduct: Subduct, collide: Collide, diverge: Diverge, slide: Slide };

export default function Plates() {
  const tool = useTool(def);
  const { state: s, w } = tool;
  const number = useNumber(tool);
  const km = kmOf(s, serverNow());
  useRedraw(on(s) && km < MOST);
  const Scene = scenes[s.kind];
  const deep = s.kind === "diverge" ? [[170, 300, -1], [630, 300, 1]] : s.kind === "slide" ? [[190, 314, 1], [610, 314, 1]] : [[150, 300, 1], [690, 300, -1]];
  return (
    <Lab tool={tool} drag={{ x: "moved" }} more={["speed", "labels"]} note={w("note")}>
      <p className="lab-sc-say" role="status"><b>{w(`${s.kind}Title`)}</b><span>{w(`${s.kind}Text`)}</span></p>
      <Canvas width={800} height={340} label={`${w("scene")}: ${w(`${s.kind}Title`)}`}>
        <linearGradient id="ea-pl-sky" x2="0" y2="1"><stop offset="0" stopColor="#a9d8f3" /><stop offset="1" stopColor="#eef8fd" /></linearGradient>
        <linearGradient id="ea-pl-mantle" x2="0" y2="1"><stop offset="0" stopColor="#d9643a" /><stop offset="1" stopColor="#8f2416" /></linearGradient>
        <linearGradient id="ea-pl-sea" x2="0" y2="1"><stop offset="0" stopColor="#5fb4e8" /><stop offset="1" stopColor="#1d5f9e" /></linearGradient>
        <radialGradient id="ea-pl-melt" cy=".8"><stop offset="0" stopColor="#fdba74" /><stop offset="1" stopColor="#ea580c" stopOpacity=".2" /></radialGradient>
        <rect width="800" height="200" fill="url(#ea-pl-sky)" /><rect y="150" width="800" height="190" fill="url(#ea-pl-mantle)" />
        {deep.map(([x, y, way]) => <Flow key={x} x={x} y={y} way={way} t={km} />)}
        <Scene km={km} tag={s.labels} w={w} />
        <T x="16" y="328" anchor="start" size="s" color="#fff" className="lab-sc-wide">{w("mantle")}</T>
      </Canvas>
      <Facts items={[{ label: w("type"), value: w({ subduct: "near", collide: "near", diverge: "far", slide: "side" }[s.kind]) }, { label: w("example"), value: w(`${s.kind}Ex`) }, { label: w("time"), value: w("my", { n: number(millionYears(km, s.speed)) }) }]} />
    </Lab>
  );
}
