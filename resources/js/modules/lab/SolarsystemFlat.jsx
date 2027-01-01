/* eslint-disable react/prop-types */
import { serverNow } from "../../pair";
import { Canvas, Handle } from "../kit/ui";
import { elapsed } from "./science.logic";
import { Arrow, Spot, T, useNumber } from "./scienceParts";
import { citiesAt, eclipseOf, MONTH, phaseAngle, planets, SUN_KM, sunLatitude, yearAngle } from "./space.logic";

// The same views as drawings, where there is no 3D.
const rad = Math.PI / 180;
const look = { mercury: 7, venus: 10, earth: 11, mars: 9, jupiter: 22, saturn: 18, uranus: 14, neptune: 14 };
const dark = "#0b1229";

// A planet of any size: light from the left, with its own marks.
function Planet({ id, r, light = null, lean = -14 }) {
  const { color } = planets.find((planet) => planet.id === id);
  const clip = `sc-pl-${id}-${Math.round(r * 10)}`;
  return (
    <g>
      {id === "saturn" && <path d={`M${-r * 2.1} 0A${r * 2.1} ${r * 0.55} 0 0 1 ${r * 2.1} 0`} fill="none" stroke="#c9b27c" strokeWidth={r * 0.38} transform={`rotate(${lean})`} />}
      <clipPath id={clip}><circle r={r} /></clipPath>
      <circle r={r} fill={color} />
      <g clipPath={`url(#${clip})`}>
        {id === "jupiter" && <><path d={`M${-r} ${-r * 0.45}h${r * 2}M${-r} ${r * 0.05}h${r * 2}M${-r} ${r * 0.55}h${r * 2}`} stroke="#b07a4f" strokeWidth={r * 0.17} opacity=".7" /><ellipse cx={r * 0.35} cy={r * 0.3} rx={r * 0.2} ry={r * 0.12} fill="#b5533c" /></>}
        {id === "saturn" && <path d={`M${-r} ${-r * 0.35}h${r * 2}M${-r} ${r * 0.3}h${r * 2}`} stroke="#c9a968" strokeWidth={r * 0.14} opacity=".6" />}
        {id === "earth" && <><path d={`M${-r * 0.7} ${-r * 0.5}q${r * 0.5} ${-r * 0.4} ${r * 0.7} 0t${-r * 0.2} ${r * 0.6}t${-r * 0.5} ${-r * 0.6}M${r * 0.2} ${r * 0.1}q${r * 0.5} ${-r * 0.3} ${r * 0.5} ${r * 0.2}t${-r * 0.4} ${r * 0.4}z`} fill="#4ade80" /><path d={`M${-r * 0.5} ${-r * 0.92}h${r}`} stroke="#fff" strokeWidth={r * 0.25} /></>}
        {id === "mars" && <path d={`M${-r * 0.4} ${-r * 0.95}h${r * 0.8}`} stroke="#fff" strokeWidth={r * 0.25} />}
        {light !== null ? <path d={`M0 ${-r}A${r} ${r} 0 0 1 0 ${r}Z`} transform={`rotate(${light})`} fill="#020617" opacity=".5" /> : <circle r={r} cx={-r * 0.35} cy={-r * 0.3} fill="none" stroke="#020617" strokeWidth={r * 0.7} opacity=".12" />}
      </g>
      {id === "saturn" && <path d={`M${-r * 2.1} 0A${r * 2.1} ${r * 0.55} 0 0 0 ${r * 2.1} 0`} fill="none" stroke="#dcc993" strokeWidth={r * 0.38} transform={`rotate(${lean})`} />}
    </g>
  );
}
const Stars = ({ width, height }) => <g fill="#fff">{Array.from({ length: 70 }, (_, n) => <circle key={n} cx={(n * 197.3) % width} cy={(n * 91.7 + n * n * 3.1) % height} r={n % 9 ? 0.9 : 1.6} opacity={0.35 + (n % 4) * 0.15} />)}</g>;
const SunBall = ({ r }) => <><circle r={r * 1.9} fill="#fbbf24" opacity=".12" /><circle r={r * 1.4} fill="#fbbf24" opacity=".25" /><circle r={r} fill="#fcd34d" /></>;

