/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./earth.css";
import { useEffect, useReducer, useRef } from "react";
import { Canvas, stillness, useFrame } from "../kit/ui";
import useTool from "../kit/useTool";
import { Glow } from "./earthParts";
import { caught, H, makeSky, molecules, moveRays, scenes, SOIL, spot, surface, W } from "./greenhouse.logic";
import { clamp, flag, range, settings } from "./science.logic";
import { Facts, Lab, T, useNumber } from "./scienceParts";

const words = {
  scene: ["Atmosfer", "Atmosphere"], none: ["Sera Gazı Yok", "No Greenhouse Gas"], y1850: ["1850", "1850"], today: ["Günümüz", "Today"], twice: ["2 Katı", "Doubled"], four: ["4 Katı", "Four Times"],
  ppm: ["Karbondioksit (ppm)", "Carbon Dioxide (ppm)"], albedo: ["Yansıtma Oranı (%)", "Share Reflected (%)"], labels: ["Adları Göster", "Show Names"],
  sun: ["Güneş Işınları", "Rays From The Sun"], heat: ["Yerin Isı Işınları", "Heat From The Ground"],
  coldT: ["Donmuş Bir Dünya", "A Frozen Earth"], coldText: ["Isı ışınları doğrudan uzaya kaçar. Sera etkisi olmasa Dünya yaşam için çok soğuk olurdu.", "Heat rays escape straight to space. Without a greenhouse effect the Earth would be too cold for life."],
  goodT: ["Doğal Sera Etkisi", "The Natural Greenhouse Effect"], goodText: ["Sera gazları ısı ışınlarını tutup her yöne yayar; bir bölümü yere döner ve Dünya’yı ılık tutar.", "Greenhouse gases catch heat rays and send them on in all directions; some return and keep the Earth mild."],
  warmT: ["Artan Sera Etkisi", "A Stronger Greenhouse Effect"], warmText: ["Sera gazı arttıkça daha çok ısı ışını yere geri döner ve ortalama sıcaklık yükselir.", "With more greenhouse gas more heat rays return to the ground and the mean temperature rises."],
  temp: ["Ortalama Sıcaklık", "Mean Temperature"], than: ["1850’ye Göre Fark", "Difference From 1850"], catch: ["Modelde Tutulan Isı Işını", "Heat Rays Caught In The Model"], gases: ["Karbondioksit", "Carbon Dioxide"], picture: ["Güneş ışınları, yeryüzü ve sera gazları", "Rays of the Sun, the ground and greenhouse gases"],
  note: ["Sıcaklıklar uzun vadeli ortalamalardır: karbondioksit her iki katına çıktığında yaklaşık 3 °C artış alınmıştır (en iyi kestirim; olası aralık 2,5–4 °C). Okyanuslar yavaş ısındığı için gerçek sıcaklık bu değere yıllar sonra ulaşır. Işın ve molekül sayıları temsilîdir. En çok etkiyi su buharı yapar; metan da önemlidir. Burada hepsi tek türle gösterilmiştir; “Sera Gazı Yok” seçeneğinde su buharı da yoktur. Gerçek seralar ısıyı daha çok sıcak havanın çıkışını engelleyerek tutar. Ozon tabakasının incelmesi ayrı bir sorundur.", "Temperatures are long-term means: about 3 °C more for each doubling of carbon dioxide (best estimate; likely range 2.5–4 °C). The oceans warm slowly, so the real temperature gets there years later. The numbers of rays and molecules are only symbols. Water vapour has the largest effect and methane matters too; here one kind stands for all, and “No Greenhouse Gas” has no water vapour either. Real greenhouses keep warm mainly by stopping warm air from leaving. The thinning of the ozone layer is another problem."],
};
const fields = settings({ ppm: range(0, 1200, 5), albedo: range(20, 50), labels: flag });
export const def = {
  id: "greenhouse",
  words,
  initial: () => ({ ppm: 425, albedo: 30, labels: true }),
  check: (s) => (fields.check(s) ? s : null),
  reduce: (s, action, value) => (action === "scene" ? (Object.hasOwn(scenes, value) ? fields.put(s, "ppm", scenes[value]) : s) : fields.put(s, action, value)),
  controls: (s, w) => [
    { id: "scene", type: "choice", label: w("scene"), value: Object.keys(scenes).find((id) => scenes[id] === s.ppm) ?? "", options: Object.keys(scenes).map((id) => ({ id, label: w(id) })) },
    ...fields.controls(s, w, ["ppm", "albedo", "labels"]),
  ],
};
const wave = (long, high) => `M${-long * 2} 0q${long / 2} ${-high} ${long} 0t${long} 0t${long} 0t${long} 0`;

