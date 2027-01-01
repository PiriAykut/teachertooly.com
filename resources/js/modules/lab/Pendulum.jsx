/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useEffect } from "react";
import { PiCopyBold, PiEraserBold, PiTimerBold, PiTrashBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas, Handle } from "../kit/ui";
import useTool from "../kit/useTool";
import { angleAt, periodOf, places } from "./mechanics.logic";
import { amber, Ball, blue, green, placeWords, Plot, Two, useName, violet } from "./mechanicsParts";
import { clamp, elapsed, flag, goodClock, oneOf, range, settings, started, stopped } from "./science.logic";
import { Arrow, Facts, Lab, runButton, runWords, T, useNumber, useRedraw } from "./scienceParts";

const words = {
  ...placeWords, ...runWords, start: ["Bırak", "Let Go"],
  length: ["İp Boyu (cm)", "Length (cm)"], mass: ["Kütle (kg)", "Mass (kg)"], angle: ["Açı (°)", "Angle (°)"], arrows: ["Hız Oku", "Velocity Arrow"], curve: ["Kuramsal Eğri", "Theory Curve"],
  measure: ["5 Salınımı Ölç", "Time 5 Swings"], stopMeasure: ["Ölçümü Bırak", "Stop Timing"], twin: ["Kopyayla Karşılaştır", "Compare With A Copy"], dropTwin: ["Kopyayı Kaldır", "Remove The Copy"], clear: ["Ölçümleri Sil", "Clear Measurements"], clearAsk: ["Bütün ölçümler silinsin mi?", "Clear all measurements?"],
  counting: ["Ölçülüyor: {n} / 5 salınım", "Timing: swing {n} of 5"], ask: ["Salınım Süresi Neye Bağlı?", "What Changes The Time Of A Swing?"], askText: ["Her seferinde yalnızca bir şeyi değiştirip 5 salınımı ölçün.", "Change one thing at a time and time 5 swings."],
  axisT: ["Periyot (s)", "Period (s)"], axisL: ["İp Boyu (cm)", "Length (cm)"],
  found: ["İp uzadıkça periyot artar; kütle periyodu değiştirmez.", "A longer string makes a longer period; the mass makes no difference."],
  bob: ["Sarkacın topu: sürükleyip bırakın", "The bob: drag it and let go"], scene: ["Salınan sarkaç", "A swinging pendulum"], graph: ["Periyot ve ip boyu grafiği", "Graph of period against length"],
  hint: ["Topu sürükleyip bırakın. Bir salınım (periyot), topun gidip aynı yere dönmesidir.", "Drag the bob and let go. One swing (a period) is there and back again."],
  note: ["İpin kütlesi, hava direnci ve sürtünme katılmaz; gerçek sarkaç giderek yavaşlar. Periyot küçük açılarda T = 2π√(L/g) bağıntısına uyar; burada açının etkisi de hesaplanır: 45° için periyot yaklaşık %4 uzar. Kuramsal eğri küçük açılar içindir. Topun büyüklüğü ölçekli değildir. Jüpiter’in katı yüzeyi yoktur; değeri, basıncın Dünya’dakine yakın olduğu düzey içindir.", "The mass of the string, air drag and friction are left out; a real pendulum slowly comes to rest. For small angles the period follows T = 2π√(L/g); here the angle counts too: at 45° the period is about 4% longer. The theory curve is for small angles. The size of the bob is not to scale. Jupiter has no solid surface; its value is for the level where the pressure is near ours."],
};
const shape = { length: range(20, 300, 10), mass: range(0.1, 2, 0.1), angle: range(5, 45), place: oneOf(...Object.keys(places)), arrows: flag, curve: flag };
const fields = settings(shape);
const keys = ["length", "mass", "angle", "place"];
const pick = (s) => Object.fromEntries(keys.map((key) => [key, s[key]]));
const good = (one) => keys.every((key) => shape[key].good(one[key]));
const timeOf = (one) => periodOf(one.length / 100, places[one.place].g, one.angle);
const SWINGS = 5;

