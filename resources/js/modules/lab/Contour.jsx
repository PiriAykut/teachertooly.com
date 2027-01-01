/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useMemo, useRef } from "react";
import { PiMountainsBold, PiTrashBold } from "react-icons/pi";
import { Canvas, Handle } from "../kit/ui";
import useTool from "../kit/useTool";
import { BASE, DEEP, gridOf, inMap, MOST, presets, profile, ringsAt, topOf, WIDE } from "./contour.logic";
import { clamp, flag, oneOf, range, settings, within } from "./science.logic";
import { Arrow, Facts, Lab, T, useNumber } from "./scienceParts";

const words = {
  preset: ["Yer Şekli", "Landform"], peak: ["Tepe", "Hill"], twins: ["İki Tepe Ve Boyun", "Two Hills And A Saddle"], ridge: ["Sırt", "Ridge"], steep: ["Dik Ve Yatık Yamaç", "Steep And Gentle Slope"], crater: ["Krater (Çanak)", "Crater (Hollow)"],
  step: ["Eğri Aralığı", "Contour Interval"], "50": ["50 m", "50 m"], "100": ["100 m", "100 m"], "200": ["200 m", "200 m"], add: ["Tepe Ekle", "Add A Hill"], remove: ["Tepeyi Sil", "Delete Hill"], high: ["Seçili Tepe: Yükseklik (m)", "Chosen Hill: Height (m)"], wide: ["Seçili Tepe: Genişlik", "Chosen Hill: Width"], numbers: ["Yükseltileri Yaz", "Write Heights"],
  peakText: ["İç içe kapalı eğriler bir tepeyi gösterir; en içteki eğri en yüksektir.", "Closed curves inside each other show a hill; the innermost one is the highest."],
  twinsText: ["Boyun, iki tepe arasındaki alçak geçittir; eğriler iki ayrı halka olur.", "A saddle is the low pass between two hills; the curves form two separate rings."],
  ridgeText: ["Sırtta eğriler uzar; en yüksek noktaları birleştiren çizgi sular için bölümdür.", "On a ridge the curves are long; the line along its top divides the waters."],
  steepText: ["Eğriler sıksa yamaç dik, seyrekse yatıktır.", "Close curves mean a steep slope, wide gaps a gentle one."],
  craterText: ["Ortadaki çukurda eğriler içe doğru alçalır; ok, alçalan yönü gösterir.", "In the hollow the curves go down inwards; the arrow points downhill."],
  ownText: ["Bir eğri üzerindeki bütün noktalar aynı yükseltidedir; eğriler kesişmez.", "All points on one curve are at the same height; curves never cross."],
  map: ["Haritası", "The Map"], layers: ["Üst Üste Katmanlar", "Stacked Layers"], section: ["A – B Kesiti", "Section A – B"], top: ["En Yüksek Nokta", "Highest Point"], far: ["A – B Uzaklığı", "Distance A – B"], rise: ["En Dik Yer", "Steepest Place"], between: ["İki Eğri Arası", "Between Two Curves"], hill: ["{n}. tepe", "Hill {n}"], end: ["Kesitin {n} ucu", "End {n} of the section"], scene: ["Eş yükselti eğrileri haritası, katmanlı görünüş ve kesit", "Contour map, stacked layers and a section"],
  hint: ["Tepeleri ve A ile B noktalarını haritada sürükleyin.", "Drag the hills and the points A and B on the map."],
  note: ["Arazi hayalîdir; haritanın genişliği 10 km’dir. Kesitte ve katmanlarda yükseklik abartılmıştır. Renkler fiziki haritalardaki gibi yükseltiyi gösterir, bitki örtüsünü değil. Eğim yüzdesi: 100 m yatay yolda kaç metre yükseldiğinizdir. Her beşinci eğri kalın çizilir.", "The land is made up; the map is 10 km wide. Height is exaggerated in the section and the layers. The colours show height as on physical maps, not plants. Slope in percent: how many metres you climb in 100 m across. Every fifth curve is drawn thick."],
};
const fields = settings({ step: oneOf(50, 100, 200), numbers: flag });
const high = range(-900, 1800, 50);
const wide = range(5, 30);
const good = (hill) => Array.isArray(hill) && hill.length === 4 && within(hill[0], 0, WIDE) && within(hill[1], 0, DEEP) && high.good(hill[2]) && wide.good(hill[3]);
const end = (p) => Array.isArray(p) && p.length === 2 && within(p[0], 0, WIDE) && within(p[1], 0, DEEP);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const def = {
  id: "contour",
  words,
  initial: () => ({ hills: presets.twins, sel: 1, step: 100, numbers: true, a: [8, 48], b: [94, 32] }),
  check: (s) => (fields.check(s) && Array.isArray(s.hills) && s.hills.length > 0 && s.hills.length <= MOST && s.hills.every(good) && Number.isInteger(s.sel) && within(s.sel, 0, s.hills.length - 1) && end(s.a) && end(s.b) ? s : null),
  reduce(s, action, value) {
    const put = (n, hill) => (same(hill, s.hills[n]) && s.sel === n ? s : { ...s, sel: n, hills: s.hills.map((old, at) => (at === n ? hill : old)) });
    const now = s.hills[s.sel];
    switch (action) {
      case "preset": return Object.hasOwn(presets, value) ? { ...s, hills: presets[value], sel: presets[value].length > 1 && value !== "crater" ? 1 : 0 } : s;
      case "add": return s.hills.length < MOST ? { ...s, hills: [...s.hills, [Math.round(20 + Math.random() * 60), Math.round(18 + Math.random() * 44), 700, 9]], sel: s.hills.length } : s;
      case "remove": return s.hills.length > 1 ? { ...s, hills: s.hills.filter((_, n) => n !== s.sel), sel: 0 } : s;
      case "high": return put(s.sel, [now[0], now[1], high.fit(value, now[2]), now[3]]);
      case "wide": return put(s.sel, [now[0], now[1], now[2], wide.fit(value, now[3])]);
      case "move": return s.hills[value?.n] && Number.isFinite(value.x) && Number.isFinite(value.y) ? put(value.n, [...inMap([value.x, value.y]), ...s.hills[value.n].slice(2)]) : s;
      case "a": case "b": { if (!Array.isArray(value) || !value.every(Number.isFinite) || value.length !== 2) return s; const to = inMap(value); return same(to, s[action]) ? s : { ...s, [action]: to }; }
      default: return fields.put(s, action, value);
    }
  },
  controls: (s, w) => [
    { id: "preset", type: "choice", label: w("preset"), value: Object.keys(presets).find((id) => same(presets[id], s.hills)) ?? "", options: Object.keys(presets).map((id) => ({ id, label: w(id) })) },
    { id: "high", type: "step", label: w("high"), value: s.hills[s.sel][2], min: high.min, max: high.max, step: 50 }, { id: "wide", type: "step", label: w("wide"), value: s.hills[s.sel][3], min: wide.min, max: wide.max, step: 1 },
    ...fields.controls(s, w, ["step"]),
    { id: "add", type: "button", label: w("add"), icon: PiMountainsBold, disabled: s.hills.length >= MOST }, { id: "remove", type: "button", label: w("remove"), icon: PiTrashBold, disabled: s.hills.length < 2 },
    ...fields.controls(s, w, ["numbers"]),
  ],
};