function Orbits({ s, act, w, tool }) {
  const [width, height] = [760, 420];
  const days = elapsed(s.clock, serverNow(), s.rate);
  const number = useNumber(tool);
  return (
    <Canvas width={width} height={height} label={w("orbits")} style={{ background: dark }}>
      <Stars width={width} height={height} />
      {planets.map(({ id }, n) => <ellipse key={id} cx="380" cy="205" rx={66 + n * 41} ry={(66 + n * 41) * 0.52} fill="none" stroke={s.planet === id ? "#93c5fd" : "#33415f"} strokeWidth={s.planet === id ? 2.5 : 1.3} />)}
      <g transform="translate(380 205)"><SunBall r={21} /></g>
      {planets.map(({ id, year, color }, n) => {
        const angle = n * 137.5 + 20 + (days / year) * 360;
        const [x, y] = [380 + (66 + n * 41) * Math.cos(angle * rad), 205 - (66 + n * 41) * 0.52 * Math.sin(angle * rad)];
        const on = s.planet === id;
        return (
          <Spot key={id} label={w(id)} pressed={on} onPress={tool.watching ? null : () => act("planet", id)}>
            <circle cx={x} cy={y} r="24" fill="transparent" stroke={on ? "#fff" : "none"} strokeWidth="2" strokeDasharray="5 4" />
            <g transform={`translate(${x} ${y})`}><Planet id={id} r={look[id]} light={-angle} /></g>
            <T x={x} y={y + (y > 330 ? -30 : 42)} size={on ? "m" : "s"} color={on ? "#fff" : color} className={on ? "" : "lab-sc-wide"}>{w(id)}</T>
          </Spot>
        );
      })}
      <T x="14" y="408" anchor="start" size="s" color="#94a3b8">{w("schematic")}</T>
      <T x="746" y="26" anchor="end" color="#e2e8f0">{w("years", { y: number(Math.floor(days / 365.25), 0), d: number(Math.floor(days % 365.25), 0) })}</T>
    </Canvas>
  );
}
function Sizes({ s, act, w, tool }) {
  const scale = 1.02 / 1000;
  const number = useNumber(tool);
  let x = 46;
  const places = planets.map((planet) => {
    const r = (planet.km / 2) * scale;
    x += Math.max(r, 12) + 15;
    const at = x;
    x += Math.max(r, 12) + 15;
    return { ...planet, r, x: at };
  });
  const sun = (SUN_KM / 2) * scale;
  return (
    <Canvas width={760} height={320} label={w("sizes")} style={{ background: dark }}>
      <Stars width={760} height={320} />
      <circle cx={36 - sun} cy="160" r={sun} fill="#fcd34d" />
      <text x="18" y="166" fontSize="18" textAnchor="middle" transform="rotate(-90 18 160)" style={{ fill: "#713f12" }}>{w("sun")}</text>
      {places.map(({ id, r, x: at, km }, n) => (
        <Spot key={id} label={w(id)} pressed={s.planet === id} onPress={tool.watching ? null : () => act("planet", id)}>
          <rect x={at - Math.max(r, 20)} y={160 - Math.max(r, 30)} width={Math.max(r, 20) * 2} height={Math.max(r, 30) * 2} fill="transparent" />
          <g transform={`translate(${at} 160)`}><Planet id={id} r={r} lean={-72} /></g>
          {s.planet === id && <circle cx={at} cy="160" r={r + 7} fill="none" stroke="#fff" strokeWidth="2" strokeDasharray="5 4" />}
          <T x={at} y={id === "saturn" ? 312 : r > 50 ? 264 : n % 2 ? 118 : 212} size={s.planet === id ? "m" : "s"} color={s.planet === id ? "#fff" : "#cbd5e1"} className={s.planet === id ? "" : "lab-sc-wide"}>{w(id)}</T>
          {s.planet === id && <T x={at} y={id === "saturn" ? 290 : r > 50 ? 288 : n % 2 ? 96 : 236} color="#93c5fd" className="lab-sc-wide">{`${number(km, 0)} km`}</T>}
        </Spot>
      ))}
      <T x="746" y="24" anchor="end" size="s" color="#94a3b8">{w("sizeScale")}</T>
    </Canvas>
  );
}