export const def = {
  id: "pendulum",
  words,
  quiet: ["record"],
  initial: () => ({ length: 150, mass: 0.5, angle: 25, place: "earth", arrows: false, curve: true, timing: false, twin: null, clock: started(stopped(), serverNow()), results: [50, 100].map((length) => ({ length, mass: 0.5, angle: 25, place: "earth" })) }),
  check: (s) => (fields.check(s) && typeof s.timing === "boolean" && goodClock(s.clock) && s.clock.at >= 0 && (s.twin === null || good(s.twin)) && s.results.length <= 24 && s.results.every(good) ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    const again = { clock: started(stopped(), now), timing: false };
    switch (action) {
      case "start": return s.clock.since === null ? { ...s, clock: started(s.clock, now), timing: false } : s;
      case "pause": return s.clock.since === null ? s : { ...s, timing: false, clock: stopped(elapsed(s.clock, now)) };
      case "measure": return { ...s, ...again, timing: true };
      case "stopMeasure": return s.timing ? { ...s, timing: false } : s;
      case "record": {
        if (!s.timing || s.clock.since === null || elapsed(s.clock, now) < SWINGS * timeOf(s)) return s;
        const one = pick(s);
        const text = JSON.stringify(one);
        return { ...s, timing: false, results: [...s.results.filter((old) => JSON.stringify(old) !== text), one].slice(-24) };
      }
      case "twin": return s.twin ? { ...s, twin: null } : { ...s, ...again, twin: pick(s) };
      case "clear": return s.results.length ? { ...s, results: [] } : s;
      // Held by hand; letting go starts the swing.
      case "hold": { const next = fields.put(s, "angle", Math.abs(value)); return { ...next, timing: false, clock: stopped(value < 0 ? timeOf(next) / 2 : 0) }; }
      default: { const next = fields.put(s, action, value); return next === s || !keys.includes(action) ? next : { ...next, ...(s.clock.since === null ? { clock: stopped() } : again) }; }
    }
  },
  controls: (s, w) => [
    runButton(w, s.clock.since !== null, false),
    s.timing ? { id: "stopMeasure", type: "button", label: w("stopMeasure"), icon: PiTimerBold, main: true } : { id: "measure", type: "button", label: w("measure"), icon: PiTimerBold, main: true },
    { id: "twin", type: "button", label: w(s.twin ? "dropTwin" : "twin"), icon: s.twin ? PiEraserBold : PiCopyBold },
    ...fields.controls(s, w, ["place", "length", "mass", "angle", "arrows", "curve"]),
    s.results.length > 0 && { id: "clear", type: "button", label: w("clear"), icon: PiTrashBold, confirm: w("clearAsk") },
  ].filter(Boolean),
};

