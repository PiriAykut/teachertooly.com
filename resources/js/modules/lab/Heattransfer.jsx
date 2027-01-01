/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./fields.css";
import { useMemo, useReducer, useRef } from "react";
import { PiArrowCounterClockwiseBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas, stillness, useFrame } from "../kit/ui";
import useTool from "../kit/useTool";
import { canAt, cans, HOT, LONG, makeDrops, meltsAt, moveDrops, PINS, rodAt, rods, ROOM } from "./heattransfer.logic";
import { clamp, elapsed, flag, goodClock, oneOf, paused, range, settings, started, stopped, within } from "./science.logic";
import { Arrow, Facts, Lab, runButton, runWords, Spot, T, useNumber, useRedraw } from "./scienceParts";

const words = {
  ...runWords, topic: ["Yol", "Way"], conduction: ["İletim", "Conduction"], convection: ["Konveksiyon", "Convection"], radiation: ["Işıma", "Radiation"], again: ["Baştan Al", "From The Start"],
  rod: ["Tanecikleri Gösterilen Çubuk", "Rod Whose Particles Are Shown"], copper: ["Bakır", "Copper"], aluminium: ["Alüminyum", "Aluminium"], iron: ["Demir", "Iron"], glass: ["Cam", "Glass"],
  scene: ["Düzenek", "Set-Up"], pot: ["Isıtılan Su", "Heated Water"], room: ["Kaloriferli Oda", "Room With A Radiator"], coast: ["Deniz Ve Kara", "Sea And Land"], night: ["Gece", "Night"], power: ["Isıtma Gücü", "Heating Power"],
  distance: ["Lambaya Uzaklık (cm)", "Distance From The Lamp (cm)"], black: ["Mat Siyah", "Matt Black"], white: ["Beyaz", "White"], shiny: ["Parlak Metal", "Shiny Metal"],
  conductionText: ["Isı, katılarda tanecikten taneciğe titreşimle geçer. Mum eriyince iğne düşer: metaller ısıyı camdan çok daha hızlı iletir.", "In solids heat passes from particle to particle as vibration. A pin falls when its wax melts: metals conduct far faster than glass."],
  potText: ["Isınan su genleşir, yoğunluğu azalır ve yükselir; soğuk su onun yerine iner. Isıyı akan su taşır.", "Heated water expands, gets less dense and rises; cold water sinks in its place. The moving water carries the heat."],
  roomText: ["Kaloriferin ısıttığı hava yükselir, tavandan dolaşır, soğuyunca alçalır. Odanın tamamı böyle ısınır.", "Air heated by the radiator rises, moves along the ceiling and sinks as it cools. That is how the whole room warms up."],
  dayText: ["Gündüz kara denizden çabuk ısınır. Kara üstündeki hava yükselir, yerine denizden serin hava gelir: deniz meltemi.", "By day the land warms faster than the sea. Air rises over the land and cool air comes in from the sea: a sea breeze."],
  nightText: ["Gece kara denizden çabuk soğur. Hava bu kez deniz üstünde yükselir, rüzgâr karadan denize eser: kara meltemi.", "At night the land cools faster than the sea. Air now rises over the sea and the wind blows from land to sea: a land breeze."],
  radiationText: ["Işıma için maddeye gerek yoktur; Güneş’in ısısı boşluktan böyle gelir. Koyu ve mat yüzeyler ışımayı daha çok soğurur, parlak yüzeyler yansıtır.", "Radiation needs no matter; the Sun’s heat reaches us through empty space. Dark matt surfaces absorb more of it, shiny ones reflect it."],
  time: ["Geçen Süre", "Time Passed"], minutes: ["{n} dk", "{n} min"], fallen: ["{name}: Düşen İğne", "{name}: Pins Fallen"], far: ["Uç Sıcaklığı", "Far End"], particles: ["{name} çubuğun tanecikleri", "Particles of the {name} rod"],
  sea: ["Deniz", "Sea"], land: ["Kara", "Land"], hot: ["Sıcak", "Warm"], cold: ["Soğuk", "Cool"], conductScene: ["Aynı ısıtıcıya bağlı dört çubuk; mumla tutturulmuş iğneler", "Four rods on one heater, with pins held by wax"], convectScene: ["Isınan ve soğuyan akışkanın dolaşması", "A fluid going round as it warms and cools"], radiateScene: ["Isı lambasının altında üç kutu ve termometreleri", "Three cans with thermometers under heat lamps"],
  hint: ["Taneciklerini görmek için bir çubuğa dokunun.", "Tap a rod to see its particles."],
  note: ["Deneyler gerçekte olduğundan hızlı gösterilir (iletim 20, ışıma 60 kat). Çubukların yanlarından ısı kaybetmediği kabul edilir; sıcak ucun 200 °C, mumun erime noktasının 60 °C olduğu varsayılır. Tanecikler ve renkler temsilîdir. Kutuların sıcaklıkları yaklaşık değerlerle hesaplanır. Bu bir benzetimdir; ateş ve sıcak cisimlerle deneyi yalnız öğretmeninizle yapın.", "The experiments run faster than in reality (conduction 20 times, radiation 60 times). The rods are taken to lose no heat from their sides; the hot end is at 200 °C and the wax melts at 60 °C. Particles and colours are symbolic. The temperatures of the cans come from approximate values. This is a simulation: work with flames and hot things only with your teacher."],
};
const fields = settings({ topic: oneOf("conduction", "convection", "radiation"), rod: oneOf(...Object.keys(rods)), scene: oneOf("pot", "room", "coast"), night: flag, power: range(0, 3), distance: range(15, 40, 5) });
const ENDS = { conduction: 60, convection: Infinity, radiation: 40 };
const timeOf = (s, now) => clamp(elapsed(s.clock, now), 0, ENDS[s.topic]);
const runs = (s, now) => s.clock.since !== null && timeOf(s, now) < ENDS[s.topic];
export const def = {
  id: "heattransfer",
  words,
  initial: () => ({ topic: "conduction", rod: "copper", scene: "pot", night: false, power: 2, distance: 20, clock: started(stopped(2), serverNow()) }),
  check: (s) => (fields.check(s) && goodClock(s.clock) && s.clock.at >= 0 ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    const anew = started(stopped(0), now);
    switch (action) {
      case "start": return runs(s, now) ? s : { ...s, clock: timeOf(s, now) >= ENDS[s.topic] ? anew : started(stopped(timeOf(s, now)), now) };
      case "pause": return s.clock.since === null ? s : { ...s, clock: stopped(Math.min(1e9, clamp(paused(s.clock, now).at, 0, ENDS[s.topic]))) };
      case "again": return { ...s, clock: anew };
      case "moment": return within(value, 0, ENDS.conduction) ? { ...s, clock: stopped(value) } : s;
      default: {
        const next = fields.put(s, action, value);
        return next !== s && (action === "topic" || action === "distance") ? { ...next, clock: anew } : next;
      }
    }
  },
  controls: (s, w) => [
    ...fields.controls(s, w, ["topic"]),
    runButton(w, runs(s, serverNow())),
    s.topic !== "convection" && { id: "again", type: "button", label: w("again"), icon: PiArrowCounterClockwiseBold },
    ...fields.controls(s, w, { conduction: ["rod"], convection: ["scene", s.scene === "coast" && "night", s.scene !== "coast" && "power"], radiation: ["distance"] }[s.topic]),
  ].filter(Boolean),
};

