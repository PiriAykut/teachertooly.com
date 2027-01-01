/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useEffect, useMemo, useReducer, useRef } from "react";
import { PiArrowLineDownBold, PiArrowLineUpBold, PiFireBold, PiPauseBold, PiPencilSimpleLineBold, PiSnowflakeBold, PiTrashBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import Scene from "../kit/Scene";
import { useFrame } from "../kit/ui";
import useTool from "../kit/useTool";
import { Graph, line, Pic, Pics, Say } from "./chemParts";
import { constantOf, gases, goodMark, limits, LITRE, live, pressure, settled, SPAN, speedOf, spread, volume } from "./gaslaw.logic";
import { clamp, flag, goodClock, oneOf, range, settings, started, stopped, within } from "./science.logic";
import { Facts, Lab, T, useNumber } from "./scienceParts";

const words = {
  hold: ["Sabit Tutulan", "Held Constant"], byT: ["Sıcaklık", "Temperature"], byV: ["Hacim", "Volume"], byP: ["Basınç", "Pressure"],
  squeeze: ["Sıkıştır", "Squeeze"], expand: ["Genişlet", "Expand"], heatUp: ["Isıt", "Heat"], coolDown: ["Soğut", "Cool"], stop: ["Durdur", "Stop"],
  V: ["Hacim (L)", "Volume (L)"], T: ["Sıcaklık (K)", "Temperature (K)"], n: ["Gaz Miktarı (mol)", "Amount Of Gas (mol)"], gas: ["Gaz", "Gas"], he: ["Helyum", "Helium"], n2: ["Azot", "Nitrogen"], o2: ["Oksijen", "Oxygen"], ar: ["Argon", "Argon"], co2: ["Karbondioksit", "Carbon Dioxide"],
  chartKind: ["Grafik", "Graph"], law: ["Gaz Yasası", "Gas Law"], speeds: ["Hız Dağılımı", "Speeds"], speedAxis: ["Hız (m/s)", "Speed (m/s)"], shareAxis: ["Tanecik Oranı (‰)", "Share Of Particles (‰)"],
  tint: ["Hıza Göre Renklendir", "Colour By Speed"], track: ["Bir Taneciği İzle", "Follow One Particle"], hits: ["Çarpmaları Göster", "Show Hits"], cool300: ["300 K", "300 K"],
  celsius: ["Sıcaklık (°C)", "Temperature (°C)"],
  mark: ["Kaydet", "Record"], wipe: ["Kayıtları Sil", "Clear Records"],
  lawT: ["Boyle Yasası", "Boyle's Law"], lawV: ["Gay-Lussac Yasası", "Gay-Lussac's Law"], lawP: ["Charles Yasası", "Charles's Law"],
  textT: ["Sıcaklık sabitken hacim azalırsa tanecikler çeperlere daha sık çarpar, basınç artar.", "At a constant temperature, a smaller volume means more hits on the walls and a higher pressure."],
  textV: ["Hacim sabitken gaz ısınırsa tanecikler hızlanır, çeperlere daha sık ve sert çarpar.", "In a constant volume, a warmer gas moves faster and hits the walls harder and more often."],
  textP: ["Piston serbest: ısınan gaz genleşir, basınç aynı kalır.", "The piston is free: a warmer gas expands and its pressure stays the same."],
  piston: ["Piston: yukarı ve aşağı sürükleyin", "Piston: drag it up and down"], scene: ["Pistonlu kapta hareket eden gaz tanecikleri ve basınçölçer", "Gas particles moving in a cylinder with a piston and a pressure gauge"], chart: ["Ölçümlerin grafiği", "Graph of the measurements"],
  P: ["Basınç", "Pressure"], volumeAxis: ["Hacim (L)", "Volume (L)"], tempAxis: ["Sıcaklık (K)", "Temperature (K)"], pressAxis: ["Basınç (atm)", "Pressure (atm)"], now: ["Şimdi", "Now"], speed: ["Ortalama Hız", "Average Speed"],
  hint: ["Pistonu sürükleyin ya da düğmeleri kullanın. Çeperlerdeki parlamalar çarpmalardır; basıncı onlar oluşturur.", "Drag the piston or use the buttons. The flashes on the walls are hits; they make the pressure."],
  note: ["İdeal gaz denklemi: P·V = n·R·T, R = 0,082 L·atm/(mol·K). Sıcaklık hep kelvin ile alınır: K = °C + 273. İdeal gazda taneciklerin hacmi ve aralarındaki çekim yok sayılır; yüksek basınçta ve düşük sıcaklıkta gerçek gazlar bundan sapar. Çizilen tanecik sayısı, büyüklük ve hız ölçekli değildir; yazılan hız karekök ortalama hızdır.", "Ideal gas equation: P·V = n·R·T with R = 0.082 L·atm/(mol·K). Temperature is always in kelvin: K = °C + 273. An ideal gas ignores the size of the particles and the pull between them; real gases differ at high pressure and low temperature. The number, size and speed of the particles drawn are not to scale; the speed given is the root mean square speed."],
};
const fields = settings({ hold: oneOf("T", "V", "P"), gas: oneOf(...Object.keys(gases)), chartKind: oneOf("law", "speeds"), tint: flag, track: flag, hits: flag, V: range(...SPAN.V, 0.1), T: range(...SPAN.T), n: range(...SPAN.n, 0.05) });
const extras = { chartKind: "law", tint: true, track: false, hits: true };
const START = { ...extras, hold: "T", gas: "n2", V: 24.6, T: 300, n: 1, press: 1, way: 0, clock: stopped(0) };
const round = (value, step) => Math.round(value / step) * step;
export const def = {
  id: "gaslaw",
  words,
  initial: () => ({ ...START, marks: [{ V: 36, T: 300, n: 1 }, { V: 21, T: 300, n: 1 }, { V: 15, T: 300, n: 1 }] }),
  check(saved) {
    const s = { ...extras, ...saved };
    return fields.check(s) && within(s.press, 0.1, 10) && [-1, 0, 1].includes(s.way) && goodClock(s.clock) && (s.way !== 0) === (s.clock.since !== null) && Array.isArray(s.marks) && s.marks.length <= 8 && s.marks.every(goodMark)
    && (s.hold !== "P" || within(volume({ ...s, P: s.press }), 9.9, 40.1) || s.way !== 0) ? s : null;
  },
  reduce(s, action, value) {
    const time = serverNow();
    const go = (way) => { const at = settled(s, time); return { ...at, way, clock: started(stopped(s.hold === "T" ? at.V : at.T), time) }; };
    switch (action) {
      case "squeeze": case "expand": return s.hold === "T" ? go(action === "expand" ? 1 : -1) : s;
      case "heatUp": case "coolDown": return s.hold !== "T" ? go(action === "heatUp" ? 1 : -1) : s;
      case "stop": return s.way ? settled(s, time) : s;
      case "hold": {
        if (!["T", "V", "P"].includes(value) || value === s.hold) return s;
        const at = settled(s, time);
        return { ...at, hold: value, press: pressure(at), marks: [] };
      }
      case "gas": case "chartKind": case "tint": case "track": case "hits": return fields.put(s, action, value);
      case "V": case "T": case "n": {
        if (!Number.isFinite(value) || (action === "V" && s.hold !== "T")) return s;
        const at = settled(s, time);
        const fits = clamp(value, ...limits(at)[action]);
        // At a constant temperature a change of it starts another curve.
        const next = { ...at, [action]: fits, marks: s.hold === "T" && action === "T" ? [] : s.marks };
        if (s.hold === "P") next.V = clamp(volume({ ...next, P: s.press }), ...SPAN.V);
        return next;
      }
      case "mark": { const { V, T: temp, n } = live(s, time); return { ...s, marks: [...s.marks, { V, T: temp, n }].slice(-8) }; }
      case "wipe": return s.marks.length ? { ...s, marks: [] } : s;
      default: return s;
    }
  },
  controls(s, w) {
    const at = live(s, serverNow());
    const room = limits(s);
    const moving = s.way && !at.end;
    const names = s.hold === "T" ? [["squeeze", PiArrowLineDownBold], ["expand", PiArrowLineUpBold]] : [["heatUp", PiFireBold], ["coolDown", PiSnowflakeBold]];
    const amount = (id, step) => ({ id, type: "step", label: w(id), value: clamp(Number(round(at[id], step).toFixed(2)), ...room[id]), min: room[id][0], max: room[id][1], step });
    return [
      { id: "hold", type: "choice", label: w("hold"), value: s.hold, options: ["T", "V", "P"].map((id) => ({ id, label: w(`by${id}`) })) },
      ...names.map(([id, icon], n) => ({ id, type: "button", label: w(id), icon, main: n === 0 })),
      { id: "stop", type: "button", label: w("stop"), icon: PiPauseBold, disabled: !moving },
      { id: "mark", type: "button", label: w("mark"), icon: PiPencilSimpleLineBold },
      { id: "wipe", type: "button", label: w("wipe"), icon: PiTrashBold, disabled: !s.marks.length },
      s.hold === "T" && amount("V", 0.1), amount("T", 1), amount("n", 0.05),
      ...fields.controls(s, w, ["gas", "chartKind", "tint", "track", "hits"]),
    ].filter(Boolean);
  },
};

function Gauge({ x, y, r, value, top, text, name }) {
  const turn = (v) => ((v / top) * 270 - 225) * (Math.PI / 180);
  const at = (v, far) => `${(x + Math.cos(turn(v)) * far).toFixed(1)} ${(y + Math.sin(turn(v)) * far).toFixed(1)}`;
  return (
    <g>
      <circle cx={x} cy={y} r={r + 5} fill="#475569" /><circle cx={x} cy={y} r={r} fill="#fff" />
      <path d={`M${at(0, r - 7)}A${r - 7} ${r - 7} 0 1 1 ${at(top * 0.7, r - 7)}`} fill="none" stroke="#86efac" strokeWidth="6" /><path d={`M${at(top * 0.7, r - 7)}A${r - 7} ${r - 7} 0 0 1 ${at(top, r - 7)}`} fill="none" stroke="#fca5a5" strokeWidth="6" />
      {Array.from({ length: 11 }, (_, n) => <path key={n} d={`M${at((n * top) / 10, r - 3)}L${at((n * top) / 10, r - (n % 5 ? 10 : 14))}`} stroke="#334155" strokeWidth={n % 5 ? 1.4 : 2.4} />)}
      <path d={`M${x} ${y}L${at(Math.min(value, top), r - 11)}`} stroke="#dc2626" strokeWidth="3.6" strokeLinecap="round" /><circle cx={x} cy={y} r="5" fill="#334155" />
      <T x={x} y={y + r + 27} size="l">{text}</T><T x={x} y={y + r + 45} size="s" soft>{name}</T>
    </g>
  );
}

const make = async (stage, THREE) => (await import("./gaslaw3d")).default(stage, THREE);
make.warm = () => import("./gaslaw3d");
const home = { at: [0, 1.32, 0], far: 8.6, turn: 0.35, tilt: 0.16, wide: 0.72 };

export default function Gaslaw() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const [, draw] = useReducer((n) => n + 1, 0);
  const at = live(s, serverNow());
  useFrame(s.way !== 0, draw);
  const data = useMemo(() => ({ read: () => live(s, serverNow()), gas: s.gas, hold: s.hold, press: s.press, way: s.way, tint: s.tint, track: s.track, hits: s.hits, free: s.hold === "T" && !tool.watching }), [s, tool.watching]);
  const over = s.way !== 0 && at.end && !tool.watching;
  useEffect(() => { if (over) act("stop"); }, [over, act]);
  const grip = useRef(0);
  const drag = (name, point, kind) => {
    if (kind === "down") { grip.current = point.y - at.V * LITRE; return; }
    act("V", round(clamp((point.y - grip.current) / LITRE, ...SPAN.V), 0.1));
  };
  // The line all states lie on while what is held stays as it is.
  const graph = {
    T: { x1: 40, stepX: 10, y1: s.n * s.T > 620 ? 10 : s.n * s.T > 360 ? 6 : 3, stepY: s.n * s.T > 620 ? 2 : 1, nameX: "volumeAxis", nameY: "pressAxis", point: (m) => [m.V, pressure(m)], curve: Array.from({ length: 61 }, (_, n) => 10 + n / 2).map((V) => [V, pressure({ n: at.n, T: at.T, V })]) },
    V: { x1: 600, stepX: 150, y1: (at.n * 600) / at.V > 72 ? 10 : (at.n * 600) / at.V > 36 ? 6 : 3, stepY: (at.n * 600) / at.V > 72 ? 2 : 1, nameX: "tempAxis", nameY: "pressAxis", point: (m) => [m.T, pressure(m)], curve: [0, 150, 600].map((temp) => [temp, pressure({ n: at.n, T: temp, V: at.V })]) },
    P: { x1: 600, stepX: 150, y1: 40, stepY: 10, nameX: "tempAxis", nameY: "volumeAxis", point: (m) => [m.T, m.V], curve: [0, 150, 600].map((temp) => [temp, volume({ n: at.n, T: temp, P: s.press })]) },
  }[s.hold];
  const inside = graph.curve.filter(([, y]) => y <= graph.y1 * 1.0001);
  const head = { T: "P × V", V: "P ÷ T", P: "V ÷ T" }[s.hold];
  const digits = { T: 1, V: 4, P: 3 }[s.hold];
  const fast = { he: 4000, n2: 1600, o2: 1600, ar: 1600, co2: 1600 }[s.gas];
  const steps = Array.from({ length: 81 }, (_, n) => n * fast / 80);
  const tall = Math.max(...steps.map((v) => spread(s.gas, 300, v)), ...steps.map((v) => spread(s.gas, at.T, v))) * 1000;
  const grid = [0.1, 0.2, 0.5, 1, 2].find((step) => tall / step <= 5) ?? 5;
  return (
    <Lab tool={tool} drag={{ x: "T" }} more={["wipe", "track", "hits"]} hint={w("hint")} note={w("note")}>
      <Say head={w(`law${s.hold}`)}>{w(`text${s.hold}`)}</Say>
      <Pics>
        <div className="lab-gas">
          <Scene make={make} data={data} home={home} onDrag={tool.watching ? undefined : drag} tall={1} label={w("scene")} />
          <svg className="lab-gas-gauge" viewBox="0 0 110 156" aria-hidden="true"><Gauge x={55} y={52} r={42} value={at.P} top={10} text={`${number(at.P, 2)} atm`} name={`${number(at.P * 101.325, 0)} kPa`} /></svg>
        </div>
        <div className="lab-ch-side">
          <Facts items={[{ label: w("V"), value: number(at.V) }, { label: w("celsius"), value: number(at.T - 273.15, 0) }, { label: w("speed"), value: `${number(speedOf(s.gas, at.T), 0)} m/s` }]} />
          {s.chartKind === "speeds" && (
            <Pic width={380} height={212} label={w("speeds")}>
              <Graph x={46} y={30} w={312} h={136} x1={fast} y1={Math.ceil(tall / grid) * grid} stepX={fast / 4} stepY={grid} nameX={w("speedAxis")} nameY={w("shareAxis")} number={(value) => number(value)}>
                {(X, Y) => (
                  <>
                    <polyline points={line(steps.map((v) => [X(v), Y(spread(s.gas, 300, v) * 1000)]))} fill="none" stroke="#94a3b8" strokeWidth="2.5" strokeDasharray="5 5" />
                    <path d={`M${X(0)} ${Y(0)}L${line(steps.map((v) => [X(v), Y(spread(s.gas, at.T, v) * 1000)]))}L${X(fast)} ${Y(0)}Z`} fill="rgb(var(--brand-400))" opacity=".22" />
                    <polyline points={line(steps.map((v) => [X(v), Y(spread(s.gas, at.T, v) * 1000)]))} fill="none" stroke="rgb(var(--brand-600))" strokeWidth="3" />
                    <path d={`M${X(Math.min(fast, speedOf(s.gas, at.T)))} ${Y(0)}V34`} stroke="#dc2626" strokeWidth="2" />
                    <T x={350} y={44} anchor="end" size="s" color="rgb(var(--brand-700))">{`${number(at.T, 0)} K`}</T><T x={350} y={62} anchor="end" size="s" soft>{`- - 300 K`}</T>
                  </>
                )}
              </Graph>
            </Pic>
          )}
          {s.chartKind === "law" && <Pic width={380} height={212} label={w("chart")}>
            <Graph x={46} y={30} w={312} h={136} x1={graph.x1} y1={graph.y1} stepX={graph.stepX} stepY={graph.stepY} nameX={w(graph.nameX)} nameY={w(graph.nameY)} number={(value) => number(value)}>
              {(X, Y) => (
                <>
                  {s.hold !== "T" && <polyline points={line(inside.slice(0, 2).map(([a, b]) => [X(a), Y(b)]))} fill="none" stroke="rgb(var(--brand-400))" strokeWidth="2.5" strokeDasharray="5 6" />}
                  <polyline points={line((s.hold === "T" ? inside : graph.curve.slice(1).map(([a, b]) => (b > graph.y1 ? [(a * graph.y1) / b, graph.y1] : [a, b]))).map(([a, b]) => [X(a), Y(b)]))} fill="none" stroke="rgb(var(--brand-600))" strokeWidth="4" strokeLinecap="round" />
                  {s.marks.map((m, n) => { const [a, b] = graph.point(m); return b <= graph.y1 && <circle key={n} cx={X(a)} cy={Y(b)} r="5" fill="#fff" stroke="#0f766e" strokeWidth="3" />; })}
                  <circle cx={X(graph.point(at)[0])} cy={Y(Math.min(graph.y1, graph.point(at)[1]))} r="8" fill="#dc2626" stroke="#fff" strokeWidth="2.5" />
                </>
              )}
            </Graph>
          </Pic>}
          <table className="lab-ch-table">
            <thead><tr><th>P (atm)</th><th>V (L)</th><th>T (K)</th><th>n (mol)</th><th>{head}</th></tr></thead>
            <tbody>
              {s.marks.slice(-3).map((m, n) => <tr key={n}><td>{number(pressure(m), 2)}</td><td>{number(m.V)}</td><td>{number(m.T, 0)}</td><td>{number(m.n, 2)}</td><td>{number(constantOf(s.hold, { ...m, P: pressure(m) }), digits)}</td></tr>)}
              <tr data-live><td>{number(at.P, 2)}</td><td>{number(at.V)}</td><td>{number(at.T, 0)}</td><td>{number(at.n, 2)}</td><td>{number(constantOf(s.hold, at), digits)}</td></tr>
            </tbody>
          </table>
        </div>
      </Pics>
    </Lab>
  );
}