export default function Greenhouse() {
  const tool = useTool(def);
  const { state: s, w } = tool;
  const number = useNumber(tool);
  const [, draw] = useReducer((n) => n + 1, 0);
  const sky = useRef(null);
  if (!sky.current) { sky.current = makeSky(); for (let n = 0; n < 260; n += 1) moveRays(sky.current, s, 0.033); }
  const still = stillness();
  useFrame(!still, (seconds) => { moveRays(sky.current, s, Math.min(seconds, 0.05)); draw(); });
  useEffect(() => {
    if (!still) return;
    sky.current = makeSky();
    for (let n = 0; n < 260; n += 1) moveRays(sky.current, s, 0.033);
    draw();
  }, [still, s]);
  const temp = surface(s.ppm, s.albedo);
  const more = temp - surface(280);
  const hot = clamp((temp + 18) / 42, 0, 1);
  const count = molecules(s.ppm);
  const level = hot * 150;
  const mood = temp < 2 ? "cold" : temp < 14.6 ? "good" : "warm";
  const ice = clamp(1 - (temp - 2) / 22, 0.12, 1);
  const percent = new Intl.NumberFormat(tool.locale, { style: "percent", maximumFractionDigits: 0 });
  return (
    <Lab tool={tool} drag={{ x: "ppm", y: "albedo" }} more={["labels"]} note={w("note")}>
      <p className="lab-sc-say" role="status"><b>{w(`${mood}T`)}</b><span>{w(`${mood}Text`)}</span></p>
      <Canvas width={W} height={H} label={w("picture")}>
        <linearGradient id="ea-gh-sky" x2="0" y2="1"><stop offset="0" stopColor="#0b1739" /><stop offset=".3" stopColor="#2f74b5" /><stop offset="1" stopColor="#cdeafa" /></linearGradient>
        <linearGradient id="ea-gh-warm" x2="0" y2="1"><stop offset="0" stopColor="#f97316" stopOpacity="0" /><stop offset="1" stopColor="#f97316" /></linearGradient>
        <radialGradient id="ea-gh-c"><stop offset="0" stopColor="#94a3b8" /><stop offset="1" stopColor="#1e293b" /></radialGradient><radialGradient id="ea-gh-o" cx=".38" cy=".35"><stop offset="0" stopColor="#fecaca" /><stop offset="1" stopColor="#dc2626" /></radialGradient>
        <rect width={W} height={H} fill="url(#ea-gh-sky)" /><rect y="60" width={W} height={SOIL - 60} fill="url(#ea-gh-warm)" opacity={hot * 0.55} />
        <g transform="translate(18 10)"><Glow r={46} id="ea-gh-sun" /></g>
        <path d={`M0 ${SOIL}V236Q90 196 170 232T330 226T500 236T640 222T780 236V${SOIL}Z`} fill={temp < 2 ? "#dbe7ef" : "#7fb08e"} opacity=".9" />
        <path d={`M0 ${SOIL - 4}Q390 ${SOIL - 18} ${W} ${SOIL - 4}V${H}H0Z`} fill={temp < 2 ? "#f1f6fa" : temp > 19 ? "#c2b267" : "#6fae5c"} /><path d={`M0 ${SOIL + 26}Q390 ${SOIL + 10} ${W} ${SOIL + 26}V${H}H0Z`} fill="#8a5f4a" />
        <path d={`M${560 + 40 * (1 - ice)} ${SOIL - 6}Q612 ${SOIL - 6 - 50 * ice} 660 ${SOIL - 8 - 38 * ice}T780 ${SOIL - 10 - 26 * ice}V${SOIL + 12}H590Z`} fill="#fff" stroke="#bcd7ea" strokeWidth="2" />
        {temp >= 2 && [40, 84, 208, 470, 520].map((x, n) => <g key={x} transform={`translate(${x} ${SOIL - 8})`}><rect x="-2.5" y="-10" width="5" height="14" fill="#6b4a2b" /><path d={`M0 ${-46 - (n % 2) * 8}L14 -8H-14Z`} fill={temp > 20 ? "#8d8f45" : "#2f7a3e"} /></g>)}
        {s.ppm > 290 && <g transform={`translate(300 ${SOIL - 10})`}><rect x="-34" y="-26" width="68" height="28" fill="#64748b" />{[-22, 0].map((x) => <rect key={x} x={x} y="-56" width="12" height="32" fill="#7c8796" />)}{[-28, -8, 12].map((x) => <rect key={x} x={x + 4} y="-18" width="10" height="9" fill="#fde68a" />)}</g>}
        {[[330, 62, 1], [420, 54, 1.15]].map(([x, y, k]) => <g key={x} transform={`translate(${x} ${y}) scale(${k})`} fill="#fff" opacity=".92"><circle cx="-26" r="16" /><circle cx="-4" cy="-10" r="21" /><circle cx="20" cy="-2" r="17" /><rect x="-42" y="0" width="80" height="16" rx="8" /></g>)}
        {Array.from({ length: count }, (_, n) => { const [x, y] = spot(n); const lit = sky.current.glow[n]; return <g key={n} transform={`translate(${x} ${y}) rotate(${n * 47})`}>{lit && <circle r={22} fill="#fb923c" opacity={lit * 0.8} />}<circle cx="-9" r="6.2" fill="url(#ea-gh-o)" /><circle cx="9" r="6.2" fill="url(#ea-gh-o)" /><circle r="6.8" fill="url(#ea-gh-c)" /></g>; })}
        {sky.current.rays.map((ray, n) => <path key={n} d={ray.warm ? wave(13, 13) : wave(7, 9)} transform={`translate(${ray.x.toFixed(1)} ${ray.y.toFixed(1)}) rotate(${((Math.atan2(ray.dy, ray.dx) * 180) / Math.PI).toFixed(1)})`} fill="none" stroke={ray.warm ? "#dc2626" : "#fde047"} strokeWidth={ray.warm ? 3.4 : 3} strokeLinecap="round" />)}
        {s.labels && <g className="lab-sc-wide">{[["sun", "#fde047", 20, 7, 9], ["heat", "#f87171", 44, 13, 13]].map(([id, color, y, long, high]) => <g key={id}><rect x="540" y={y - 12} width="232" height="23" rx="11" fill="#0f172a" opacity=".6" /><path d={wave(long, high)} transform={`translate(${id === "heat" ? 574 : 566} ${y})`} fill="none" stroke={color} strokeWidth="3" /><T x="608" y={y + 5} anchor="start" size="s" color="#fff" style={{ fontSize: 12 }}>{w(id)}</T></g>)}</g>}
        <rect x="690" y="62" width="82" height="216" rx="18" fill="#fff" opacity=".9" />
        <g transform="translate(722 76)" className="lab-ea-slow"><rect x="-10" width="20" height="166" rx="10" fill="#fff" stroke="#475569" strokeWidth="3" /><circle cy="176" r="17" fill={temp < 2 ? "#3b82f6" : "#ef4444"} stroke="#475569" strokeWidth="3" /><rect x="-5" y={160 - level} width="10" height={level + 8} fill={temp < 2 ? "#3b82f6" : "#ef4444"} /></g>
        {[-18, 0, 14, 24].map((c) => { const y = 236 - ((c + 18) / 42) * 150; return <g key={c}><line x1="734" x2="742" y1={y} y2={y} stroke="#475569" strokeWidth="2" /><T x="746" y={y + 4} anchor="start" size="s" style={{ fontSize: 12 }} className="lab-sc-wide">{c}</T></g>; })}
      </Canvas>
      <Facts items={[{ label: w("temp"), value: `${number(temp)} °C`, color: "#ef4444" }, { label: w("than"), value: `${more > 0.05 ? "+" : ""}${number(more)} °C` }, { label: w("catch"), value: percent.format(caught(s.ppm)) }, { label: w("gases"), value: `${number(s.ppm)} ppm` }]} />
    </Lab>
  );
}