// Rough outlines around the North Pole: [latitude, longitude].
const lands = [
  [[70, -160], [70, -125], [68, -95], [58, -94], [52, -80], [60, -65], [47, -60], [41, -72], [30, -81], [25, -81], [30, -90], [20, -97], [16, -90], [8, -80], [15, -95], [23, -108], [34, -120], [48, -125], [60, -145], [57, -160]],
  [[83, -35], [76, -20], [65, -40], [60, -45], [70, -54], [78, -70]],
  [[71, 25], [68, 45], [73, 70], [77, 100], [72, 130], [70, 170], [62, 175], [60, 160], [51, 157], [58, 142], [45, 135], [39, 127], [35, 129], [39, 120], [30, 122], [22, 112], [10, 107], [20, 95], [21, 88], [8, 77], [22, 70], [26, 57], [13, 45], [30, 33], [36, 35], [37, 28], [40, 20], [45, 13], [38, 16], [44, 8], [37, -5], [43, -9], [48, -3], [53, 8], [57, 10], [60, 5]],
  [[36, 0], [32, 12], [31, 31], [12, 43], [0, 42], [0, 10], [5, 2], [5, -8], [15, -17], [28, -12]],
  [[36, 140], [41, 141], [45, 142], [40, 139], [34, 131]],
];
function DayNight({ s, act, w, tool }) {
  const { cities, clock, timeAt } = citiesAt(s, tool.lang), home = cities[0];
  const [cx, cy, r] = [430, 190, 160];
  // Noon faces the Sun on the left; seen from above the pole the Earth turns anticlockwise.
  const angleAt = (longitude) => 180 + (s.hour - 12) * 15 + (longitude - home[2]);
  const put = (latitude, longitude) => {
    const a = angleAt(longitude) * rad;
    const far = ((90 - latitude) / 90) * r;
    return [cx + far * Math.cos(a), cy - far * Math.sin(a)];
  };
  const drag = (kind, at) => {
    const angle = Math.atan2(cy - at.y, at.x - cx) / rad;
    act("hour", (((Math.round(((angle - 180) / 15 + 12) * 2) / 2) % 24) + 24) % 24);
  };
  return (
    <Canvas width={760} height={380} label={w("daynight")} style={{ background: dark }} onPoint={tool.watching ? undefined : drag}>
      <Stars width={760} height={380} />
      <g transform="translate(-20 190)"><SunBall r={80} /></g>
      {[70, 130, 190, 250, 310].map((y) => <Arrow key={y} x1={130} y1={y} x2={225} y2={y} color="#fcd34d" width={3} />)}
      <circle cx={cx} cy={cy} r={r} fill="#3b82f6" />
      {lands.map((land, n) => <path key={n} d={`M${land.map(([a, b]) => put(a, b).map((value) => value.toFixed(1)).join(" ")).join("L")}Z`} fill="#4ade80" stroke="#4ade80" strokeWidth="6" strokeLinejoin="round" />)}
      <circle cx={cx} cy={cy} r="14" fill="#f8fafc" />
      <path d={`M${cx} ${cy - r}A${r} ${r} 0 0 1 ${cx} ${cy + r}Z`} fill="#020617" opacity=".62" />
      <Arrow x1={cx + 60} y1={cy - r - 12} x2={cx - 20} y2={cy - r - 18} color="#93c5fd" width={3} />
      {cities.map(([id, latitude, longitude]) => {
        const [x, y] = put(latitude, longitude);
        const left = x < cx;
        const main = id === home[0];
        const hours = timeAt(longitude);
        return (
          <g key={id}>
            <line x1={cx} y1={cy} x2={x} y2={y} stroke="#fff" strokeWidth="1.5" strokeDasharray="4 4" opacity=".7" />
            {main && !tool.watching ? <Handle x={x} y={y} r={10} fill="#ef4444" label={`${w(id)}: ${w("hour")}`} onKey={(dx, dy) => act("hour", Math.min(24, Math.max(0, s.hour + (dx || -dy) * 0.5)))} /> : <circle cx={x} cy={y} r={main ? 10 : 6} fill={main ? "#ef4444" : "#fff"} stroke="#fff" strokeWidth="3" />}
            <T x={x + (left ? -16 : 16)} y={y + 5} anchor={left ? "end" : "start"} color={left ? "#0f172a" : "#fff"} size={main ? "m" : "s"} style={left ? { paintOrder: "stroke", stroke: "rgb(255 255 255 / .85)", strokeWidth: 5 } : undefined}>{`${w(id)} ${clock(hours)}`}</T>
          </g>
        );
      })}
      <T x="160" y="40" color="#fcd34d">{w("sunlight")}</T>
      <T x="746" y="366" anchor="end" size="s" color="#94a3b8">{w("above")}</T>
    </Canvas>
  );
}

