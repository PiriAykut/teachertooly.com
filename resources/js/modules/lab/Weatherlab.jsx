/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { serverNow } from "../../pair";
import { Canvas, stillness } from "../kit/ui";
import useTool from "../kit/useTool";
import { mix, mod, noise } from "./earth.logic";
import { Glow } from "./earthParts";
import { clamp, flag, range, settings } from "./science.logic";
import { Arrow, Facts, Lab, T, useNumber, useRedraw } from "./scienceParts";
import { cloudBase, dewPoint, presets, vapour, weather, wind } from "./weatherlab.logic";

const words = {
  preset: ["Hava", "Weather"], sunny: ["Güneşli", "Sunny"], rain: ["Yağmurlu", "Rainy"], snow: ["Karlı", "Snowy"], storm: ["Fırtınalı", "Stormy"], fog: ["Sisli", "Foggy"],
  temp: ["Sıcaklık (°C)", "Temperature (°C)"], humid: ["Bağıl Nem (%)", "Relative Humidity (%)"], pressure: ["Hava Basıncı (hPa)", "Air Pressure (hPa)"], arrows: ["Hava Akımlarını Göster", "Show Air Currents"],
  clearT: ["Açık", "Clear"], clearText: ["Hava kuru ya da alçalıyor: su buharı yoğuşamaz, bulut oluşmaz.", "The air is dry or sinking: vapour cannot condense and no clouds form."],
  partlyT: ["Parçalı Bulutlu", "Partly Cloudy"], partlyText: ["Yükselen nemli hava soğuyor; yer yer bulut oluşuyor.", "Humid air rises and cools, and clouds form here and there."],
  overcastT: ["Çok Bulutlu", "Overcast"], overcastText: ["Hava nemli, ama yağış için yeterince yükselmiyor.", "The air is humid but does not rise enough for rain."],
  rainT: ["Yağmur", "Rain"], rainText: ["Alçak basınçta nemli hava yükselip soğur; damlalar büyüyüp düşer.", "In low pressure humid air rises and cools; the drops grow and fall."],
  snowT: ["Kar", "Snow"], snowText: ["Bulutta buz kristalleri oluşur; hava soğuk olduğu için erimeden yere iner.", "Ice crystals form in the cloud; in cold air they reach the ground without melting."],
  sleetT: ["Karla Karışık Yağmur", "Sleet"], sleetText: ["Kar taneleri yere yakın ılık havada kısmen erir.", "Snowflakes partly melt in the milder air near the ground."],
  stormT: ["Gök Gürültülü Sağanak", "Thunderstorm"], stormText: ["Sıcak ve nemli hava hızla yükselir; dev bulutta elektrik birikir, şimşek çakar.", "Warm, humid air rises fast; electricity builds up in the huge cloud and lightning flashes."],
  fogT: ["Sis", "Fog"], fogText: ["Hava çiy noktasına kadar soğudu ve yükselmiyor: bulut yerde oluştu.", "The air has cooled to its dew point and does not rise: the cloud forms on the ground."],
  dew: ["Çiy Noktası", "Dew Point"], water: ["Havadaki Su Buharı", "Water Vapour In The Air"], base: ["Bulut Tabanı", "Cloud Base"], wind: ["Rüzgâr", "Wind"], ground: ["Yerde", "On The Ground"], none: ["Bulut Yok", "No Cloud"], kmh: ["{n} km/sa", "{n} km/h"],
  low: ["Alçak Basınç", "Low Pressure"], high: ["Yüksek Basınç", "High Pressure"], normal: ["Normal Basınç", "Normal Pressure"], scene: ["Hava durumu", "The weather"],
  note: ["Basitleştirilmiş bir modeldir; hava tahmini yapmaz. Rüzgâr, komşu bölgede basınç 1013 hPa kabul edilerek bulunur: hava yüksek basınçtan alçak basınca akar. Bulut tabanı, sıcaklık ile çiy noktası arasındaki her derece için yaklaşık 125 m alınmıştır. Gerçek hava; cepheler, yer şekilleri, denizler ve günün saatiyle de değişir. Fırtınada açık alanda ve ağaç altında durmayın.", "This is a simplified model and does not forecast. Wind is worked out as if the pressure in the region beside it were 1013 hPa: air flows from high to low pressure. The cloud base is taken as about 125 m for each degree between temperature and dew point. Real weather also depends on fronts, landforms, seas and the time of day. In a thunderstorm do not stay in the open or under a tree."],
};
const fields = settings({ temp: range(-15, 42), humid: range(5, 100), pressure: range(980, 1040), arrows: flag });
export const def = {
  id: "weatherlab",
  words,
  initial: () => ({ temp: 14, humid: 90, pressure: 999, arrows: true }),
  check: (s) => (fields.check(s) ? s : null),
  reduce(s, action, value) {
    if (action !== "preset") return fields.put(s, action, value);
    if (!Object.hasOwn(presets, value)) return s;
    const [temp, humid, pressure] = presets[value];
    return { ...s, temp, humid, pressure };
  },
  controls: (s, w) => [
    { id: "preset", type: "choice", label: w("preset"), value: Object.keys(presets).find((id) => presets[id][0] === s.temp && presets[id][1] === s.humid && presets[id][2] === s.pressure) ?? "", options: Object.keys(presets).map((id) => ({ id, label: w(id) })) },
    ...fields.controls(s, w, ["temp", "humid", "pressure", "arrows"]),
  ],
};

