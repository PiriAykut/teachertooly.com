/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { lazy, Suspense, useMemo, useRef } from "react";
import { serverNow } from "../../pair";
import Scene from "../kit/Scene";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import "./space3d.css";
import { mod, on, rad, runs } from "./earth.logic";
import { Glow } from "./earthParts";
import { clamp, elapsed, goodClock, oneOf, range, settings, started, stopped } from "./science.logic";
import { Facts, Lab, runButton, runWords, T, useNumber, useRedraw } from "./scienceParts";
import { hoursOf, noonHeight, overhead, seasonAt, YEAR } from "./seasons.logic";

const Flat = lazy(() => import("./SeasonsFlat"));

const words = {
  ...runWords,
  jump: ["Tarihe Git", "Go To Date"], date: ["Yılın Günü", "Day Of The Year"], tilt: ["Eksen Eğikliği (°)", "Tilt Of The Axis (°)"], latitude: ["Enlem (Kuzey +)", "Latitude (North +)"], place: ["Yer", "Place"],
  equator: ["Ekvator", "Equator"], ankara: ["Ankara", "Ankara"], oslo: ["Oslo", "Oslo"], pole: ["Kuzey Kutbu", "North Pole"], sydney: ["Sidney", "Sydney"],
  spring: ["İlkbahar", "Spring"], summer: ["Yaz", "Summer"], autumn: ["Sonbahar", "Autumn"], winter: ["Kış", "Winter"], none: ["Mevsim Yok", "No Seasons"],
  north: ["Kuzey Yarım Küre", "Northern Hemisphere"], south: ["Güney Yarım Küre", "Southern Hemisphere"], length: ["Gündüz Süresi", "Length Of The Day"], noon: ["Öğle Güneşinin Açısı", "Height Of The Noon Sun"], over: ["Güneşin Dik Geldiği Enlem", "Sun Overhead At Latitude"],
  hm: ["{h} sa {m} dk", "{h} h {m} min"], chart: ["Yıl Boyunca Gündüz Süresi (Saat)", "Length Of The Day Through The Year (Hours)"], noonSun: ["Öğle Vakti", "At Noon"], night: ["Kutup Gecesi", "Polar Night"],
  tiltText: ["Mevsimlerin nedeni, hep aynı yöne bakan Dünya ekseninin eğik olmasıdır.", "Seasons come from the tilt of the Earth’s axis, which always points the same way."],
  noTilt: ["Dik eksende gece ve gündüz hep 12’şer saattir; mevsimler oluşmaz.", "Upright axis: day and night always last 12 hours, and there are no seasons."],
  moreTilt: ["Eğiklik arttıkça yaz ile kış arasındaki fark büyür.", "The greater the tilt, the greater the difference between summer and winter."], lessTilt: ["Eğiklik azaldıkça yaz ile kış arasındaki fark küçülür.", "The smaller the tilt, the smaller the difference between summer and winter."],
  look: ["Görünüm", "View"], orbit: ["Yörünge", "Orbit"], earth: ["Yakından Dünya", "Earth Up Close"], scene: ["Güneş çevresinde dolanan, ekseni eğik Dünya", "The Earth with its tilted axis going round the Sun"],
  hint: ["Dünya’yı yörüngesinde, boş yeri ise bakışı çevirmek için sürükleyin; eksen eğikliğini değiştirip grafiği izleyin.", "Drag the Earth around its orbit, or the empty space to look from elsewhere; change the tilt and watch the graph."],
  note: ["Mevsimlerin nedeni Güneş’e uzaklık değildir: Dünya, Güneş’e en çok ocak başında yaklaşır. Yörünge daireye çok yakındır; yandan bakınca basık görünür. Boyutlar ve uzaklıklar ölçekli değildir, Dünya’nın kendi çevresindeki dönüşü çok yavaşlatılmıştır. Yakından görünümde Dünya, Güneş hep solda kalacak yönden çizilir; bu yüzden eksen dönüyor gibi görünür, ama uzaydaki yönü değişmez. Güneş bir nokta sayılmış, havanın ışığı bükmesi katılmamıştır: gerçek gündüz birkaç dakika daha uzundur. Gerçek eğiklik 23,4°’dir. Tropikal kuşakta dört mevsim belirgin değildir.", "The distance to the Sun is not the cause: the Earth is nearest to it in early January. The orbit is nearly a circle; from the side it looks flat. Sizes and distances are not to scale, and the daily turning of the Earth is slowed down very much. Up close the Earth is always drawn with the Sun on the left, so its axis seems to swing, but its direction in space does not change. The Sun counts as a point and the bending of light in air is left out: real days are a few minutes longer. The real tilt is 23.4°. In the tropics there are no four clear seasons."],
};
const places = { equator: 0, ankara: 40, oslo: 60, pole: 90, sydney: -34 };
const marks = [80, 172, 266, 355];
const RATE = 14; // days in a second
const fields = settings({ tilt: range(0, 45, 0.1), latitude: range(-90, 90), look: oneOf("orbit", "earth") });
const extras = { look: "orbit", view: null };
const goodView = (view) => view === null || (Array.isArray(view) && view.length === 6 && view.every((v) => Number.isFinite(v) && Math.abs(v) < 20));
const dateOf = (s, now) => mod(elapsed(s.clock, now, RATE) - 1, YEAR) + 1;
export const def = {
  id: "seasons",
  words,
  initial: () => ({ ...extras, clock: started(stopped(150), serverNow()), tilt: 23.4, latitude: 40 }),
  quiet: ["view"],
  check(saved) {
    const s = { ...extras, ...saved };
    return fields.check(s) && goodView(s.view) && goodClock(s.clock) && s.clock.at >= 0 ? s : null;
  },
  reduce(s, action, value) {
    switch (action) {
      case "start": case "pause": return runs(s, action, serverNow(), RATE);
      case "jump": return marks.includes(value) ? { ...s, clock: stopped(value) } : s;
      case "date": return Number.isFinite(value) ? { ...s, clock: stopped(clamp(value, 1, 365)) } : s;
      case "place": return Object.hasOwn(places, value) ? fields.put(s, "latitude", places[value]) : s;
      case "view": return goodView(value) ? { ...s, view: value } : s;
      case "look": { const next = fields.put(s, action, value); return next === s ? s : { ...next, view: null }; }
      default: return fields.put(s, action, value);
    }
  },
  controls(s, w) {
    const day = clamp(Math.round(dateOf(s, serverNow())), 1, 365);
    return [
      runButton(w, on(s)),
      { id: "jump", type: "choice", label: w("jump"), value: marks.includes(day) ? day : "", options: marks.map((id) => ({ id, label: new Intl.DateTimeFormat(w.site && w.site !== "en" ? w.site : w.lang === "tr" ? "tr" : "en-GB", { day: "numeric", month: "long", timeZone: "UTC" }).format(Date.UTC(2025, 0, id)) })) },
      { id: "place", type: "choice", label: w("place"), value: Object.keys(places).find((id) => places[id] === s.latitude) ?? "", options: Object.keys(places).map((id) => ({ id, label: w(id) })) },
      ...fields.controls(s, w, ["look", "tilt", "latitude"]),
      { id: "date", type: "step", label: w("date"), value: day, min: 1, max: 365, step: 1 },
    ];
  },
};

