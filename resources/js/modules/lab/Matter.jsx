/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { lazy, Suspense, useEffect, useMemo, useReducer } from "react";
import { PiFireBold, PiPauseBold, PiSnowflakeBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import Scene from "../kit/Scene";
import { stillness } from "../kit/ui";
import useTool from "../kit/useTool";
import { Pic, Pics, Say } from "./chemParts";
import { stateAt, STOPS, substances } from "./matter.logic";
import { clamp, elapsed, goodClock, oneOf, settings, started, stopped } from "./science.logic";
import { Facts, Lab, T, useNumber, useRedraw } from "./scienceParts";

const Flat = lazy(() => import("./MatterFlat"));

const words = {
  kind: ["Madde", "Substance"], water: ["Su", "Water"], alcohol: ["Alkol (Etanol)", "Alcohol (Ethanol)"], oxygen: ["Oksijen", "Oxygen"], mercury: ["Cıva", "Mercury"], iron: ["Demir", "Iron"],
  heatUp: ["Isıt", "Heat"], coolDown: ["Soğut", "Cool"], stop: ["Durdur", "Stop"], heat: ["Verilen Isı (%)", "Heat Given (%)"], jump: ["Hâle Git", "Go To State"],
  solid: ["Katı", "Solid"], melting: ["Hâl Değişimi: Katı ve Sıvı", "Changing: Solid And Liquid"], liquid: ["Sıvı", "Liquid"], boiling: ["Hâl Değişimi: Sıvı ve Gaz", "Changing: Liquid And Gas"], gas: ["Gaz", "Gas"],
  melts: ["Erime", "Melting"], freezes: ["Donma", "Freezing"], boils: ["Kaynama", "Boiling"], condenses: ["Yoğuşma", "Condensing"],
  solidText: ["Tanecikler sıkı ve düzenli durur, yerlerinde titreşir. Maddenin belirli bir şekli vardır.", "Particles are packed close in order and vibrate in place. A solid keeps its shape."], liquidText: ["Tanecikler birbirine yakındır ama kayarak yer değiştirir. Sıvı, kabının şeklini alır.", "Particles stay close but slide past each other. A liquid takes the shape of its container."], gasText: ["Tanecikler birbirinden uzaktır, hızla her yöne gider. Gaz, kabı tümüyle doldurur.", "Particles are far apart and fly in all directions. A gas fills its whole container."],
  changeText: ["Verilen ısı tanecikleri birbirinden ayırmaya gider; bu sırada sıcaklık değişmez.", "The heat goes into pulling the particles apart, so the temperature does not change meanwhile."],
  backText: ["Tanecikler bir araya gelirken çevreye ısı verir; bu sırada sıcaklık değişmez.", "Coming together, the particles give off heat, so the temperature does not change meanwhile."],
  curve: ["Isınma eğrisi", "Heating curve"], scene: ["{name}: tanecik modeli ve ısınma eğrisi", "{name}: particle model and heating curve"], axisHeat: ["Verilen Isı", "Heat Given"], axisTemp: ["Sıcaklık", "Temperature"],
  look: ["Taneciklerin Görünümü", "Look Of The Particles"], shapes: ["Molekül Ve Atom", "Molecules And Atoms"], balls: ["Basit Top", "Simple Balls"],
  shape: ["Şekli", "Shape"], volume: ["Hacmi", "Volume"], fixed: ["Belirli", "Fixed"], ofVessel: ["Kabın Şekli", "Of The Container"], ofGas: ["Kabın Hacmi", "Of The Container"], between: ["Değişiyor", "Changing"], press: ["Sıkıştırılabilir Mi?", "Can Be Compressed?"], yes: ["Evet", "Yes"], no: ["Hayır", "No"],
  hint: ["Isıtın, soğutun ya da eğrinin üzerindeki kırmızı noktayı sürükleyin. Kabı çevirmek için sürükleyin.", "Heat, cool, or drag the red dot along the curve. Drag the jar to turn it."],
  note: ["Şematik model: gerçek tanecikler gözle görülmez, sayıları çok fazladır; büyüklük ve hızları ölçekli değildir. Değerler deniz seviyesindeki normal basınç içindir. Buharlaşmanın kaynama noktasının altında da olduğu gösterilmez. Su özeldir: buzda moleküller altıgen ve boşluklu dizilir, bu yüzden buz sudan daha az yoğundur ve suda yüzer. Gazda tanecikler gerçekte çizilenden çok daha seyrektir. Eğrideki bölümlerin genişliği ölçekli değildir.", "Schematic model: real particles are far too small to see and far more numerous; size and speed are not to scale. Values are for normal pressure at sea level. Evaporation below the boiling point is not shown. Water is special: in ice the molecules stand in an open hexagonal order, so ice is less dense than water and floats. Real gas particles are much further apart than drawn. The widths of the parts of the curve are not to scale."],
};
const RATE = 5; // how much of the heat in one second
const fields = settings({ kind: oneOf(...Object.keys(substances)), way: oneOf(-1, 0, 1), look: oneOf("shapes", "balls") });
const extras = { look: "shapes" };
const heatOf = (s, now) => clamp(s.clock.since === null ? s.clock.at : elapsed(s.clock, now, RATE * s.way), 0, 100);
const middles = { solid: 9, liquid: 49, gas: 94 };
export const def = {
  id: "matter",
  words,
  initial: () => ({ ...extras, kind: "water", way: 0, clock: stopped(49) }),
  check(saved) {
    const s = { ...extras, ...saved };
    return fields.check(s) && goodClock(s.clock) && s.clock.at >= 0 && s.clock.at <= 100 && (s.way !== 0) === (s.clock.since !== null) ? s : null;
  },
  reduce(s, action, value) {
    const now = serverNow();
    const heat = heatOf(s, now);
    const go = (way) => ({ ...s, way, clock: way ? started(stopped(heat), now) : stopped(heat) });
    switch (action) {
      case "heatUp": return go(1);
      case "coolDown": return go(-1);
      case "stop": return s.way ? go(0) : s;
      case "heat": return Number.isFinite(value) ? { ...s, way: 0, clock: stopped(clamp(value, 0, 100)) } : s;
      case "jump": return Object.hasOwn(middles, value) ? { ...s, way: 0, clock: stopped(middles[value]) } : s;
      case "kind": case "look": return fields.put(s, action, value);
      default: return s;
    }
  },
  controls(s, w) {
    const heat = heatOf(s, serverNow());
    const { phase } = stateAt(s.kind, heat);
    const moving = s.way && heat > 0 && heat < 100;
    return [
      { id: "heatUp", type: "button", label: w("heatUp"), icon: PiFireBold, main: true, disabled: heat >= 100 },
      { id: "coolDown", type: "button", label: w("coolDown"), icon: PiSnowflakeBold, disabled: heat <= 0 },
      { id: "stop", type: "button", label: w("stop"), icon: PiPauseBold, disabled: !moving },
      { id: "jump", type: "choice", label: w("jump"), value: phase, options: Object.keys(middles).map((id) => ({ id, label: w(id) })) },
      ...fields.controls(s, w, ["kind"]),
      { id: "heat", type: "step", label: w("heat"), value: Math.round(heat), min: 0, max: 100, step: 1 },
      ...fields.controls(s, w, ["look"]),
    ];
  },
};

const make = async (stage, THREE) => (await import("./matter3d")).default(stage, THREE);
make.warm = () => import("./matter3d");
const home = { at: [0, 1.42, 0], far: 10.9, turn: 0.1, tilt: 0.13, wide: 0.78 };
// The heating curve, in a drawing of 380 × 262.
const [LEFT, FLOOR, WIDE, HIGH] = [22, 214, 344, 170];

export default function Matter() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const [, draw] = useReducer((n) => n + 1, 0);
  useRedraw(s.way !== 0);
  const heat = heatOf(s, serverNow());
  const now = stateAt(s.kind, heat);
  const still = stillness();
  // At either end the heater is switched off.
  const over = s.way !== 0 && (s.way > 0 ? heat >= 100 : heat <= 0) && !tool.watching;
  useEffect(() => { if (over) act("stop"); }, [over, act]);
  const { color, melt, boil } = substances[s.kind];
  const data = useMemo(() => ({ read: () => { const at = heatOf(s, serverNow()); return { heat: at, ...stateAt(s.kind, at) }; }, kind: s.kind, look: s.look, way: s.way, color, still }), [s, color, still]);
  const [low, high] = [now.temps[0], now.temps[5]];
  const X = (value) => LEFT + (value / 100) * WIDE;
  const Y = (temp) => FLOOR - ((temp - low) / (high - low)) * HIGH;
  const changing = now.phase === "melting" ? (s.way < 0 ? "freezes" : "melts") : now.phase === "boiling" ? (s.way < 0 ? "condenses" : "boils") : null;
  const text = { solid: "solidText", liquid: "liquidText", gas: "gasText" }[now.phase] ?? (s.way < 0 ? "backText" : "changeText");
  const traits = { solid: ["fixed", "fixed", "no"], liquid: ["ofVessel", "fixed", "no"], gas: ["ofVessel", "ofGas", "yes"] }[now.phase] ?? ["between", "between", "between"];
  const point = (kind, at) => { act("heat", clamp(Math.round(((at.x - LEFT) / WIDE) * 100), 0, 100)); draw(); };
  return (
    <Lab tool={tool} drag={{ x: "heat" }} more={["look"]} hint={w("hint")} note={w("note")}>
      <Say head={changing ? w(changing) : w(now.phase)}>{w(text)}</Say>
      <Pics>
        <Scene make={make} data={data} home={home} tall={1.12} label={w("scene", { name: w(s.kind) })} flat={<Suspense fallback={null}><Flat s={s} w={w} read={data.read} /></Suspense>} />
        <div className="lab-ch-side">
          <Pic width={380} height={270} label={w("curve")} onPoint={tool.watching ? undefined : point}>
            {STOPS.slice(0, 5).map((stop, n) => <rect key={stop} x={X(stop)} y={FLOOR - HIGH - 6} width={X(STOPS[n + 1]) - X(stop)} height={HIGH + 6} fill={["#dbeafe", "#eef4ff", "#ccfbf1", "#fff7ed", "#ffedd5"][n]} opacity={heat >= stop && (heat < STOPS[n + 1] || n === 4) ? 1 : 0.45} />)}
            {[melt, boil].map((temp) => <line key={temp} x1={LEFT} x2={LEFT + WIDE} y1={Y(temp)} y2={Y(temp)} stroke="#94a3b8" strokeWidth="1.3" strokeDasharray="5 5" />)}
            <path d={`M${LEFT} ${FLOOR - HIGH - 12}V${FLOOR}H${LEFT + WIDE + 6}`} fill="none" stroke="#64748b" strokeWidth="2.4" />
            <polyline points={STOPS.map((stop, n) => `${X(stop)},${Y(now.temps[n])}`).join(" ")} fill="none" stroke="rgb(var(--brand-600))" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
            <T x={LEFT + WIDE} y={Y(melt) + 20} anchor="end" size="s" halo>{`${w("melts")}: ${number(melt)} °C`}</T>
            <T x={LEFT + 8} y={Y(boil) - 9} anchor="start" size="s" halo>{`${w("boils")}: ${number(boil)} °C`}</T>
            <circle cx={X(heat)} cy={Y(now.temp)} r="11" fill="#dc2626" stroke="#fff" strokeWidth="3" />
            {[[0, "solid"], [2, "liquid"], [4, "gas"]].map(([n, name]) => <T key={name} x={X((STOPS[n] + STOPS[n + 1]) / 2)} y={FLOOR + 19} size="s">{w(name)}</T>)}
            <T x={LEFT + WIDE} y={FLOOR + 40} anchor="end" size="s" soft>{`${w("axisHeat")} →`}</T>
            <T x={LEFT - 12} y="20" anchor="start" size="s" soft>{`${w("axisTemp")} ↑`}</T>
            <T x={LEFT} y={FLOOR + 49} anchor="start" size="l" color="#b91c1c" style={{ fontSize: 27 }}>{`${number(now.temp, 0)} °C`}</T>
          </Pic>
          <Facts items={["shape", "volume", "press"].map((id, n) => ({ label: w(id), value: w(traits[n]) }))} />
        </div>
      </Pics>
    </Lab>
  );
}