const mix = (a, b, part) => a.map((one, n) => Math.round(one + (b[n] - one) * clamp(part, 0, 1)));
const rgb = (color) => `rgb(${color.join(" ")})`;
const fire = (part) => (part < 0.5 ? mix([253, 186, 60], [249, 90, 22], part * 2) : mix([249, 90, 22], [200, 20, 20], part * 2 - 1));
const warm = (part) => rgb(part < 0.5 ? mix([37, 120, 235], [200, 170, 215], part * 2) : mix([200, 170, 215], [226, 50, 40], part * 2 - 1));
export function Flame({ x, y, size = 1, time = 0 }) {
  const wave = Math.sin(time * 9 + x) * 3;
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path d={`M0 0C-17 -4 -17 -22 ${-4 + wave} -44C${4 + wave} -30 17 -22 15 -10C14 -3 8 0 0 0Z`} fill="#fb923c" />
      <path d={`M0 -1C-9 -4 -9 -15 ${-1 + wave / 2} -27C${5 + wave / 2} -18 9 -13 8 -7C7 -3 4 -1 0 -1Z`} fill="#fde047" />
    </g>
  );
}

const looks = { copper: [200, 118, 58], aluminium: [203, 213, 225], iron: [124, 135, 150], glass: [186, 230, 242] };
const falls = Object.fromEntries(Object.entries(rods).map(([id, { a }]) => [id, PINS.map((x) => meltsAt(a, x))]));
const LANE = 62;
const PX = 540 / LONG;
function Conduction({ tool, time, real }) {
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const jitter = (n, m) => Math.sin(real * (23 + ((n * 7) % 5)) + n * 2.1 + m * 1.7);
  return (
    <Canvas width={760} height={366} label={w("conductScene")}>
      <defs>
        <linearGradient id="lab-fi-block" x1="0" x2="1"><stop offset="0" stopColor="#7f1d1d" /><stop offset=".5" stopColor="#dc2626" /><stop offset="1" stopColor="#b91c1c" /></linearGradient>
        <linearGradient id="lab-fi-shine" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".65" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".22" /></linearGradient>
        {Object.entries(rods).map(([id, { a }]) => <linearGradient key={id} id={`lab-fi-rod-${id}`}>{Array.from({ length: 13 }, (_, n) => { const part = (rodAt(a, (n / 12) * LONG, time) - ROOM) / (HOT - ROOM); return <stop key={n} offset={n / 12} stopColor={rgb(mix(looks[id], fire(part), part * 1.6))} />; })}</linearGradient>)}
      </defs>
      <Flame x={36} y={306} time={real} /><Flame x={62} y={306} size={1.15} time={real + 1} /><Flame x={88} y={306} time={real + 2} />
      <rect x="18" y="304" width="88" height="14" rx="5" fill="#475569" />
      <rect x="26" y="14" width="72" height="246" rx="10" fill="url(#lab-fi-block)" />
      <T x="62" y="140" color="#fff" style={{ fontWeight: 700 }}>{`${HOT}°`}</T>
      {Object.entries(rods).map(([id, { a }], lane) => {
        const y = 24 + lane * LANE;
        return (
          <g key={id}>
            <Spot label={w(id)} pressed={s.rod === id} onPress={tool.watching ? null : () => act("rod", id)}>
              <rect x="92" y={y} width="548" height="20" rx="6" fill={`url(#lab-fi-rod-${id})`} stroke={s.rod === id ? "#0f172a" : "#64748b"} strokeWidth={s.rod === id ? 2.5 : 1} />
              <rect x="92" y={y} width="548" height="20" rx="6" fill="url(#lab-fi-shine)" />
              <T x="752" y={y + 12} anchor="end" halo>{w(id)}</T>
              <T x="752" y={y + 32} anchor="end" size="s" soft className="lab-sc-wide">{`${number(rodAt(a, LONG, time), 0)} °C`}</T>
            </Spot>
            {PINS.map((x, n) => {
              const since = (time - falls[id][n]) / 20;
              const px = 98 + x * PX;
              const drop = since <= 0 ? 0 : Math.min(1, since / 0.45) ** 2;
              return (
                <g key={x} transform={`translate(${px} ${y + 20 + drop * 31}) rotate(${drop * 86})`} opacity={drop >= 1 ? 0.55 : 1}>
                  <path d="M0 3V25" stroke="#334155" strokeWidth="2.6" strokeLinecap="round" />
                  <circle cy="26" r="4" fill={["#7c3aed", "#0284c7", "#15803d", "#ca8a04", "#be185d"][n]} />
                  {drop === 0 && <ellipse cy="2" rx="6.5" ry="4.5" fill="#fff3c4" stroke="#d6a84a" strokeWidth="1" />}
                </g>
              );
            })}
          </g>
        );
      })}
      <g>
        <rect x="126" y="276" width="520" height="62" rx="14" fill="#f1f5f9" />
        {Array.from({ length: 78 }, (_, n) => {
          const [column, row] = [Math.floor(n / 3), n % 3];
          const part = (rodAt(rods[s.rod].a, (column / 25) * LONG, time) - ROOM) / (HOT - ROOM);
          const size = 0.5 + part * 4.2;
          return <circle key={n} cx={(141 + column * 19.6 + jitter(n, 0) * size).toFixed(1)} cy={(290 + row * 17 + jitter(n, 3) * size * 0.7).toFixed(1)} r="6.6" fill={rgb(mix(looks[s.rod], fire(part), part * 1.6))} stroke="#475569" strokeWidth=".8" />;
        })}
        <T x="386" y="358" size="s" soft>{w("particles", { name: w(s.rod) })}</T>
      </g>
    </Canvas>
  );
}

