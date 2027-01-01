/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { PiArrowCounterClockwiseBold, PiDropBold, PiFireBold, PiPlusBold, PiSnowflakeBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import useTool from "../kit/useTool";
import { mixed, pseudo } from "./chem.logic";
import { Beaker, Bench, Graph, line, Pic, Pics, Say, Thermo } from "./chemParts";
import { clamp, flag, oneOf, range, settings, within } from "./science.logic";
import { Facts, Lab, T, useNumber, useRedraw } from "./scienceParts";
import { dissolvedAt, goal, percent, solubility, solutes } from "./solution.logic";

const words = {
  solute: ["Çözünen", "Solute"], salt: ["Sofra Tuzu", "Table Salt"], sugar: ["Şeker", "Sugar"], nitre: ["Potasyum Nitrat", "Potassium Nitrate"], copper: ["Göztaşı (CuSO₄·5H₂O)", "Copper Sulfate (CuSO₄·5H₂O)"],
  add: ["{n} g Ekle", "Add {n} g"], warm: ["Isıt", "Heat"], cool: ["Soğut", "Cool"], pourIn: ["50 mL Su Ekle", "Add 50 mL Water"], stir: ["Karıştır", "Stir"], empty: ["Yeni Çözelti", "New Solution"], temp: ["Sıcaklık (°C)", "Temperature (°C)"], grams: ["Eklenen Madde (g)", "Solid Added (g)"], water: ["Su (mL)", "Water (mL)"],
  working: ["Çözünüyor…", "Dissolving…"], workingText: ["Su tanecikleri katının taneciklerini koparıp aralarına alıyor.", "Water particles pull the particles of the solid apart and surround them."], growing: ["Kristalleniyor…", "Crystallising…"], growingText: ["Soğuyan su bu kadar maddeyi çözünmüş tutamaz; fazlası dibe çöker.", "Cooler water cannot hold so much; the rest settles as crystals."],
  thin: ["Doymamış Çözelti", "Unsaturated Solution"], thinText: ["Bu sıcaklıkta biraz daha madde çözünebilir.", "More of the solid could still dissolve at this temperature."], full: ["Doymuş Çözelti", "Saturated Solution"], fullText: ["Su bu sıcaklıkta daha fazlasını çözemez; eklenen dipte kalır.", "The water can dissolve no more at this temperature; the rest stays at the bottom."], pure: ["Saf Su", "Pure Water"], pureText: ["Madde ekleyin ve çözünmesini izleyin.", "Add some solid and watch it dissolve."],
  dissolved: ["Çözünmüş", "Dissolved"], left: ["Dipte", "At The Bottom"], percent: ["Kütlece %", "Mass %"], solubility: ["Çözünürlük", "Solubility"], per: ["g / 100 g su", "g / 100 g water"], axisT: ["Sıcaklık (°C)", "Temperature (°C)"], unsat: ["Doymamış", "Unsaturated"], sat: ["Doymuş + Katı", "Saturated + Solid"],
  scene: ["Beherde {name} çözeltisi, ısıtıcı ve termometre", "A beaker of {name} solution on a hot plate"], chart: ["Çözünürlük eğrisi", "Solubility curve"],
  note: ["Çözünürlük değerleri 100 g su içindir ve ölçülmüş çizelgelerden alınmıştır; aradakiler hesaplanır. Çözünme süresi kısaltılmıştır: karıştırma ve ısıtma yalnızca çabuklaştırır, karıştırma çözünürlüğü değiştirmez. Hacim artışı yaklaşık çizilir. Göztaşının kristal suyu derişimde çözünenin içinde sayılır. Gazlarda durum terstir: su ısındıkça daha az gaz çözünür. Aşırı doymuş çözeltiler gösterilmez.", "Solubilities are for 100 g of water from measured tables, with values in between worked out. Dissolving is sped up: stirring and heating only make it quicker, and stirring does not change the solubility. The rise in volume is approximate. The crystal water of copper sulfate is counted with the solute. Gases behave the other way round: warm water holds less gas. Supersaturated solutions are not shown."],
};
const MOST = 500;
const fields = settings({ solute: oneOf(...Object.keys(solutes)), temp: range(0, 100), grams: range(0, MOST), water: range(50, 200, 50), stir: flag });
const spoon = { salt: 5, sugar: 50, nitre: 20, copper: 10 };
const settled = (s, now) => ({ ...s, from: dissolvedAt(s, now), since: now });
export const def = {
  id: "solution",
  words,
  initial: () => ({ solute: "nitre", temp: 20, grams: 60, water: 100, stir: true, from: 0, since: serverNow(), put: serverNow() }),
  check: (s) => (fields.check(s) && within(s.from, 0, MOST) && within(s.since, 0, 1e15) && within(s.put, 0, 1e15) ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    const change = (key, to, more) => { const next = fields.put(s, key, to); return next === s ? s : { ...settled(s, now), [key]: next[key], ...more }; };
    switch (action) {
      case "add": return change("grams", s.grams + spoon[s.solute], { put: now });
      case "warm": return change("temp", s.temp + 20);
      case "cool": return change("temp", s.temp - 20);
      case "pourIn": return change("water", s.water + 50);
      case "empty": return { ...s, grams: 0, from: 0, since: now, put: 0, water: 100 };
      case "solute": { const next = fields.put(s, action, value); return next === s ? s : { ...next, grams: { salt: 30, sugar: 250, nitre: 60, copper: 50 }[value], from: 0, since: now, put: now }; }
      case "grams": return change("grams", value, value > s.grams ? { put: now } : null);
      case "temp": case "water": case "stir": return change(action, value);
      default: return s;
    }
  },
  controls: (s, w) => [
    { id: "add", type: "button", label: w("add", { n: spoon[s.solute] }), icon: PiPlusBold, main: true, disabled: s.grams >= MOST }, { id: "warm", type: "button", label: w("warm"), icon: PiFireBold, disabled: s.temp >= 100 }, { id: "cool", type: "button", label: w("cool"), icon: PiSnowflakeBold, disabled: s.temp <= 0 },
    { id: "pourIn", type: "button", label: w("pourIn"), icon: PiDropBold, disabled: s.water >= 200 }, ...fields.controls(s, w, ["stir"]), { id: "empty", type: "button", label: w("empty"), icon: PiArrowCounterClockwiseBold },
    ...fields.controls(s, w, ["solute", "temp", "grams", "water"]),
  ],
};
const looks = { salt: ["#ffffff", "#94a3b8", "#7c8aa0"], sugar: ["#fffdf5", "#c9b98a", "#b08d3c"], nitre: ["#f5f7ff", "#8b97bd", "#6d7cc0"], copper: ["#3b82f6", "#1e40af", "#1d4ed8"] };

export default function Solution() {
  const tool = useTool(def);
  const { state: s, w } = tool;
  const number = useNumber(tool);
  const now = serverNow();
  const t = (now / 1000) % 10000;
  const dissolved = dissolvedAt(s, now);
  const to = goal(s);
  const left = Math.max(0, s.grams - dissolved);
  const moving = Math.abs(dissolved - to) > 0.2;
  useRedraw(true);
  const can = solubility(s.solute, s.temp);
  const { top, step, table } = solutes[s.solute];
  const state = !s.grams ? "pure" : moving ? (dissolved < to ? "working" : "growing") : s.grams > to + 0.05 ? "full" : "thin";
  const [face, edge, dot] = looks[s.solute];
  const full = (dissolved / s.water) * 100; // g in 100 g of water
  const level = 54 + s.water * 0.5 + dissolved * 0.08;
  const [X0, Y0] = [176, 284];
  const surface = Y0 - level;
  const bed = Math.round(Math.min(150, left < 0.3 ? 0 : 6 + (left / top) * 260));
  const falling = (now - s.put) / 1000;
  const swirl = s.stir ? t * 3.2 : t * 0.35;
  const dots = Math.round(clamp((full / top) * 90, dissolved > 0.2 ? 4 : 0, 90));
  return (
    <Lab tool={tool} drag={{ x: { id: "temp", span: 118 }, y: { id: "grams", span: 300 } }} more={["grams", "water", "empty"]} note={w("note")}>
      <Say head={w(state)} tone={state === "thin" ? "good" : undefined}>{w(`${state}Text`)}</Say>
      <Pics>
        <Pic width={390} height={344} label={w("scene", { name: w(s.solute) })}>
          <Bench width={390} height={344} top={304} />
          <rect x="74" y="286" width="204" height="12" rx="5" fill={mixed("#64748b", "#f04a2a", clamp((s.temp - 20) / 80, 0, 1))} /><path d="M66 298H286L296 330H56Z" fill="#334155" /><circle cx="262" cy="314" r="7" fill={s.temp > 20 ? "#f97316" : "#94a3b8"} /><T x="88" y="319" anchor="start" size="s" color="#e2e8f0">{`${number(s.temp, 0)} °C`}</T>
          {s.temp > 55 && [0, 1, 2].map((n) => { const way = (t * 0.3 + n / 3) % 1; return <path key={n} d={`M${150 + n * 28} ${92 - way * 46}q7 -9 0 -18t0 -18`} fill="none" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" opacity={(1 - way) * 0.5 * (s.temp / 100)} />; })}
          <Beaker x={X0} y={Y0} w={176} h={186} level={level} fill={s.solute === "copper" ? mixed("#dff1fb", "#2f86e0", Math.min(1, full / 60)) : s.solute === "sugar" ? mixed("#dff1fb", "#f3e9c6", Math.min(1, full / 420)) : "#d5ecf9"}>
            {Array.from({ length: dots }, (_, n) => { const far = (0.12 + pseudo(n) * 0.82) * 80; const turn = swirl * (0.6 + pseudo(n, 2) * 0.6) + pseudo(n, 3) * 6.28; return <circle key={n} cx={(X0 + Math.cos(turn) * far).toFixed(1)} cy={(surface + 10 + pseudo(n, 4) * (level - 24) + Math.sin(turn) * 5).toFixed(1)} r="3.2" fill={dot} opacity=".62" />; })}
            {Array.from({ length: bed }, (_, n) => { const row = Math.floor(n / 21); return <rect key={n} x={(X0 - 82 + (n % 21) * 7.9 + (pseudo(n) - 0.5) * 4).toFixed(1)} y={(Y0 - 9 - row * 6.2 - pseudo(n, 2) * 3).toFixed(1)} width="7.500" height="7" rx="1.5" fill={face} stroke={edge} strokeWidth="1.1" transform={`rotate(${Math.round(pseudo(n, 3) * 60)} ${X0 - 78 + (n % 21) * 7.9} ${Y0 - 6 - row * 6.2})`} />; })}
            {state === "growing" && Array.from({ length: 24 }, (_, n) => { const way = (t * 0.35 + pseudo(n)) % 1; return <rect key={n} x={X0 - 74 + pseudo(n, 2) * 148} y={surface + 8 + way * (level - 22)} width="5" height="5" rx="1" fill={face} stroke={edge} opacity={way} />; })}
            {s.stir && <><path d={`M${X0 + Math.cos(swirl) * 52} ${Y0 - 16}L${X0 + 42 + Math.cos(swirl) * 18} 40`} stroke="#fff" strokeWidth="8" strokeLinecap="round" opacity=".9" /><path d={`M${X0 + Math.cos(swirl) * 52} ${Y0 - 16}L${X0 + 42 + Math.cos(swirl) * 18} 40`} stroke="#7b93ad" strokeWidth="1.5" strokeLinecap="round" /><ellipse cx={X0} cy={surface} rx={46 + Math.sin(swirl) * 8} ry="6" fill="none" stroke="#fff" strokeWidth="2" opacity=".8" /></>}
          </Beaker>
          {falling < 1.6 && s.grams > 0 && Array.from({ length: 30 }, (_, n) => { const way = falling * 1.5 - pseudo(n) * 1.3; return way > 0 && way < 1 && <rect key={n} x={X0 - 42 + pseudo(n, 2) * 46} y={42 + way * way * (surface - 30)} width="6" height="6" rx="1.3" fill={face} stroke={edge} />; })}
          <Thermo x={334} y={270} h={190} value={s.temp} /><T x="334" y="300" size="s" halo>{`${number(s.temp, 0)} °C`}</T>
          <T x={X0} y="22" size="s" halo>{`${s.water} mL · ${number(s.grams, 0)} g ${w(s.solute).split(" (")[0]}`}</T>
        </Pic>
        <div className="lab-ch-side">
          <Pic width={390} height={250} label={w("chart")}>
            <Graph x={44} y={30} w={330} h={176} x1={100} y1={top} stepX={20} stepY={step} nameX={w("axisT")} nameY={w("per")} number={(value) => number(value)}>
              {(X, Y) => (
                <>
                  <path d={`M${X(0)} ${Y(0)}L${table.map(([a, b]) => `${X(a)} ${Y(b)}`).join("L")}L${X(100)} ${Y(0)}Z`} fill="rgb(var(--brand-100))" opacity=".6" />
                  <polyline points={line(table.map(([a, b]) => [X(a), Y(b)]))} fill="none" stroke="rgb(var(--brand-600))" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
                  <T x={X(97)} y={Y(0) - 10} anchor="end" size="s" soft>{w("unsat")}</T><T x={X(3)} y={Y(top) + 15} anchor="start" size="s" soft>{w("sat")}</T>
                  {s.grams > 0 && <><path d={`M${X(s.temp)} ${Y(Math.min(top, (s.grams / s.water) * 100))}V${Y(Math.min(top, full))}`} stroke="#ea580c" strokeWidth="2.500" strokeDasharray="4 4" /><rect x={X(s.temp) - 6} y={Y(Math.min(top, (s.grams / s.water) * 100)) - 6} width="12" height="12" rx="2.500" fill="#fff" stroke="#ea580c" strokeWidth="3" /></>}
                  <circle cx={X(s.temp)} cy={Y(Math.min(top, full))} r="8" fill="#dc2626" stroke="#fff" strokeWidth="2.500" />
                </>
              )}
            </Graph>
          </Pic>
          <Facts className="lab-ch-four" items={[{ label: w("dissolved"), value: `${number(dissolved)} g`, color: "#dc2626" }, { label: w("left"), value: `${number(left < 0.05 ? 0 : left)} g`, color: "#ea580c" }, { label: w("percent"), value: `${tool.lang === "tr" ? "%" : ""}${number(percent(dissolved, s.water))}${tool.lang === "tr" ? "" : "%"}` }, { label: w("solubility"), value: number(can) }]} />
        </div>
      </Pics>
    </Lab>
  );
}