const [PX, PY, CM] = [220, 26, 0.98];
const dots = { earth: blue, moon: "#64748b", mars: "#c2410c", jupiter: violet };
function Bob({ one, t, id, twin }) {
  const a = (angleAt(one.length / 100, places[one.place].g, one.angle, t) * Math.PI) / 180;
  const [x, y] = [PX + Math.sin(a) * one.length * CM, PY + Math.cos(a) * one.length * CM];
  const r = 9 + 11 * Math.cbrt(one.mass);
  return <g opacity={twin ? 0.55 : 1}><line x1={PX} y1={PY} x2={x} y2={y} stroke={twin ? amber : "#475569"} strokeWidth="3" /><circle cx={x} cy={y} r={r} fill={`url(#${id}${twin ? "t" : "b"})`} stroke={twin ? "#b45309" : "#7f1d1d"} strokeWidth="2" /></g>;
}
export default function Pendulum() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const id = useName();
  const t = elapsed(s.clock, serverNow());
  const { g } = places[s.place];
  const period = timeOf(s);
  useRedraw(s.clock.since !== null);
  const over = s.timing && t >= SWINGS * period && !tool.watching;
  useEffect(() => { if (over) act("record"); }, [over, act]);
  const angle = angleAt(s.length / 100, g, s.angle, t);
  const a = (angle * Math.PI) / 180;
  const far = s.length * CM;
  const [x, y] = [PX + Math.sin(a) * far, PY + Math.cos(a) * far];
  // Speed from the height it has come down; its side from where it goes next.
  const way = Math.sign(angleAt(s.length / 100, g, s.angle, t + 0.01) - angle);
  const speed = Math.sqrt(Math.max(0, 2 * g * (s.length / 100) * (Math.cos(a) - Math.cos((s.angle * Math.PI) / 180))));
  const hold = (kind, at) => {
    if (kind === "down" && Math.hypot(at.x - x, at.y - y) > 48) return false;
    if (kind === "up") { act("start"); return undefined; }
    const now = Math.round((Math.atan2(at.x - PX, Math.max(1, at.y - PY)) * 180) / Math.PI);
    act("hold", (now < 0 ? -1 : 1) * clamp(Math.abs(now), 5, 45));
    return undefined;
  };
  const e = (s.angle * Math.PI) / 180;
  const maxT = { earth: 4, moon: 10, mars: 6, jupiter: 3 }[s.place];
  const here = s.results.filter((one) => one.place === s.place);
  const shown = s.timing ? Math.min(t, SWINGS * period) : 0;
  return (
    <Lab tool={tool} drag={{ x: "angle", y: { id: "length", span: -280 } }} more={["arrows", "curve", "clear"]} hint={w("hint")} note={w("note")}>
      <p className="lab-sc-say" role="status">{s.timing ? <><b>{w("counting", { n: Math.min(SWINGS, Math.floor(t / period) + 1) })}</b><span>{`${number(shown)} s`}</span></> : <><b>{w("ask")}</b><span>{w(s.results.length > 3 ? "found" : "askText")}</span></>}</p>
      <Two a={440} b={290}>
        <Canvas className="lab-me-main" width={440} height={350} label={w("scene")} onPoint={tool.watching ? undefined : hold} style={{ background: "linear-gradient(#eef2ff,#fff)" }}>
          <defs><Ball id={`${id}b`} colors={["#fecaca", "#ef4444", "#991b1b"]} /><Ball id={`${id}t`} colors={["#fef3c7", "#f59e0b", "#b45309"]} /></defs>
          <path d={`M${PX - Math.sin(e) * far} ${PY + Math.cos(e) * far}A${far} ${far} 0 0 0 ${PX + Math.sin(e) * far} ${PY + Math.cos(e) * far}`} fill="none" stroke="#94a3b8" strokeWidth="2" strokeDasharray="4 7" />
          <line x1={PX} x2={PX} y1={PY} y2={PY + far + 24} stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="7 6" />
          <path d={`M${PX} ${PY + Math.min(54, far * 0.6)}A${Math.min(54, far * 0.6)} ${Math.min(54, far * 0.6)} 0 0 ${a > 0 ? 0 : 1} ${PX + Math.sin(a) * Math.min(54, far * 0.6)} ${PY + Math.cos(a) * Math.min(54, far * 0.6)}`} fill="none" stroke={green} strokeWidth="3" />
          <rect x={PX - 70} y="6" width="140" height="15" rx="5" fill="#475569" /><circle cx={PX} cy={PY} r="6" fill="#1e293b" />
          {s.twin && <Bob one={s.twin} t={t} id={id} twin />}
          <Bob one={s} t={t} id={id} />
          {s.arrows && speed > 0.05 && <Arrow x1={x} y1={y} x2={x + way * Math.cos(a) * speed * 34} y2={y - way * Math.sin(a) * speed * 34} color={blue} width={5} head={14} />}
          {!tool.watching && <Handle x={x} y={y} label={w("bob")} onKey={(dx, dy) => act("angle", s.angle + dx - dy)} onPress={() => act(s.clock.since === null ? "start" : "pause")}><circle r="30" fill="transparent" /></Handle>}
          <T x="14" y="52" anchor="start">{`${number(s.length)} cm`}</T><T x="14" y="76" anchor="start" color="#991b1b">{`${number(s.mass)} kg`}</T><T x="426" y="52" anchor="end" color="#15803d">{`${number(s.angle)}°`}</T>
          {s.twin && <><T x="14" y="318" anchor="start" size="s" color="#b45309">{`${number(s.twin.length)} cm · ${number(s.twin.mass)} kg`}</T><T x="14" y="338" anchor="start" size="s" color="#b45309">{`${number(s.twin.angle)}° · ${w(s.twin.place)}`}</T></>}
        </Canvas>
        <Canvas className="lab-me-side" width={290} height={350} label={w("graph")}>
          <Plot x={40} y={36} width={232} height={262} maxX={300} maxY={maxT} stepX={100} stepY={{ 3: 1, 4: 1, 6: 2, 10: 2 }[maxT]} labelX={w("axisL")} labelY={w("axisT")} number={number}
            curves={s.curve ? [{ points: Array.from({ length: 31 }, (_, n) => [n * 10, 2 * Math.PI * Math.sqrt(n / 10 / g)]), color: dots[s.place], thick: 3, pale: true }] : []}
            dots={here.map((one) => ({ x: one.length, y: timeOf(one), color: dots[s.place] }))} />
        </Canvas>
      </Two>
      {s.results.length > 0 && <Facts items={s.results.slice(-5).map((one) => ({ key: JSON.stringify(one), label: `${number(one.length)} cm · ${number(one.mass)} kg · ${one.angle}° · ${w(one.place)}`, value: `T = ${number(timeOf(one), 2)} s`, color: dots[one.place] }))} />}
    </Lab>
  );
}