const BOXES = { pot: [190, 74, 380, 212], room: [60, 34, 640, 284], coast: [30, 24, 700, 250] };
function Convection({ tool, drops, real }) {
  const { state: s, w } = tool;
  const [x, y, width, height] = BOXES[s.scene];
  const power = s.scene === "coast" ? 2 : s.power;
  const night = s.scene === "coast" && s.night;
  const at = (a, b) => [x + a * width, y + b * height];
  // A bent arrow along a roll.
  const bend = (points, color) => {
    const [a, b, c] = points.map(([p, q]) => at(p, q));
    const long = Math.hypot(c[0] - b[0], c[1] - b[1]) / 12;
    const way = [(c[0] - b[0]) / long, (c[1] - b[1]) / long];
    return <g opacity={power ? 0.85 : 0.15}><path d={`M${a}Q${b} ${c}`} fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" /><Arrow x1={c[0] - way[0]} y1={c[1] - way[1]} x2={c[0] + way[0]} y2={c[1] + way[1]} color={color} width={5} head={22} /></g>;
  };
  const [hot, cold] = ["#dc2626", "#2563eb"];
  const flip = (list) => list.map(([a, b]) => [1 - a, b]);
  return (
    <Canvas width={760} height={350} label={w("convectScene")}>
      <defs>
        <linearGradient id="lab-fi-sky" x1="0" x2="0" y1="0" y2="1">{(night ? ["#1e1b4b", "#475569"] : ["#bae6fd", "#f0f9ff"]).map((color, n) => <stop key={n} offset={n} stopColor={color} />)}</linearGradient>
        <linearGradient id="lab-fi-water" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#dff3ff" /><stop offset="1" stopColor="#bfe4fb" /></linearGradient>
        <linearGradient id="lab-fi-sea" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#38bdf8" /><stop offset="1" stopColor="#075985" /></linearGradient>
      </defs>
      {s.scene === "pot" && (
        <g>
          {[340, 380, 420].slice(0, power ? 3 : 0).map((a, n) => <Flame key={a} x={a} y={338} size={0.55 + power * 0.14} time={real + n} />)}
          <rect x={x} y={y} width={width} height={height} rx="10" fill="url(#lab-fi-water)" />
          <path d={`M${x - 4} 42V${y + height - 10}q0 14 14 14H${x + width - 10}q14 0 14 -14V42`} fill="none" stroke="#64748b" strokeWidth="7" strokeLinecap="round" />
          <path d={`M${x + width + 4} 100h52q12 0 12 14`} fill="none" stroke="#334155" strokeWidth="11" strokeLinecap="round" />
          <rect x="300" y="336" width="160" height="10" rx="5" fill="#475569" />
        </g>
      )}
      {s.scene === "room" && (
        <g>
          <rect x={x} y={y} width={width} height={height} fill="#fffaf0" stroke="#a8a29e" strokeWidth="6" />
          <rect x="42" y={y + height} width="676" height="14" fill="#b08968" />
          <rect x="82" y="68" width="92" height="104" rx="4" fill="#bfe6ff" stroke="#fff" strokeWidth="8" /><path d="M128 72V168M86 120H170" stroke="#fff" strokeWidth="5" />
          <g>{[0, 1, 2, 3, 4, 5].map((n) => <rect key={n} x={80 + n * 17} y="222" width="14" height="82" rx="6" fill={rgb(mix([226, 232, 240], [248, 113, 90], power / 3.2))} stroke="#94a3b8" />)}<path d="M76 290H184" stroke="#94a3b8" strokeWidth="5" /></g>
          <g opacity=".9"><rect x="500" y="246" width="150" height="40" rx="12" fill="#7dae94" /><rect x="510" y="212" width="130" height="44" rx="14" fill="#95c3aa" /><path d="M514 286V314M636 286V314" stroke="#6b4f3a" strokeWidth="8" /></g>
        </g>
      )}
      {s.scene === "coast" && (
        <g>
          <rect x="0" y="0" width="760" height="350" fill="url(#lab-fi-sky)" />
          {night ? <path d="M640 30a24 24 0 1 0 22 38a20 20 0 0 1 -22 -38z" fill="#fef9c3" /> : <g><circle cx="640" cy="52" r="24" fill="#fde047" /><circle cx="640" cy="52" r="34" fill="#fde047" opacity=".3" /></g>}
          <rect x="376" y="276" width="384" height="74" fill="url(#lab-fi-sea)" /><path d={`M376 278${"q12 -7 24 0t24 0".repeat(8)}`} fill="none" stroke="#e0f2fe" strokeWidth="3" />
          <path d="M0 350V262Q120 246 250 266Q330 276 400 300L410 350Z" fill={night ? "#8a7350" : "#e2b96b"} /><path d="M0 262Q120 246 250 266Q330 276 400 300" fill="none" stroke={night ? "#5f8a4f" : "#84cc16"} strokeWidth="7" strokeLinecap="round" />
          <path d="M60 258V226h54v31M50 229l37 -28l37 28z" fill={night ? "#64748b" : "#f8fafc"} stroke="#475569" strokeWidth="2.5" /><rect x="78" y="236" width="16" height="16" fill={night ? "#fde047" : "#7dd3fc"} />
          <path d="M560 290h74l-12 18h-50zM596 288v-50l30 42z" fill="#fff" stroke="#475569" strokeWidth="2" />
          <T x="200" y="320" size="l" color={night ? "#fff" : "#4a3410"}>{w("land")}</T><T x="520" y="334" size="l" color="#fff">{w("sea")}</T>
        </g>
      )}
      {drops.map((drop, n) => { const [cx, cy] = at(drop.x, drop.y); return <circle key={n} cx={cx.toFixed(1)} cy={cy.toFixed(1)} r="5.5" fill={warm(drop.heat)} stroke="#fff" strokeWidth=".8" opacity={s.scene === "pot" ? 0.9 : 0.75} />; })}
      {s.scene === "pot" ? (
        <>{[(list) => list, flip].map((way, n) => <g key={n}>{bend(way([[0.47, 0.85], [0.46, 0.13], [0.24, 0.12]]), hot)}{bend(way([[0.06, 0.18], [0.05, 0.88], [0.27, 0.9]]), cold)}</g>)}</>
      ) : (
        <>{bend((night ? flip : (list) => list)([[0.13, 0.6], [0.14, 0.12], [0.52, 0.11]]), hot)}{bend((night ? flip : (list) => list)([[0.87, 0.3], [0.86, 0.87], [0.45, 0.88]]), cold)}</>
      )}
    </Canvas>
  );
}