function Seasons({ s, act, w, tool }) {
  const [cx, cy, rx, ry] = [225, 185, 175, 88];
  const spot = (day) => { const a = (yearAngle(day) + 90) * rad; return [cx + rx * Math.cos(a), cy - ry * Math.sin(a)]; };
  const [x, y] = spot(s.date);
  const tilt = sunLatitude(s.date);
  const [gx, gy, r] = [610, 180, 108];
  const date = new Intl.DateTimeFormat(tool.locale, { day: "numeric", month: "long", timeZone: "UTC" });
  const named = (day) => date.format(Date.UTC(2025, 0, day));
  const drag = (kind, at) => {
    if (kind === "down" && at.x > 450) return false;
    const a = Math.atan2((cy - at.y) / ry, (at.x - cx) / rx) / rad;
    act("date", ((Math.round(((a - 90) / 360) * 365.25 + 80) + 730) % 365) || 365);
    return undefined;
  };
  // The circle of latitude as a line across the globe, in the globe's own (tilted) frame.
  const [half, up] = [r * Math.cos(s.latitude * rad), -r * Math.sin(s.latitude * rad)];
  // Where that line crosses from day into night.
  const edge = Math.abs(tilt) < 0.01 ? 0 : Math.min(half, Math.max(-half, -up * Math.tan(tilt * rad)));
  return (
    <Canvas width={760} height={350} label={w("seasons")} style={{ background: dark }} onPoint={tool.watching ? undefined : drag}>
      <Stars width={440} height={350} />
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke="#475569" strokeWidth="2" />
      <g transform={`translate(${cx} ${cy})`}><SunBall r={26} /></g>
      {[[80, -1], [172, 0], [266, 1], [355, 0]].map(([day, place], n) => { const [px, py] = spot(day); return <g key={day}><circle cx={px} cy={py} r="5" fill="#94a3b8" /><T x={px + (n === 1 ? 4 : n === 3 ? -4 : 0)} y={py + (place ? place * 40 + (place > 0 ? 8 : 0) : 66)} size="s" color="#cbd5e1">{named(day)}</T></g>; })}
      <Handle x={x} y={y} label={w("date")} onKey={tool.watching ? undefined : (dx, dy) => act("date", s.date + (dx || -dy) * 5)}>
        <circle r="26" fill="transparent" />
        <line x1="-13" y1="-30" x2="13" y2="30" transform="rotate(46.9)" stroke="#fff" strokeWidth="2.5" />
        <g transform="rotate(23.4)"><Planet id="earth" r={18} light={-(yearAngle(s.date) + 90) - 23.4} /></g>
      </Handle>
      <line x1="452" x2="452" y1="20" y2="330" stroke="#1e293b" strokeWidth="2" />
      {[100, 140, 180, 220, 260].map((at) => <Arrow key={at} x1={462} y1={at} x2={494} y2={at} color="#fcd34d" width={3} head={10} />)}
      <circle cx={gx} cy={gy} r={r} fill="#3b82f6" />
      <path d={`M${gx} ${gy - r}A${r} ${r} 0 0 1 ${gx} ${gy + r}Z`} fill="#020617" opacity=".6" />
      {/* North leans towards the Sun (to the left) by the latitude the Sun stands above. */}
      <g transform={`translate(${gx} ${gy}) rotate(${-tilt})`}>
        <line y1={-r - 24} y2={r + 24} stroke="#fff" strokeWidth="3" />
        <line x1={-r} x2={r} stroke="#e2e8f0" strokeWidth="2" strokeDasharray="6 5" />
        <line x1={-half} x2={half} y1={up} y2={up} stroke="#64748b" strokeWidth="5" />
        {edge > -half && <line x1={-half} x2={edge} y1={up} y2={up} stroke="#fbbf24" strokeWidth="6" />}
        <T x="0" y={-r - 32} color="#fff">{tool.lang === "tr" ? "K" : "N"}</T><T x="0" y={r + 42} color="#fff">{tool.lang === "tr" ? "G" : "S"}</T>
      </g>
      <T x="225" y="28" color="#fff" size="l">{named(s.date)}</T>
    </Canvas>
  );
}