const make = async (stage, THREE) => (await import("./seasons3d")).default(stage, THREE);
make.warm = () => import("./seasons3d");
const homes = { orbit: { at: [0, -0.2, 0], far: 10.2, turn: 0, tilt: 0.38, wide: 1.85 }, earth: { at: [-0.9, -0.05, 0], far: 9.4, turn: 0, tilt: 0.06, wide: 1.45 } };

export default function Seasons() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  useRedraw(on(s));
  const day = dateOf(s, serverNow());
  const sun = overhead(day, s.tilt);
  const hours = hoursOf(s.latitude, sun);
  const noon = noonHeight(s.latitude, sun);
  const season = seasonAt(day, s.tilt);
  const named = (n) => w(season === null ? "none" : ["spring", "summer", "autumn", "winter"][(season + n) % 4]);
  const date = new Intl.DateTimeFormat(tool.locale, { day: "numeric", month: "long", timeZone: "UTC" });
  const month = new Intl.DateTimeFormat(tool.locale, { month: "narrow", timeZone: "UTC" });
  const live = !tool.watching, running = on(s), hand = useRef(null);
  const data = useMemo(() => ({
    read: () => ({ day: dateOf(s, serverNow()), tilt: s.tilt, latitude: s.latitude }), look: s.look, free: live, running, hand,
    dates: marks.map((d) => new Intl.DateTimeFormat(tool.locale, { day: "numeric", month: "long", timeZone: "UTC" }).format(Date.UTC(2025, 0, d))), poles: tool.lang === "tr" ? ["K", "G"] : ["N", "S"],
  }), [s, live, running, tool.locale, tool.lang]);
  const drag = (kind, point) => { const a = hand.current?.(point); if (Number.isFinite(a)) act("date", clamp(Math.round(mod(((a - 90) / 360) * YEAR + 79, YEAR)) + 1, 1, 365)); };
  const [X, Y] = [(d) => 48 + ((d - 1) / 364) * 452, (h) => 358 - (h / 24) * 106];
  const curve = Array.from({ length: 92 }, (_, n) => { const d = Math.min(365, 1 + n * 4); return `${X(d).toFixed(1)},${Y(hoursOf(s.latitude, overhead(d, s.tilt))).toFixed(1)}`; }).join("L");
  const minutes = Math.round(hours * 60);
  const text = s.tilt < 0.5 ? "noTilt" : s.tilt > 24.5 ? "moreTilt" : s.tilt < 22 ? "lessTilt" : "tiltText";
  const light = clamp(noon / 25, 0, 1);
  const [px, py] = [700, 348];
  return (
    <Lab tool={tool} drag={{ x: { id: "date", wrap: true }, y: "tilt" }} more={["place", "date"]} note={`${w("hint")} ${w("note")}`}>
      <p className="lab-sc-say" role="status"><b>{date.format(Date.UTC(2025, 0, Math.round(day)))}</b><span>{w(text)}</span></p>
      <div className="lab-sky">
        <Scene make={make} data={data} home={homes[s.look]} view={s.view} onView={live ? (view) => act("view", view) : undefined} onDrag={live ? drag : undefined} tall={0.46} label={w("scene")}
          flat={<Suspense fallback={null}><Flat s={s} act={act} w={w} live={live} day={day} sun={sun} label={w("scene")} turkish={tool.lang === "tr"} /></Suspense>} />
      </div>
      <div className="lab-sky-two">
        <Canvas width={500} height={148} label={w("chart")}><g transform="translate(-14 -226)">
          <rect x="14" y="226" width="500" height="148" rx="14" fill="#fff" />
          <T x="48" y="244" anchor="start" size="s" className="lab-sc-wide">{w("chart")}</T>
          <rect x="48" y={Y(24)} width="452" height={Y(0) - Y(24)} fill="#33427a" />
          <path d={`M48,${Y(0)}L${curve}L500,${Y(0)}Z`} fill="#fde68a" /><path d={`M${curve}`} fill="none" stroke="#f59e0b" strokeWidth="3.5" />
          {[6, 12, 18].map((h) => <line key={h} x1="48" x2="500" y1={Y(h)} y2={Y(h)} stroke={h === 12 ? "#64748b" : "#94a3b8"} strokeWidth={h === 12 ? 1.6 : 0.8} strokeDasharray="4 5" />)}
          {[0, 12, 24].map((h) => <T key={h} x="42" y={Y(h) + (h ? (h === 24 ? 10 : 5) : 0)} anchor="end" size="s" style={{ fontSize: 13 }}>{h}</T>)}
          {Array.from({ length: 12 }, (_, n) => <T key={n} x={X(15 + n * 30.4)} y="371" size="s" soft className="lab-sc-wide" style={{ fontSize: 12 }}>{month.format(Date.UTC(2025, n, 15))}</T>)}
          <line x1={X(day)} x2={X(day)} y1={Y(0)} y2={Y(24)} stroke="#dc2626" strokeWidth="2" /><circle cx={X(day)} cy={Y(hours)} r="8" fill="#dc2626" stroke="#fff" strokeWidth="2.5" />
        </g></Canvas>
        <Canvas width={258} height={148} label={w("noonSun")}><g transform="translate(-528 -226)">
          <clipPath id="ea-se-noon"><rect x="528" y="226" width="258" height="148" rx="14" /></clipPath>
          <g clipPath="url(#ea-se-noon)">
            <rect x="528" y="226" width="258" height="148" fill="#16213f" /><rect x="528" y="226" width="258" height="148" fill="#a8dcf8" opacity={light} />
            <g transform={`translate(${px - 128 * Math.cos(noon * rad)} ${py - 100 * Math.sin(noon * rad)})`}><Glow r={15} id="ea-se-noonsun" /></g>
            <path d={`M${px - 128} ${py}A128 100 0 0 1 ${px} ${py - 100}`} fill="none" stroke="#fff" strokeWidth="1.5" strokeDasharray="4 6" opacity=".8" />
            <rect x="528" y={py} width="258" height="40" fill={noon > 0 ? "#7bb661" : "#33503f"} />
            {noon > 1 && <path d={`M${px} ${py + 2}h${Math.min(200, 44 / Math.tan(noon * rad))}v6h${-Math.min(200, 44 / Math.tan(noon * rad))}z`} fill="#1f3d22" opacity=".55" />}
            <rect x={px - 4} y={py - 44} width="8" height="50" rx="3" fill="#8a5a2b" />
            {noon > 0 && <line x1={px} y1={py - 44} x2={px - 110 * Math.cos(noon * rad)} y2={py - 44 - 46 * Math.sin(noon * rad)} stroke="#f59e0b" strokeWidth="2" strokeDasharray="5 5" />}
            <T x="657" y="367" color="#fff">{noon > 0 ? `${w("noonSun")}: ${number(noon, 0)}°` : w("night")}</T>
          </g>
        </g></Canvas>
      </div>
      <Facts items={[{ label: w("north"), value: named(0) }, { label: w("south"), value: named(2) }, { label: w("length"), value: w("hm", { h: Math.floor(minutes / 60), m: minutes % 60 }), color: "#f59e0b" }, { label: w("over"), value: `${number(sun)}°` }]} />
    </Lab>
  );
}
