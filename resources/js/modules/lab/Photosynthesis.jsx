/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { Canvas, Handle } from "../kit/ui";
import useTool from "../kit/useTool";
import { limits, photosynthesis } from "./photosynthesis.logic";
import { clamp, oneOf, range, settings } from "./science.logic";
import { Arrow, Facts, Lab, T } from "./scienceParts";

const words = {
  example: ["Durum", "Situation"], sunny: ["Güneşli Gün", "Sunny Day"], cloudy: ["Bulutlu Gün", "Cloudy Day"], night: ["Gece", "Night"], dry: ["Kuraklık", "Drought"], house: ["Sera", "Greenhouse"],
  light: ["Işık (%)", "Light (%)"], co2: ["Karbondioksit (ppm)", "Carbon Dioxide (ppm)"], temp: ["Sıcaklık (°C)", "Temperature (°C)"], water: ["Topraktaki Su (%)", "Water In The Soil (%)"], axis: ["Grafik", "Graph"], lightN: ["Işık", "Light"], co2N: ["Karbondioksit", "Carbon Dioxide"], tempN: ["Sıcaklık", "Temperature"], waterN: ["Su", "Water"],
  rate: ["Fotosentez Hızı", "Rate Of Photosynthesis"], limiting: ["Hızı Sınırlayan", "Limiting Factor"], none: ["Yok (En Yüksek Hız)", "None (Highest Rate)"], oxygen: ["Oksijen Alışverişi", "Oxygen Exchange"], gives: ["Dışarı Verir", "Gives Off"], takes: ["Dışarıdan Alır", "Takes In"], even: ["Denk", "In Balance"],
  sayFast: ["Yaprak; ışığın enerjisiyle su ve karbondioksitten besin (glikoz) ve oksijen yapıyor.", "With the energy of light the leaf makes food (glucose) and oxygen from water and carbon dioxide."], sayNight: ["Işık yokken fotosentez durur. Solunum gece de gündüz de sürer: bitki oksijen alır, karbondioksit verir.", "Without light photosynthesis stops. Respiration goes on day and night: the plant takes in oxygen and gives off carbon dioxide."], saySlow: ["{name} yetersiz ya da uygun değil: diğerlerini artırmak hızı yükseltmez.", "{name} is too low or unsuitable: raising the others does not speed it up."],
  scene: ["Fotosentez yapan bir bitki", "A plant making its food"], point: ["Grafikteki nokta", "Point on the graph"], glucose: ["Glikoz", "Glucose"], h2o: ["Su", "Water"], hint: ["Kırmızı noktayı sürükleyin ya da değerleri değiştirin.", "Drag the red point or change the values."],
  note: ["İdeal öğretim modeli: hızı yalnızca en yetersiz etken belirler (sınırlayıcı etken kuralı). Sayılar tipik bir C3 bitkisi için yaklaşıktır; gerçek eğriler daha yumuşaktır ve türden türe değişir. Solunum hızı sabit kabul edilmiştir. Havadaki karbondioksit yaklaşık 420 ppm’dir.", "Idealised teaching model: only the scarcest factor sets the rate (law of limiting factors). Numbers are approximate for a typical C3 plant; real curves are smoother and differ between species. Respiration is taken as constant. Air holds about 420 ppm of carbon dioxide."],
};
const steps = { light: 5, co2: 20, temp: 1, water: 5 };
const fields = settings({ ...Object.fromEntries(Object.entries(limits).map(([key, [min, max]]) => [key, range(min, max, steps[key])])), axis: oneOf("light", "co2", "temp", "water") });
const examples = { sunny: { light: 90, co2: 420, temp: 26, water: 80 }, cloudy: { light: 20, co2: 420, temp: 20, water: 80 }, night: { light: 0, co2: 420, temp: 16, water: 80 }, dry: { light: 100, co2: 420, temp: 36, water: 10 }, house: { light: 80, co2: 1000, temp: 29, water: 90 } };
export const def = {
  id: "photosynthesis",
  words,
  initial: () => ({ ...examples.sunny, axis: "light" }),
  check: (s) => (fields.check(s) ? s : null),
  reduce: (s, action, value) => (action === "example" ? (Object.hasOwn(examples, value) ? { ...s, ...examples[value] } : s) : fields.put(s, action, value)),
  controls: (s, w) => [
    { id: "example", type: "choice", label: w("example"), value: Object.keys(examples).find((id) => Object.entries(examples[id]).every(([key, value]) => s[key] === value)) ?? "", options: Object.keys(examples).map((id) => ({ id, label: w(id) })) },
    ...fields.controls(s, w, ["axis"], { axis: (id) => w(`${id}N`) }),
    ...fields.controls(s, w, ["light", "co2", "temp", "water"]),
  ],
};