function Radiation({ tool, time, real }) {
  const { state: s, w } = tool;
  const number = useNumber(tool);
  const TOP = 236;
  const lamp = TOP - 22 - s.distance * 3.6;
  const paint = { black: ["#3f4754", "#0b0f16"], white: ["#ffffff", "#d5dde6"], shiny: ["#f8fafc", "#8fa0b3"] };
  const wave = (x, from, to, back) => {
    const long = Math.abs(to - from);
    const way = Math.sign(to - from);
    const points = Array.from({ length: Math.max(2, Math.floor(long / 3)) }, (_, n) => `${(x + Math.sin(n * 0.75 - real * 11) * 5).toFixed(1)},${(from + way * n * 3).toFixed(1)}`).join(" ");
    return <g opacity={back ? 0.9 : 0.8}><polyline points={points} fill="none" stroke={back ? "#f59e0b" : "#ef4444"} strokeWidth="3" strokeLinecap="round" /><path d={`M${x - 7} ${to - way * 9}L${x} ${to + way}L${x + 7} ${to - way * 9}`} fill="none" stroke={back ? "#f59e0b" : "#ef4444"} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></g>;
  };
  return (
    <Canvas width={760} height={372} label={w("radiateScene")}>
      <defs>
        {Object.entries(paint).map(([id, [light, dark]]) => <linearGradient key={id} id={`lab-fi-can-${id}`}><stop offset="0" stopColor={dark} /><stop offset=".3" stopColor={light} /><stop offset=".55" stopColor={id === "shiny" ? "#a9b7c6" : light} /><stop offset=".72" stopColor={id === "shiny" ? "#fff" : light} /><stop offset="1" stopColor={dark} /></linearGradient>)}
        <radialGradient id="lab-fi-bulb"><stop offset="0" stopColor="#fff7c2" /><stop offset=".5" stopColor="#fb923c" /><stop offset="1" stopColor="#ef4444" stopOpacity="0" /></radialGradient>
      </defs>
      <rect y="336" width="760" height="36" fill="#e7d3b5" /><rect y="336" width="760" height="6" fill="#c9a877" />
      {Object.keys(cans).map((id, n) => {
        const x = 118 + n * 240;
        const temp = canAt(id, s.distance, time);
        const tall = clamp((temp - 15) / 65, 0, 1) * 122;
        return (
          <g key={id}>
            <path d={`M${x} 0V${lamp - 44}`} stroke="#475569" strokeWidth="5" />
            <circle cx={x} cy={lamp} r="42" fill="url(#lab-fi-bulb)" />
            <path d={`M${x - 44} ${lamp + 2}Q${x - 38} ${lamp - 46} ${x} ${lamp - 46}T${x + 44} ${lamp + 2}Z`} fill="#334155" /><path d={`M${x - 22} ${lamp + 1}a22 15 0 0 0 44 0z`} fill="#ffe08a" />
            {[-24, 0, 24].map((dx, m) => <g key={dx}>{wave(x + dx, lamp + 22, TOP - 4, false)}{id === "shiny" && m !== 1 && wave(x + dx * 2.1, TOP - 8, TOP - 58, true)}{id === "white" && m === 1 && wave(x + 52, TOP - 8, TOP - 48, true)}</g>)}
            <rect x={x - 46} y={TOP} width="92" height="102" rx="8" fill={`url(#lab-fi-can-${id})`} stroke="#64748b" strokeWidth="1.5" /><ellipse cx={x} cy={TOP + 2} rx="46" ry="9" fill={paint[id][id === "black" ? 0 : 1]} stroke="#64748b" strokeWidth="1.5" />
            <g transform={`translate(${x + 78} 0)`}>
              <rect x="-9" y="196" width="18" height="132" rx="9" fill="#fff" stroke="#64748b" strokeWidth="2.5" /><circle cy="326" r="15" fill="#dc2626" stroke="#64748b" strokeWidth="2.5" />
              <rect x="-4" y={322 - tall} width="8" height={tall} rx="4" fill="#dc2626" />{[20, 40, 60].map((one) => <path key={one} d={`M9 ${322 - ((one - 15) / 65) * 122}h8`} stroke="#64748b" strokeWidth="2" />)}
              <T x="0" y="184" size="l" color="#b91c1c">{`${number(temp, 0)}°`}</T>
            </g>
            <T x={x} y="362">{w(id)}</T>
          </g>
        );
      })}
    </Canvas>
  );
}