// The Moon as seen from the northern half of the Earth: it fills from the right.
function Phase({ age, r, red }) {
  const angle = phaseAngle(age);
  const bulge = Math.cos(angle * rad) * r;
  const waxing = angle <= 180;
  const edge = `A${Math.abs(bulge).toFixed(2)} ${r} 0 0 ${(bulge > 0) === waxing ? 0 : 1} 0 ${-r}Z`;
  return (
    <g>
      <circle r={r} fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
      <path d={`M0 ${-r}A${r} ${r} 0 0 ${waxing ? 1 : 0} 0 ${r}${edge}`} fill={red ? "#b45309" : "#f1f5f9"} />
      <g fill="#0f172a" opacity=".12"><circle cx={-r * 0.3} cy={-r * 0.3} r={r * 0.24} /><circle cx={r * 0.3} cy={r * 0.1} r={r * 0.18} /><circle cx={-r * 0.1} cy={r * 0.5} r={r * 0.15} /></g>
    </g>
  );
}
function Eclipse({ s, act, w, tool }) {
  const [ex, ey, far] = [420, 180, 125];
  const found = eclipseOf(s.age, s.aligned);
  const a = (180 + phaseAngle(s.age)) * rad;
  const [mx, my] = [ex + far * Math.cos(a), ey - far * Math.sin(a)];
  const drag = (kind, at) => {
    const angle = (Math.atan2(ey - at.y, at.x - ex) / rad + 540) % 360;
    act("age", Math.min(29.5, Math.round((angle / 360) * MONTH * 2) / 2));
  };
  return (
    <Canvas width={760} height={360} label={w("eclipse")} style={{ background: dark }} onPoint={tool.watching ? undefined : drag}>
      <Stars width={760} height={360} />
      <g transform="translate(-10 180)"><SunBall r={78} /></g>
      {[60, 120, 240, 300].map((y) => <Arrow key={y} x1={130} y1={y} x2={215} y2={y} color="#fcd34d" width={3} />)}
      <path d={`M${ex} ${ey - 30}L${ex + 260} ${ey - 5}v10L${ex} ${ey + 30}Z`} fill="#000" opacity=".55" />
      <circle cx={ex} cy={ey} r={far} fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="6 6" />
      {found === "solar" && <path d={`M${mx} ${my - 13}L${ex - 28} ${ey - 3}v6L${mx} ${my + 13}Z`} fill="#000" opacity=".8" />}
      <g transform={`translate(${ex} ${ey})`}><Planet id="earth" r={32} light={0} /></g>
      {found === "solar" && <circle cx={ex - 29} cy={ey} r="4.5" fill="#000" />}
      <Handle x={mx} y={my} label={w("age")} onKey={tool.watching ? undefined : (dx, dy) => act("age", s.age + (dx || -dy) * 0.5)}>
        <circle r="24" fill="transparent" />
        <circle r="13" fill={found === "lunar" ? "#b45309" : "#e2e8f0"} />{found !== "lunar" && <path d="M0 -13A13 13 0 0 1 0 13Z" fill="#020617" opacity=".7" />}
      </Handle>
      <T x={mx} y={my + (my > 200 ? 36 : -24)} color="#fff">{w("moon")}</T>
      <T x={ex} y={ey + 54} color="#93c5fd">{w("earth")}</T>
      <g transform="translate(672 92)"><Phase age={found === "solar" ? 0 : s.age} r={52} red={found === "lunar"} /></g>
      <T x="672" y="28" size="s" color="#cbd5e1">{w("seen")}</T>
      <T x="14" y="346" anchor="start" size="s" color="#94a3b8">{w("schematic")}</T>
    </Canvas>
  );
}

const shows = { orbits: Orbits, sizes: Sizes, close: Sizes, daynight: DayNight, seasons: Seasons, eclipse: Eclipse };
export default function SolarsystemFlat(props) {
  const Show = shows[props.s.view];
  return <Show {...props} />;
}