// The colours of a physical map: green low, then yellow, brown, and nearly white high up.
const scale = [[0, [91, 168, 110]], [350, [150, 200, 120]], [650, [226, 220, 142]], [1000, [224, 180, 104]], [1400, [190, 126, 76]], [1900, [150, 92, 68]], [2500, [240, 236, 232]]];
const colour = (h, dim = 1) => { const n = Math.max(1, scale.findIndex(([at]) => at >= h)); const [[a, p], [b, q]] = [scale[n - 1], scale[n]]; const t = clamp((h - a) / (b - a), 0, 1); return `rgb(${p.map((c, k) => Math.round((c + (q[k] - c) * t) * dim)).join(" ")})`; };
const K = 4; // the map's units in the drawing
const [MX, MY] = [10, 10];
const ink = "#6b3f24";

export default function Contour() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const held = useRef(null);
  const { layers, top } = useMemo(() => {
    const grid = gridOf(s.hills);
    const best = topOf(grid);
    const out = [];
    for (let level = s.step; level <= best.h; level += s.step) { const rings = ringsAt(grid, level); if (rings.length) out.push({ level, rings }); }
    return { layers: out, top: best };
  }, [s.hills, s.step]);
  const cut = useMemo(() => profile(s.hills, s.a, s.b), [s.hills, s.a, s.b]);
  const text = Object.keys(presets).find((id) => same(presets[id], s.hills)) ?? "own";
  const places = { ...Object.fromEntries(s.hills.map(([x, y], n) => [n, [x, y]])), a: s.a, b: s.b };
  const drag = (kind, at) => {
    const [x, y] = [(at.x - MX) / K, (at.y - MY) / K];
    if (kind === "down") {
      // The nearest thing; of two in one place, the chosen one.
      const near = Object.keys(places).map((id) => [id, Math.hypot(places[id][0] - x, places[id][1] - y) - (id === String(s.sel) ? 0.1 : 0)]).sort((a, b) => a[1] - b[1])[0];
      held.current = near[1] < 7 ? near[0] : null;
      if (held.current === null) return false;
    }
    if (held.current === "a" || held.current === "b") act(held.current, [x, y]);
    else act("move", { n: Number(held.current), x, y });
    return undefined;
  };
  const path = (rings, place) => rings.map((ring) => `M${ring.map(([x, y]) => place(x, y)).join("L")}Z`).join("");
  const onMap = (x, y) => `${(MX + x * K).toFixed(1)},${(MY + y * K).toFixed(1)}`;
  const bold = (level) => level % (s.step * 5) === 0;
  const lift = Math.min(0.062, 92 / Math.max(700, top.h - BASE * 0.5));
  const stack = (up) => (x, y) => `${(606 + (x - 50) * 2.75 + (y - 40) * -0.95).toFixed(1)},${(136 + (y - 40) * 1.02 - up * lift).toFixed(1)}`;
  const high2 = Math.max(600, Math.ceil(top.h / 200) * 200);
  const [X, Y] = [(t) => 470 + t * 312, (h) => 334 - (h / high2) * 108];
  const line = cut.line.map((h, n) => `${X(n / 100).toFixed(1)},${Y(h).toFixed(1)}`);
  const ab = (t) => [MX + (s.a[0] + (s.b[0] - s.a[0]) * t) * K, MY + (s.a[1] + (s.b[1] - s.a[1]) * t) * K];
  // Where the section crosses a curve.
  const crossings = layers.flatMap(({ level }) => cut.line.slice(1).flatMap((h, n) => ((h >= level) !== (cut.line[n] >= level) ? [{ level, t: (n + (level - cut.line[n]) / (h - cut.line[n])) / 100 }] : [])));
  const hollow = s.hills.find((hill) => hill[2] < 0);
  return (
    <Lab tool={tool} drag={{ x: "wide", y: "high" }} more={["add", "remove", "numbers", "step"]} note={`${w("hint")} ${w("note")}`}>
      <p className="lab-sc-say" role="status"><span>{w(`${text}Text`)}</span></p>
      <Canvas width={800} height={342} label={w("scene")} onPoint={tool.watching ? undefined : drag}>
        <clipPath id="ea-co-map"><rect x={MX + 0.5} y={MY + 0.5} width={WIDE * K - 1} height={DEEP * K - 1} rx="12" /></clipPath>
        <g clipPath="url(#ea-co-map)">
          <rect x={MX} y={MY} width={WIDE * K} height={DEEP * K} fill={colour(0)} />
          {layers.map(({ level, rings }) => <path key={level} d={path(rings, onMap)} fill={colour(level)} fillRule="evenodd" stroke={ink} strokeWidth={bold(level) ? 2.4 : 1} strokeOpacity={bold(level) ? 0.95 : 0.7} />)}
          {s.numbers && layers.filter(({ level }) => bold(level) || (s.step === 200 && level % 400 === 0)).flatMap(({ level, rings }) => rings.map((ring, n) => { const [x, y] = ring.reduce((best, one) => (one[1] > best[1] ? one : best)); return y > DEEP - 3 || y < 3 || ring.length < 10 ? null : <T key={`${level}-${n}`} x={MX + x * K} y={MY + y * K + 4} size="s" color={ink} halo className="lab-sc-wide" style={{ fontSize: 12, fontWeight: 700, strokeWidth: 4, stroke: colour(level) }}>{level}</T>; }))}
          {hollow && <Arrow x1={MX + hollow[0] * K + 36} y1={MY + hollow[1] * K} x2={MX + hollow[0] * K + 14} y2={MY + hollow[1] * K} color={ink} width={2.5} head={10} />}
        </g>
        <line x1={ab(0)[0]} y1={ab(0)[1]} x2={ab(1)[0]} y2={ab(1)[1]} stroke="#dc2626" strokeWidth="3" strokeDasharray="9 6" />
        {crossings.length < 60 && crossings.map(({ level, t }) => <circle key={`${level}${t}`} cx={ab(t)[0]} cy={ab(t)[1]} r="3.2" fill="#dc2626" stroke="#fff" strokeWidth="1" />)}
        <g stroke="#0f172a" strokeWidth="2.5"><path d={`M${MX + 16} ${MY + DEEP * K - 14}v-6m0 6h40m0 0v-6`} fill="none" /></g><T x={MX + 36} y={MY + DEEP * K - 22} size="s" halo className="lab-sc-wide">1 km</T>
        {s.hills.map(([x, y, h], n) => (
          <Handle key={n} x={MX + x * K} y={MY + y * K} label={w("hill", { n: n + 1 })} aria-pressed={n === s.sel} onKey={tool.watching ? undefined : (dx, dy) => act("move", { n, x: x + dx * 2, y: y + dy * 2 })}>
            <circle r="24" fill="transparent" /><circle r={n === s.sel ? 13 : 10} fill={n === s.sel ? "rgb(var(--brand-600))" : "#475569"} stroke="#fff" strokeWidth="3" /><path d={h < 0 ? "M-5 -3H5L0 5Z" : "M-5 4H5L0 -5Z"} fill="#fff" />
          </Handle>
        ))}
        {["a", "b"].map((id) => <Handle key={id} x={MX + s[id][0] * K} y={MY + s[id][1] * K} label={w("end", { n: id.toUpperCase() })} onKey={tool.watching ? undefined : (dx, dy) => act(id, [s[id][0] + dx * 2, s[id][1] + dy * 2])}><circle r="24" fill="transparent" /><circle r="13" fill="#dc2626" stroke="#fff" strokeWidth="3" /><text y="5.5" textAnchor="middle" fontSize="15" style={{ fill: "#fff", fontWeight: 800 }}>{id.toUpperCase()}</text></Handle>)}
        <rect x="422" y="10" width="368" height="184" rx="12" fill="#eef5fa" />
        <path d={path([[[0, 0], [WIDE, 0], [WIDE, DEEP], [0, DEEP]]], stack(-60))} fill="#3f7a52" /><path d={path([[[0, 0], [WIDE, 0], [WIDE, DEEP], [0, DEEP]]], stack(0))} fill={colour(0)} />
        {layers.map(({ level, rings }) => <g key={level}>{[0.35, 0.7].map((part) => <path key={part} d={path(rings, stack(level - s.step * part))} fill={colour(level, 0.72)} fillRule="evenodd" />)}<path d={path(rings, stack(level))} fill={colour(level)} fillRule="evenodd" stroke={ink} strokeWidth={bold(level) ? 1.6 : 0.6} strokeOpacity=".75" /></g>)}
        <T x="434" y="30" anchor="start" size="s" soft className="lab-sc-wide">{w("layers")}</T>
        <rect x="422" y="202" width="368" height="136" rx="12" fill="#eef5fa" />
        {[0, 1, 2, 3, 4, 5].map((n) => { const h = n * (high2 > 1100 ? 500 : 250); return h > high2 ? null : <g key={n}><line x1="470" x2="782" y1={Y(h)} y2={Y(h)} stroke="#cbd5e1" strokeWidth="1" /><T x="464" y={Y(h) + 4} anchor="end" size="s" soft className="lab-sc-wide" style={{ fontSize: 12 }}>{number(h, 0)}</T></g>; })}
        <linearGradient id="ea-co-cut" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={Y(0)} y2={Y(high2)}>{[0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => <stop key={t} offset={t} stopColor={colour(t * high2)} />)}</linearGradient>
        <path d={`M${X(0)},${Y(0)}L${line.join("L")}L${X(1)},${Y(0)}Z`} fill="url(#ea-co-cut)" /><path d={`M${line.join("L")}`} fill="none" stroke={ink} strokeWidth="3" strokeLinejoin="round" />
        {crossings.length < 60 && crossings.map(({ level, t }) => <circle key={`${level}${t}`} cx={X(t)} cy={Y(level)} r="3.2" fill="#dc2626" stroke="#fff" strokeWidth="1" />)}
        <T x="474" y="222" anchor="start" size="s" color="#b91c1c" className="lab-sc-wide">{w("section")}</T>
      </Canvas>
      <Facts items={[{ label: w("top"), value: `${number(top.h, 0)} m` }, { label: w("between"), value: `${s.step} m` }, { label: w("far"), value: `${number(cut.km)} km`, color: "#dc2626" }, { label: w("rise"), value: tool.lang === "tr" ? `%${number(cut.steep * 100, 0)}` : `${number(cut.steep * 100, 0)}%` }]} />
    </Lab>
  );
}