const mix = (a, b, part) => a.map((value, n) => Math.round(value + (b[n] - value) * part));
const Leaf = ({ x, y, turn, k = 1, fill }) => <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${k})`}><path d="M0 0C20 -34 70 -38 104 -4C72 26 24 26 0 0Z" fill={fill} stroke="#14532d" strokeWidth="2.5" /><path d="M4 0Q50 -10 98 -4M34 -5l14 -16M34 -5l16 14M60 -8l12 -13M60 -8l14 12" fill="none" stroke="#14532d" strokeWidth="1.8" opacity=".55" /></g>;

export default function Photosynthesis() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const now = photosynthesis(s);
  const bright = s.light / 100;
  const sky = `rgb(${mix([30, 41, 82], [190, 230, 251], Math.min(1, bright * 1.6)).join(" ")})`;
  const healthy = s.water < 25 || s.temp > 42 ? 0.35 : 0;
  const green = `rgb(${mix([74, 160, 84], [190, 170, 70], healthy).join(" ")})`;
  const day = bright > 0.3;
  const ink = day ? "#0f172a" : "#e2e8f0";
  const [min, max] = limits[s.axis];
  const X = (value) => 474 + ((value - min) / (max - min)) * 222;
  const Y = (value) => 250 - value * 1.8;
  const curve = Array.from({ length: 101 }, (_, n) => { const value = min + ((max - min) * n) / 100; return `${X(value).toFixed(1)},${Y(photosynthesis({ ...s, [s.axis]: value }).rate).toFixed(1)}`; }).join(" ");
  const point = (kind, p) => {
    if (kind === "down") return p.x > 452;
    if (kind === "move") act(s.axis, clamp(Math.round((min + ((p.x - 474) / 222) * (max - min)) / steps[s.axis]) * steps[s.axis], min, max));
    return undefined;
  };
  const name = now.limiting ? w(`${now.limiting}N`) : w("none");
  const width = 3 + now.rate / 12;
  const gas = Math.abs(now.net) < 0.5 ? "even" : now.net > 0 ? "gives" : "takes";
  const text = (x, y, value, rest = {}) => <T x={x} y={y} color={ink} {...rest}>{value}</T>;
  return (
    <Lab tool={tool} drag={{ x: "light", y: "co2" }} more={["axis"]} hint={w("hint")} note={w("note")}>
      <p className="lab-sc-say" role="status"><span>{now.rate < 0.5 && s.light === 0 ? w("sayNight") : now.limiting && now.rate < 75 ? w("saySlow", { name }) : w("sayFast")}</span></p>
      <Canvas width={720} height={370} label={w("scene")} onPoint={tool.watching ? undefined : point}>
        <clipPath id="sc-photo"><rect width="440" height="370" rx="16" /></clipPath>
        <g clipPath="url(#sc-photo)">
          <rect width="440" height="370" fill={sky} />
          {bright > 0 ? <g opacity={0.35 + bright * 0.65}><circle cx="58" cy="56" r="32" fill="#fbbf24" />{[18, 36, 54, 72].map((a, n) => <Arrow key={a} x1={58 + 46 * Math.cos((a * Math.PI) / 180)} y1={56 + 46 * Math.sin((a * Math.PI) / 180)} x2={58 + (70 + bright * 70 + n * 4) * Math.cos((a * Math.PI) / 180)} y2={56 + (70 + bright * 70 + n * 4) * Math.sin((a * Math.PI) / 180)} color="#f59e0b" width={2 + bright * 4} head={14} />)}</g> : <path d="M60 24a34 34 0 1 0 26 52a28 28 0 0 1 -26 -52z" fill="#e2e8f0" />}
          <rect y="292" width="440" height="80" fill={`rgb(${mix([176, 134, 92], [104, 68, 42], s.water / 100).join(" ")})`} />
          <path d="M220 290q-10 30 -46 48M220 290q2 34 -8 62M220 290q14 30 50 46M220 290q30 12 62 14" fill="none" stroke="#d9c3a0" strokeWidth="5" strokeLinecap="round" />
          <path d="M220 294C214 230 226 160 220 92" fill="none" stroke="#3f7d46" strokeWidth="11" strokeLinecap="round" />
          <Leaf x={222} y={250} turn={-14 + healthy * 60} fill={green} k={0.9} /><Leaf x={218} y={222} turn={194 - healthy * 60} fill={green} k={0.95} /><Leaf x={222} y={170} turn={-28 + healthy * 70} fill={green} k={1.05} /><Leaf x={218} y={140} turn={206 - healthy * 70} fill={green} k={0.8} /><Leaf x={220} y={98} turn={-62 + healthy * 60} fill={green} k={0.75} />
          {now.rate > 1 && <><Arrow x1={424} y1={196} x2={338} y2={168} color={day ? "#475569" : "#cbd5e1"} width={width} head={10 + width} />{text(412, 228, "CO₂", { size: "l" })}
            <Arrow x1={306} y1={110} x2={372} y2={58} color="#0284c7" width={width} head={10 + width} />{text(392, 46, "O₂", { size: "l", color: day ? "#075985" : "#7dd3fc" })}
            <Arrow x1={236} y1={330} x2={236} y2={268} color="#2563eb" width={width * 0.8} head={9 + width} /><T x="250" y="324" anchor="start" color="#dbeafe">{w("h2o")}</T>
            {Array.from({ length: Math.ceil(now.rate / 12) }, (_, n) => <g key={n} transform={`translate(${262 + ((n * 31) % 70)} ${150 - ((n * 17) % 30)})`}><circle className="lab-sc-rise" r="6" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2" style={{ animationDuration: `${6 - now.rate / 30}s`, animationDelay: `${-n * 0.83}s` }} /></g>)}
            <g transform="translate(118 190)"><path d="M0 -22L19 -11V11L0 22L-19 11V-11Z" fill="#fde68a" stroke="#b45309" strokeWidth="2.5" /><T x="0" y="42" color={ink}>{w("glucose")}</T></g></>}
          {now.net < 0 && <><Arrow x1={372} y1={58} x2={312} y2={104} color={day ? "#0284c7" : "#7dd3fc"} width={4} />{text(392, 46, "O₂", { size: "l" })}<Arrow x1={338} y1={168} x2={410} y2={192} color={day ? "#475569" : "#cbd5e1"} width={4} />{text(412, 228, "CO₂", { size: "l" })}</>}
        </g>
        <T x="470" y="28" anchor="start" size="s">{`${w("rate")} (%)`}</T>
        {[0, 50, 100].map((value) => <g key={value}><line x1="474" x2="700" y1={Y(value)} y2={Y(value)} stroke="#e2e8f0" strokeWidth="1.5" /><T x="468" y={Y(value) + 5} anchor="end" size="s" soft className="lab-sc-wide">{value}</T></g>)}
        <path d={`M474 54V${Y(0)}H704`} fill="none" stroke="#64748b" strokeWidth="2.5" />
        <polyline points={curve} fill="none" stroke="rgb(var(--brand-600))" strokeWidth="5" strokeLinejoin="round" />
        <Handle x={X(s[s.axis])} y={Y(now.rate)} r={12} fill="#dc2626" label={w("point")} onKey={tool.watching ? undefined : (dx, dy) => act(s.axis, s[s.axis] + (dx || -dy) * steps[s.axis])} />
        <T x="585" y="278" size="s">{w(s.axis)}</T>
        <T x="585" y="344" size="l" color="rgb(var(--brand-700))" style={{ fontSize: 40 }}>{new Intl.NumberFormat(tool.locale, { style: "percent" }).format(now.rate / 100)}</T>
      </Canvas>
      <p className="lab-sc-say" dir="ltr"><b>6 CO₂ + 6 H₂O + {w("lightN")} → C₆H₁₂O₆ + 6 O₂</b></p>
      <Facts items={[{ label: w("limiting"), value: name }, { label: w("oxygen"), value: w(gas) }]} />
    </Lab>
  );
}