export default function Heattransfer() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const now = serverNow();
  const running = runs(s, now);
  const time = timeOf(s, now);
  useRedraw(running && s.topic !== "convection");
  const [, draw] = useReducer((n) => n + 1, 0);
  const drops = useRef(null);
  drops.current ??= makeDrops();
  const flow = { scene: s.scene, night: s.night, power: s.scene === "coast" ? 2 : s.power };
  useFrame(running && s.topic === "convection" && !stillness(), (seconds) => { moveDrops(drops.current, flow, seconds); draw(); });
  useMemo(() => { for (let n = 0; n < 60; n += 1) moveDrops(drops.current, { scene: s.scene, night: s.night, power: s.scene === "coast" ? 2 : s.power }, 0.05); }, [s.scene, s.night, s.power]);
  const real = stillness() ? 0 : elapsed(s.clock, now) % 1000;
  const minutes = (value) => w("minutes", { n: number(value / 60, 1) });
  const text = s.topic === "convection" ? { pot: "potText", room: "roomText", coast: s.night ? "nightText" : "dayText" }[s.scene] : `${s.topic}Text`;
  return (
    <Lab tool={tool} drag={s.topic === "conduction" ? { x: { label: w("time"), value: time, set: (at) => act("moment", at), min: 0, max: ENDS.conduction, span: ENDS.conduction } } : s.topic === "convection" ? { y: "power" } : { y: { id: "distance", span: 100 } }} without={["rod"]} hint={s.topic === "conduction" ? w("hint") : null} note={w("note")}>
      <p className="lab-sc-say" role="status"><span><b>{w(s.topic)}</b>{` ${w(text)}`}</span></p>
      {s.topic === "conduction" && <Conduction tool={tool} time={time * 20} real={real} />}
      {s.topic === "convection" && <Convection tool={tool} drops={drops.current} real={real} />}
      {s.topic === "radiation" && <Radiation tool={tool} time={time * 60} real={real} />}
      {s.topic === "conduction" && <Facts items={[{ label: w("time"), value: minutes(time * 20) }, ...Object.keys(rods).map((id) => ({ label: w("fallen", { name: w(id) }), value: `${falls[id].filter((at) => at <= time * 20).length} / ${PINS.length}`, color: rgb(looks[id]) }))]} />}
      {s.topic === "radiation" && <Facts items={[{ label: w("time"), value: minutes(time * 60) }, ...Object.keys(cans).map((id) => ({ label: w(id), value: `${number(canAt(id, s.distance, time * 60), 1)} °C` }))]} />}
    </Lab>
  );
}