const LAND = 276;
const Cloud = ({ x, y, k, dark, tall = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    {tall > 0 && [[-20, -46, 34], [18, -62, 38], [-6, -92, 34], [30, -104, 30], [6, -130, 34], [-34, -138, 24], [44, -140, 26]].map(([a, b, r]) => <circle key={b} cx={a} cy={b * tall} r={r} fill={`url(#ea-we-cloud${dark})`} />)}
    {[[-52, 2, 24], [-26, -14, 32], [10, -22, 38], [44, -6, 29], [66, 6, 19], [0, 4, 30]].map(([a, b, r]) => <circle key={a} cx={a} cy={b} r={r} fill={`url(#ea-we-cloud${dark})`} />)}
    <rect x="-74" y="2" width="158" height="24" rx="12" fill={["#eef4f9", "#aab6c4", "#64707f"][dark]} />
  </g>
);
function Dial({ x, y, r, part, value, name, color }) {
  const a = mix(-225, 45, part) * (Math.PI / 180);
  const arc = (from, to) => { const [p, q] = [from, to].map((n) => mix(-225, 45, n) * (Math.PI / 180)); return `M${Math.cos(p) * r * 0.8} ${Math.sin(p) * r * 0.8}A${r * 0.8} ${r * 0.8} 0 ${(to - from) * 270 > 180 ? 1 : 0} 1 ${Math.cos(q) * r * 0.8} ${Math.sin(q) * r * 0.8}`; };
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill="#fff" stroke="#475569" strokeWidth="3" /><path d={arc(0, 1)} fill="none" stroke="#e2e8f0" strokeWidth="6" strokeLinecap="round" />{part > 0.02 && <path d={arc(0, part)} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" />}
      <line x2={Math.cos(a) * r * 0.58} y2={Math.sin(a) * r * 0.58} stroke="#0f172a" strokeWidth="3" strokeLinecap="round" /><circle r="4" fill="#0f172a" />
      <T x="0" y={r - 7} size="s" style={{ fontWeight: 800, fontSize: 13 }} className="lab-sc-wide">{value}</T><T x="0" y={r + 17} size="s" color="#fff" className="lab-sc-wide" style={{ fontSize: 12, paintOrder: "stroke", stroke: "rgb(15 23 42 / .55)", strokeWidth: 3 }}>{name}</T>
    </g>
  );
}

export default function Weatherlab() {
  const tool = useTool(def);
  const { state: s, w } = tool;
  const number = useNumber(tool);
  useRedraw(true);
  const t = (serverNow() / 1000) % 100000;
  const { kind, cover, amount, up } = weather(s);
  const blow = wind(s.pressure);
  const base = cloudBase(s.temp, s.humid);
  const dark = kind === "storm" ? 2 : cover > 0.72 ? 1 : 0;
  const gloom = clamp((cover - 0.5) * 1.1, 0, 0.55) + (kind === "storm" ? 0.2 : 0);
  const cloudY = clamp(214 - base * 0.075, 74, 176);
  const count = kind === "fog" ? 0 : Math.round(cover * 8);
  const lean = blow * 0.5;
  const sway = Math.sin(t * 2.2) * blow * 0.06;
  const wet = { rain: 1, storm: 1, sleet: 0.6 }[kind] ?? 0;
  const white = kind === "snow" ? 1 : kind === "sleet" ? 0.45 : 0;
  // One soft flash now and then; none for those who asked for less movement.
  const beat = mod(t, 7);
  const flash = kind === "storm" && !stillness() && beat > 1 && beat < 1.5 ? Math.sin(((beat - 1) / 0.5) * Math.PI) : 0;
  const bolt = kind === "storm" && (stillness() || (beat > 1 && beat < 1.6));
  const cold = s.temp <= 0;
  const grass = cold && white ? "#eef4f8" : s.temp < 4 ? "#a9b98a" : s.humid < 25 && s.temp > 28 ? "#c9bd6f" : "#79b85f";
  const level = clamp((s.temp + 15) / 57, 0.02, 1) * 108;
  const ground = kind === "fog" ? w("ground") : count ? `${number(Math.round(base / 50) * 50, 0)} m` : w("none");
  return (
    <Lab tool={tool} drag={{ x: "temp", y: "humid" }} more={["arrows"]} note={w("note")}>
      <p className="lab-sc-say" role="status"><b>{w(`${kind}T`)}</b><span>{w(`${kind}Text`)}</span></p>
      <Canvas width={800} height={344} label={`${w("scene")}: ${w(`${kind}T`)}`}>
        <linearGradient id="ea-we-sky" x2="0" y2="1"><stop offset="0" stopColor="#3d9be0" /><stop offset="1" stopColor="#d6effc" /></linearGradient>
        {[["#fff", "#dfe9f2"], ["#d3dbe4", "#9aa7b6"], ["#8a95a4", "#515c6b"]].map(([a, b], n) => <radialGradient key={a} id={`ea-we-cloud${n}`} cx=".4" cy=".3" r=".8"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></radialGradient>)}
        <rect width="800" height="344" fill="url(#ea-we-sky)" />
        <g transform="translate(96 66)" opacity={1 - clamp(cover * 1.1 - 0.2, 0, 0.95)}><Glow r={34} id="ea-we-sun" /></g>
        <rect width="800" height="344" fill="#526173" opacity={gloom} />
        <path d="M0 262L90 190L150 226L250 156L352 236L430 196L540 254L640 214L800 262V344H0Z" fill={cold ? "#9fb3c4" : "#7f9db0"} opacity=".8" />{cold && <path d="M250 156L288 186L262 180L246 190L222 178Z M90 190L110 202L90 204L76 200Z" fill="#fff" />}
        {Array.from({ length: count }, (_, n) => { const speed = 5 + blow * 0.5; const x = mod(n * 118 + noise(n) * 50 + t * speed, 960) - 90; return <Cloud key={n} x={x} y={cloudY + (noise(n + 20) - 0.5) * 30} k={0.66 + noise(n + 5) * 0.35} dark={dark} tall={kind === "storm" && n % 3 === 0 ? 0.62 : 0} />; })}
        {bolt && <path d={`M330 ${cloudY + 24}l-22 50h18l-26 62l58 -76h-20l20 -36z`} fill="#fef08a" stroke="#fff" strokeWidth="1.5" opacity={stillness() ? 1 : clamp(flash * 1.6, 0, 1)} />}
        <path d={`M0 ${LAND}Q200 ${LAND - 22} 420 ${LAND - 2}T800 ${LAND - 10}V344H0Z`} fill={grass} /><path d={`M0 ${LAND + 26}Q240 ${LAND + 8} 460 ${LAND + 26}T800 ${LAND + 22}V344H0Z`} fill="#000" opacity=".06" />
        <ellipse cx="430" cy="312" rx={70 + wet * 14} ry="13" fill={cold ? "#dcecf6" : "#4aa3de"} stroke="#fff" strokeOpacity=".5" strokeWidth="2" />
        {wet > 0 && [0, 1, 2, 3].map((n) => { const u = mod(t * 1.4 + n * 0.27, 1); return <ellipse key={n} cx={388 + n * 28} cy={309 + (n % 2) * 6} rx={u * 13} ry={u * 4} fill="none" stroke="#fff" strokeWidth="1.5" opacity={1 - u} />; })}
        <g transform="translate(214 282)"><rect x="-36" y="-44" width="72" height="44" fill="#f5e6cf" stroke="#9a7b56" strokeWidth="1.5" /><path d="M-46 -42L0 -80L46 -42Z" fill={white ? "#f8fafc" : "#b4533c"} stroke="#7c3626" strokeWidth="1.5" /><rect x="-9" y="-28" width="18" height="28" fill="#8a5a2b" /><rect x="-28" y="-32" width="13" height="13" fill={gloom > 0.25 ? "#fde68a" : "#bfe3f7"} /><rect x="15" y="-32" width="13" height="13" fill={gloom > 0.25 ? "#fde68a" : "#bfe3f7"} /></g>
        {[[320, 280, 1], [120, 290, 1.15], [540, 284, 0.95]].map(([x, y, k]) => <g key={x} transform={`translate(${x} ${y}) scale(${k})`}><path d={`M-4 0Q-2 -24 ${lean * 0.3} -42L${4 + lean * 0.3} -42Q5 -24 5 0Z`} fill="#6b4a2b" />{[[0, -52, 21], [-14, -44, 15], [15, -45, 15], [2, -66, 15]].map(([a, b, r]) => <circle key={b} cx={a + ((lean + sway) * -b) / 62} cy={b + lean * 0.08} r={r} fill={white ? "#dfe9ee" : cold ? "#8d8f6a" : "#3d8b4b"} />)}</g>)}
        <g transform="translate(600 284)"><line y2="-92" stroke="#475569" strokeWidth="4" />{(() => { const droop = clamp(70 - blow * 1.5, 4, 70) + Math.sin(t * 5) * 3; return <g transform={`translate(2 -88) rotate(${droop})`}>{[0, 1, 2, 3].map((n) => <path key={n} d={`M${n * 13} ${-9 + n * 1.4}L${n * 13 + 13} ${-7.6 + n * 1.4}V${7.6 - n * 1.4}L${n * 13} ${9 - n * 1.4}Z`} fill={n % 2 ? "#fff" : "#ef4444"} stroke="#b91c1c" strokeWidth=".8" />)}</g>; })()}</g>
        {amount > 0 && Array.from({ length: Math.round(34 + amount * 90) }, (_, n) => {
          const flake = noise(n + 500) < white;
          const fall = flake ? 62 + noise(n + 9) * 26 : 430;
          const top = cloudY + 12;
          const deep = 326 - top;
          const y = mod(noise(n + 40) * deep + t * fall, deep);
          const x = mod(noise(n) * 860 + (y * blow) / (flake ? 60 : 130) + (flake ? Math.sin(t * 1.5 + n) * 9 : 0), 860) - 30;
          return flake ? <circle key={n} cx={x} cy={top + y} r={2 + noise(n + 3) * 2} fill="#fff" /> : <line key={n} x1={x} y1={top + y} x2={x - blow / 12} y2={top + y - 15} stroke="#cfe6fa" strokeWidth="2.2" strokeLinecap="round" opacity=".85" />;
        })}
        {blow > 14 && Array.from({ length: Math.round(blow / 8) }, (_, n) => { const x = mod(noise(n + 60) * 900 + t * blow * 6, 1000) - 120; return <path key={n} d={`M${x} ${120 + noise(n + 80) * 130}q26 -9 52 0t46 -4`} fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity=".5" />; })}
        {kind === "fog" && Array.from({ length: 9 }, (_, n) => <ellipse key={n} cx={mod(n * 120 + t * 6, 1000) - 100} cy={186 + (n % 4) * 34} rx={170} ry={30} fill="#eef2f6" opacity=".5" />)}
        {flash > 0 && <rect width="800" height="344" fill="#fff" opacity={flash * 0.22} />}
        {s.arrows && Math.abs(up) > 0.12 && [272, 384, 496].map((x) => { const shift = mod(t * 16, 26); return <g key={x} opacity=".92">{up > 0 ? <Arrow x1={x} y1={254 - shift} x2={x} y2={206 - shift} color="#ef4444" width={8} head={20} /> : <Arrow x1={x} y1={150 + shift} x2={x} y2={198 + shift} color="#2563eb" width={8} head={20} />}</g>; })}
        {s.arrows && <><rect x="284" y="10" width="200" height="30" rx="15" fill="#0f172a" opacity=".72" className="lab-sc-wide" /><T x="384" y="31" size="s" color="#fff" className="lab-sc-wide" style={{ fontSize: 15 }}>{w(up > 0.12 ? "low" : up < -0.12 ? "high" : "normal")}</T></>}
        <rect x="660" y="8" width="132" height="242" rx="18" fill="#0f172a" opacity=".28" />
        <g transform="translate(686 22)"><rect x="-8" width="16" height="124" rx="8" fill="#fff" stroke="#475569" strokeWidth="2.5" /><circle cy="134" r="14" fill={cold ? "#3b82f6" : "#ef4444"} stroke="#475569" strokeWidth="2.5" /><rect x="-4" y={122 - level} width="8" height={level + 6} fill={cold ? "#3b82f6" : "#ef4444"} />{[-10, 0, 10, 20, 30, 40].map((c) => <line key={c} x1="9" x2={c === 0 ? 19 : 15} y1={122 - ((c + 15) / 57) * 108} y2={122 - ((c + 15) / 57) * 108} stroke="#fff" strokeWidth="2" />)}</g>
        <T x="686" y="190" size="s" color="#fff" className="lab-sc-wide" style={{ fontWeight: 800, fontSize: 14 }}>{`${s.temp} °C`}</T>
        <Dial x={750} y={58} r={32} part={(s.pressure - 980) / 60} value={s.pressure} name="hPa" color="#8b5cf6" /><Dial x={750} y={162} r={32} part={s.humid / 100} value={tool.lang === "tr" ? `%${s.humid}` : `${s.humid}%`} name={w("humid").split(" (")[0].split(" ")[1]} color="#0ea5e9" />
      </Canvas>
      <Facts items={[{ label: w("dew"), value: `${number(dewPoint(s.temp, s.humid), 0)} °C` }, { label: w("water"), value: `${number(vapour(s.temp, s.humid))} g/m³` }, { label: w("base"), value: ground }, { label: w("wind"), value: w("kmh", { n: blow }) }]} />
    </Lab>
  );
}
