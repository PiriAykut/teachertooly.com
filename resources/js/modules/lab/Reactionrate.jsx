/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useReducer, useRef } from "react";
import { PiArrowCounterClockwiseBold, PiTrashBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { stillness, useFrame } from "../kit/ui";
import useTool from "../kit/useTool";
import { mixed } from "./chem.logic";
import { Bench, Bubbles, Flask, Graph, line, Pic, Pics, Say, Thermo } from "./chemParts";
import { GAS, gasAt, LAST, luck, makeAcid, moveAcid, pieces, rateOf, surfaces, VIEW } from "./reactionrate.logic";
import { elapsed, flag, goodClock, oneOf, range, settings, started, stopped, within } from "./science.logic";
import { Facts, Lab, runButton, runWords, T, useNumber, useRedraw } from "./scienceParts";

const words = {
  ...runWords, restart: ["Baştan", "From The Start"], wipe: ["Eski Eğrileri Sil", "Clear Old Curves"], temp: ["Sıcaklık (°C)", "Temperature (°C)"], conc: ["Asit Derişimi (mol/L)", "Acid Concentration (mol/L)"], size: ["Çinko", "Zinc"], lump: ["Tek Parça", "One Lump"], chips: ["Küçük Parçalar", "Small Pieces"], powder: ["Toz", "Powder"], cat: ["Katalizör (Cu²⁺)", "Catalyst (Cu²⁺)"],
  ready: ["Başlatmaya Hazır", "Ready To Start"], readyText: ["Bir etkeni değiştirin, tepkimenin hızlanıp yavaşlayacağını tahmin edin.", "Change one thing and guess whether the reaction gets faster or slower."],
  slowly: ["Yavaş Tepkime", "Slow Reaction"], fairly: ["Orta Hızda", "Medium Speed"], fast: ["Hızlı Tepkime", "Fast Reaction"], goes: ["Parlayan çarpışmalar etkindir: yeterli enerjiyle çarpan tanecikler tepkimeye girer.", "The flashing collisions are effective: particles that hit with enough energy react."],
  over: ["Tepkime Bitti", "The Reaction Is Over"], overText: ["Hız yalnızca süreyi değiştirir; toplam gaz miktarı aynıdır.", "A faster reaction only takes less time; the total amount of gas is the same."],
  time: ["Süre", "Time"], gas: ["Toplanan H₂", "H₂ Collected"], speed: ["Şu Anki Hız", "Rate Now"], axisT: ["Süre (s)", "Time (s)"], axisV: ["H₂ (mL)", "H₂ (mL)"], scene: ["Çinko ve asit dolu erlen, gaz şırıngası", "A flask with zinc and acid joined to a gas syringe"], hits: ["Asit taneciklerinin çinkoya çarpması", "Acid particles hitting zinc"], chart: ["Gaz hacmi ve süre grafiği", "Graph of gas volume against time"], syringe: ["Gaz Şırıngası", "Gas Syringe"],
  hint: ["Bir etkeni değiştirince deney yeniden başlar, önceki eğri karşılaştırmak için kalır.", "Changing something starts the experiment again; the earlier curve stays for comparison."],
  note: ["Zn + 2HCl → ZnCl₂ + H₂. Basitleştirilmiş model: her 10 °C artışta hız iki katına çıkar, derişim ve yüzeyle orantılı artar, katalizör hızı üç katına çıkarır; gerçek oranlar değişebilir. Süre dört kat hızlı akar. Katalizör harcanmaz ve toplam gazı artırmaz. Tanecik resmi ölçekli değildir. Hidrojen yanıcıdır: bu bir benzetimdir, evde denemeyin.", "Zn + 2HCl → ZnCl₂ + H₂. A simple model: the rate doubles for every 10 °C, grows with concentration and surface, and the catalyst makes it three times as fast; real ratios vary. Time runs four times as fast. The catalyst is not used up and gives no extra gas. The particle picture is not to scale. Hydrogen burns: this is a simulation, do not try it at home."],
};
const PACE = 4;
const fields = settings({ temp: range(0, 60, 5), conc: range(0.5, 3, 0.5), size: oneOf(...Object.keys(surfaces)), cat: flag });
const setup = ({ temp, conc, size, cat }) => ({ temp, conc, size, cat });
const same = (a, b) => JSON.stringify(setup(a)) === JSON.stringify(setup(b));
const timeOf = (s, now) => Math.min(LAST, elapsed(s.clock, now, PACE));
export const def = {
  id: "reactionrate",
  words,
  initial: () => ({ temp: 30, conc: 1, size: "chips", cat: false, clock: started(stopped(0), serverNow()), kept: [{ temp: 20, conc: 1, size: "chips", cat: false }] }),
  check: (s) => (fields.check(s) && goodClock(s.clock) && within(s.clock.at, 0, LAST) && Array.isArray(s.kept) && s.kept.length <= 3 && s.kept.every((one) => one && fields.check(one)) ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    const t = timeOf(s, now);
    switch (action) {
      case "start": return { ...s, clock: started(stopped(t >= LAST ? 0 : t), now) };
      case "pause": return s.clock.since === null ? s : { ...s, clock: stopped(t) };
      case "restart": return { ...s, clock: started(stopped(0), now) };
      case "wipe": return s.kept.length ? { ...s, kept: [] } : s;
      default: {
        const next = fields.put(s, action, value);
        if (next === s) return s;
        const kept = t > 8 && !s.kept.some((one) => same(one, s)) ? [...s.kept, setup(s)].slice(-3) : s.kept;
        return { ...next, kept: kept.filter((one) => !same(one, next)), clock: t > 0 ? started(stopped(0), now) : s.clock };
      }
    }
  },
  controls(s, w) {
    const t = timeOf(s, serverNow());
    return [
      runButton(w, s.clock.since !== null && t < LAST), { id: "restart", type: "button", label: w("restart"), icon: PiArrowCounterClockwiseBold, disabled: t === 0 }, ...fields.controls(s, w, ["cat"]), { id: "wipe", type: "button", label: w("wipe"), icon: PiTrashBold, disabled: !s.kept.length },
      ...fields.controls(s, w, ["size", "temp", "conc"]),
    ];
  },
};
const paints = ["#94a3b8", "#0d9488", "#d97706"];

export default function Reactionrate() {
  const tool = useTool(def);
  const { state: s, w } = tool;
  const number = useNumber(tool);
  const [, draw] = useReducer((n) => n + 1, 0);
  const sim = useRef(null);
  sim.current ??= { list: makeAcid(), hits: [], t: 0 };
  const t = timeOf(s, serverNow());
  const gas = gasAt(s, t);
  const done = gas / GAS;
  const running = s.clock.since !== null && t < LAST;
  const live = running && done < 0.985;
  const count = Math.max(2, Math.round(s.conc * 24 * (1 - done * 0.9)));
  useFrame(!stillness(), (seconds) => {
    const world = sim.current;
    const dt = Math.min(0.033, seconds);
    world.t += dt;
    world.hits = world.hits.filter((hit) => world.t - hit.at < (hit.good ? 0.9 : 0.25));
    moveAcid(world.list, { count, speed: 120 * (1 + (s.temp - 20) / 55), blocks: pieces[s.size] }, dt, (p) => { if (live && world.hits.length < 40) world.hits.push({ x: p.x, y: p.y, at: world.t, good: Math.random() < luck(s) }); });
    draw();
  });
  useRedraw(running);
  const clock = sim.current.t;
  const speed = rateOf(s) * (GAS - gas);
  const k = rateOf(s);
  const head = t === 0 ? "ready" : done > 0.985 ? "over" : k < 0.03 ? "slowly" : k < 0.12 ? "fairly" : "fast";
  const curve = (one, to) => Array.from({ length: 81 }, (_, n) => (n / 80) * to).map((x) => [x, gasAt(one, x)]);
  const nameOf = (one) => `${one.temp} °C · ${number(one.conc)} M · ${w(one.size)}${one.cat ? " · Cu²⁺" : ""}`;
  const push = done * 112;
  return (
    <Lab tool={tool} drag={{ x: "temp", y: "conc" }} more={["wipe"]} hint={w("hint")} note={w("note")}>
      <Say head={w(head)} tone={head === "over" ? "good" : undefined}>{w(head === "ready" ? "readyText" : head === "over" ? "overText" : "goes")}</Say>
      <Pics>
        <div className="lab-ch-side">
          <Pic width={390} height={300} label={w("scene")}>
            <Bench width={390} height={300} top={256} />
            <path d="M126 92V58Q126 42 142 42H196" fill="none" stroke="#7b93ad" strokeWidth="11" /><path d="M126 92V58Q126 42 142 42H196" fill="none" stroke="#eef6fb" strokeWidth="6" />
            <rect x={196 + push} y="38" width={170 - push} height="8" rx="3" fill="#94a3b8" /><rect x="196" y="20" width="136" height="44" rx="6" fill="#fff" fillOpacity=".75" stroke="#7b93ad" strokeWidth="3" /><rect x="199" y="23" width={push + 6} height="38" rx="3" fill="#dbeafe" /><rect x={204 + push} y="22" width="11" height="40" rx="3" fill="#475569" /><rect x={360 + Math.max(0, push - 14) * 0.08} y="28" width="9" height="28" rx="3" fill="#64748b" />
            {[0, 25, 50, 75, 100].map((v) => <path key={v} d={`M${204 + v * 1.12} 64v-9`} stroke="#475569" strokeWidth="1.8" />)}{[0, 50, 100].map((v) => <T key={v} x={204 + v * 1.12} y="80" size="s" soft>{v}</T>)}
            <T x="262" y="98" size="s">{w("syringe")}</T>
            <Flask x={126} y={276} w={168} h={176} neck={44} level={88} fill={mixed("#dceffb", s.cat ? "#7cc4ee" : "#dceffb", 0.6)}>
              {{ lump: [[0, 1]], chips: [[-46, 0.62], [-16, 0.66], [15, 0.6], [44, 0.62]], powder: Array.from({ length: 26 }, (_, n) => [-62 + (n % 13) * 10.2 + (n > 12 ? 4 : 0), 0.2]) }[s.size].map(([x, size], n) => { const r = 25 * size * (1 - done * 0.42); return <path key={n} d={`M${-r} ${r * 0.1}L${-r * 0.5} ${-r * 0.8}L${r * 0.5} ${-r * 0.7}L${r} 0L${r * 0.6} ${r * 0.7}H${-r * 0.6}Z`} transform={`translate(${126 + x} ${271 - r * 0.7 - (s.size === "powder" && n > 12 ? 6 : 0)})`} fill="#94a3b8" stroke="#475569" strokeWidth={s.size === "powder" ? 1 : 2} strokeLinejoin="round" />; })}
              {live && <Bubbles x={126} half={{ lump: 24, chips: 54, powder: 64 }[s.size]} low={258} high={192} count={Math.min(70, 3 + speed * 9)} t={clock} r={5} speed={0.7} color="#8fb4d1" />}
            </Flask>
            <rect x="100" y="92" width="52" height="16" rx="5" fill="#c08552" stroke="#8a5a2b" strokeWidth="2" />
            <Thermo x={244} y={262} h={130} value={s.temp} low={-5} high={70} /><T x="244" y="290" size="s" halo>{`${s.temp} °C`}</T>
            <rect x="282" y="196" width="94" height="68" rx="14" fill="#334155" /><rect x="316" y="186" width="26" height="12" rx="4" fill="#64748b" /><rect x="291" y="206" width="76" height="40" rx="7" fill="#d9f2dc" /><T x="329" y="234" size="l" color="#14532d">{`${number(t, 0)} s`}</T>
          </Pic>
          <Facts items={[{ label: w("gas"), value: `${number(gas)} mL`, color: "rgb(var(--brand-600))" }, { label: w("speed"), value: `${number(live ? speed : 0, 2)} mL/s` }]} />
        </div>
        <div className="lab-ch-side">
          <Pic width={VIEW.w} height={VIEW.h} label={w("hits")}>
            <rect width={VIEW.w} height={VIEW.h} rx="14" fill={mixed("#e6f4fe", "#fff0e6", s.temp / 60)} />
            {pieces[s.size].map(([x, y, a, b], n) => <rect key={n} x={x} y={y} width={a} height={b} rx={Math.min(6, a / 4)} fill={s.cat ? "#b0826a" : "#94a3b8"} stroke="#475569" strokeWidth="2" />)}
            {sim.current.list.slice(0, count).map((p, n) => <g key={n} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}><circle r="6.500" fill="#f87171" stroke="#b91c1c" strokeWidth="1" /><path d="M-3 0h6M0 -3v6" stroke="#fff" strokeWidth="1.6" /></g>)}
            {sim.current.hits.map((hit, n) => { const age = clock - hit.at; return hit.good ? <g key={n}>{age < 0.35 && <path d="M0 -17L4 -5L16 -7L7 2L14 13L2 8L-8 17L-7 4L-18 -2L-6 -5Z" transform={`translate(${hit.x} ${hit.y}) scale(${0.5 + age * 2.4})`} fill="#facc15" stroke="#f59e0b" opacity={1 - age / 0.35} />}<g transform={`translate(${hit.x} ${hit.y - age * 90})`} opacity={1 - age / 0.9}><circle cx="-4" r="5.500" fill="#fff" stroke="#64748b" /><circle cx="4" r="5.500" fill="#fff" stroke="#64748b" /></g></g> : <circle key={n} cx={hit.x} cy={hit.y} r={7 + age * 22} fill="none" stroke="#64748b" strokeWidth="1.5" opacity={0.6 - age * 2.4} />; })}
          </Pic>
          <Pic width={390} height={222} label={w("chart")}>
            <Graph x={42} y={30} w={332} h={146} x1={LAST} y1={GAS} stepX={20} stepY={25} nameX={w("axisT")} nameY={w("axisV")} number={(value) => number(value)}>
              {(X, Y) => (
                <>
                  {s.kept.map((one, n) => <polyline key={n} points={line(curve(one, LAST).map(([a, b]) => [X(a), Y(b)]))} fill="none" stroke={paints[n]} strokeWidth="2.500" strokeDasharray={["7 5", "3 4", "10 4"][n]} />)}
                  <polyline points={line(curve(s, t).map(([a, b]) => [X(a), Y(b)]))} fill="none" stroke="rgb(var(--brand-600))" strokeWidth="4.500" strokeLinecap="round" /><circle cx={X(t)} cy={Y(gas)} r="7.500" fill="#dc2626" stroke="#fff" strokeWidth="2.500" />
                  {[...s.kept.map((one, n) => [one, paints[n]]), [s, "rgb(var(--brand-600))"]].map(([one, color], n, all) => <g key={n}><path d={`M${X(LAST) - 222} ${Y(6) - (all.length - 1 - n) * 17 - 4}h20`} stroke={color} strokeWidth="4" /><T x={X(LAST) - 196} y={Y(6) - (all.length - 1 - n) * 17} anchor="start" size="s" halo style={{ fontSize: 12.5 }}>{nameOf(one)}</T></g>)}
                </>
              )}
            </Graph>
          </Pic>
        </div>
      </Pics>
    </Lab>
  );
}
