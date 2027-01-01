/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useEffect } from "react";
import { PiArrowCounterClockwiseBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas, Handle } from "../kit/ui";
import useTool from "../kit/useTool";
import { places, rideOf, TRACK, tracks } from "./mechanics.logic";
import { amber, blue, Fade, green, placeWords, red, useName } from "./mechanicsParts";
import { clamp, elapsed, flag, goodClock, oneOf, paused, range, settings, started, stopped } from "./science.logic";
import { Arrow, Facts, Lab, runButton, runWords, T, useNumber, useRedraw } from "./scienceParts";

const words = {
  ...placeWords, ...runWords, start: ["Kaydır", "Ride"], rewind: ["Başa Al", "Back To Start"],
  shape: ["Rampa", "Track"], bowl: ["Çukur", "Bowl"], hills: ["Ortası Tepeli", "With A Hill"], uneven: ["Dik Ve Yatık", "Steep And Gentle"], from: ["Başlama Yeri (m)", "Starting Point (m)"], mass: ["Kütle (kg)", "Mass (kg)"], mu: ["Sürtünme Katsayısı", "Friction Coefficient"], slow: ["Ağır Çekim", "Slow Motion"],
  potential: ["Potansiyel Enerji", "Potential Energy"], kinetic: ["Kinetik Enerji", "Kinetic Energy"], heat: ["Isı", "Heat"], total: ["Toplam Enerji", "Total Energy"], height: ["Yükseklik", "Height"], speed: ["Sürat", "Speed"], shortP: ["Potansiyel", "Potential"], shortK: ["Kinetik", "Kinetic"],
  down: ["Potansiyel Enerji Kinetik Enerjiye Dönüşüyor", "Potential Energy Turns Into Kinetic Energy"], up: ["Kinetik Enerji Potansiyel Enerjiye Dönüşüyor", "Kinetic Energy Turns Into Potential Energy"], ready: ["Kaykaycı Hazır", "The Skater Is Ready"], readyText: ["En yüksek noktada enerjinin tamamı potansiyeldir.", "At the highest point all the energy is potential."], over: ["Kaykaycı Durdu", "The Skater Has Stopped"], overText: ["Sürtünme, hareket enerjisini ısıya dönüştürdü; toplam enerji değişmedi.", "Friction turned the energy of motion into heat; the total did not change."],
  skater: ["Kaykaycı: başlama yerine sürükleyin", "The skater: drag to a starting point"], scene: ["Rampada kayan kaykaycı ve enerji çubukları", "A skater on a track with energy bars"], hint: ["Kaykaycıyı rampada istediğiniz yere sürükleyin.", "Drag the skater to any point of the track."],
  note: ["Kaykaycı tek bir noktaymış gibi hesaplanır; tekerleklerin dönme enerjisi ve hava direnci katılmaz, kaykaycı rampadan ayrılmaz. Sürtünmede rampanın kıvrımından gelen ek basma kuvveti hesaba katılmaz. Potansiyel enerji yerden (0 m) ölçülür. Çizimde kaykaycı rampaya göre daha büyüktür. Jüpiter’in katı yüzeyi yoktur; değeri yalnızca karşılaştırma içindir.", "The skater is treated as a single point; the spin of the wheels and air drag are left out, and the skater never leaves the track. For friction the extra pressing force in the curves is left out. Potential energy is measured from the ground (0 m). The skater is drawn larger than the track. Jupiter has no solid surface; its value is only for comparison."],
};
const fields = settings({ shape: oneOf(...Object.keys(tracks)), from: range(TRACK.from, TRACK.to, 0.1), mass: range(20, 100, 5), mu: range(0, 0.3, 0.02), place: oneOf(...Object.keys(places)), slow: flag });
const rateOf = (s) => (s.slow ? 0.35 : 1);
const ride = (s) => rideOf({ shape: s.shape, start: s.from, mu: s.mu, g: places[s.place].g });

export const def = {
  id: "energyramp",
  words,
  initial: () => ({ shape: "bowl", from: 1.2, mass: 50, mu: 0, place: "earth", slow: false, clock: started(stopped(), serverNow()) }),
  check: (s) => (fields.check(s) && goodClock(s.clock) && s.clock.at >= 0 ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    const running = s.clock.since !== null;
    switch (action) {
      case "start": { if (running) return s; const { loops, time } = ride(s); return { ...s, clock: started(!loops && s.clock.at >= time - 0.02 ? stopped() : s.clock, now) }; }
      case "pause": return running ? { ...s, clock: paused(s.clock, now, rateOf(s)) } : s;
      case "rewind": return { ...s, clock: stopped() };
      case "hold": { const next = fields.put(s, "from", value); return { ...next, clock: stopped() }; }
      default: {
        const next = fields.put(s, action, value);
        if (next === s || action === "mass") return next;
        if (action === "slow") return { ...next, clock: running ? started(paused(s.clock, now, rateOf(s)), now) : s.clock };
        return { ...next, clock: running ? started(stopped(), now) : stopped() };
      }
    }
  },
  controls: (s, w) => {
    const { loops, time } = ride(s);
    return [
      runButton(w, s.clock.since !== null && (loops || elapsed(s.clock, serverNow(), rateOf(s)) < time)),
      { id: "rewind", type: "button", label: w("rewind"), icon: PiArrowCounterClockwiseBold },
      ...fields.controls(s, w, ["slow", "shape", "place", "mu", "mass", "from"]),
    ];
  },
};

const [SX, GROUND, M] = [12, 300, 38];
const put = (x, shape) => [SX + x * M, GROUND - tracks[shape](x)[0] * M];
function Skater({ flip, lean }) {
  const limb = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" };
  return (
    <g transform={`scale(${flip ? -1 : 1} 1)`}>
      <circle cx="-13" cy="-5" r="5" fill="#f8fafc" stroke="#334155" strokeWidth="2.5" /><circle cx="13" cy="-5" r="5" fill="#f8fafc" stroke="#334155" strokeWidth="2.5" />
      <path d="M-27 -17Q-22 -11 -16 -11H16Q22 -11 27 -17" {...limb} stroke="#7c3aed" strokeWidth="5" />
      <path d={`M-10 -13L-13 -27L${-2 - lean} -38L9 -27L11 -13`} {...limb} stroke="#1e3a8a" strokeWidth="7" /><path d={`M${-2 - lean} -39L${3 + lean} -60`} {...limb} stroke="#f97316" strokeWidth="12" />
      <path d={`M${3 + lean} -60L20 -50L30 -58M${2 + lean} -60L-14 -52L-24 -60`} {...limb} stroke="#ea580c" strokeWidth="5" /><circle cx={6 + lean} cy="-76" r="10" fill="#f5c9a3" stroke="#b98355" strokeWidth="1.5" /><path d={`M${-5 + lean} -77a11 11 0 0 1 22 0z`} fill="#16a34a" />
    </g>
  );
}

export default function Energyramp() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const id = useName();
  const run = ride(s);
  const t = elapsed(s.clock, serverNow(), rateOf(s));
  const over = !run.loops && t >= run.time;
  const going = s.clock.since !== null && !over;
  useRedraw(going);
  const end = over && s.clock.since !== null && !tool.watching;
  useEffect(() => { if (end) act("pause"); }, [end, act]);
  const at = run.at(t);
  const { g } = places[s.place];
  const [top] = tracks[s.shape](s.from);
  const e = { potential: s.mass * g * at.y, kinetic: (s.mass * at.v * at.v) / 2, heat: s.mass * at.heat };
  const total = s.mass * g * top;
  const [, slope] = tracks[s.shape](at.x);
  const [x, y] = put(at.x, s.shape);
  const tilt = (-Math.atan(slope) * 180) / Math.PI;
  const line = Array.from({ length: 135 }, (_, n) => put((n + 3) / 10, s.shape).map((value) => Math.max(6, value).toFixed(1)).join(" ")).join("L");
  const say = t === 0 ? "ready" : over ? "over" : at.v * slope > 0 ? "up" : "down";
  const hold = (kind, p) => {
    if (kind === "down" && Math.hypot(p.x - x, p.y - y + 30) > 62) return false;
    if (kind === "up") act("start"); else act("hold", clamp((p.x - SX) / M, TRACK.from, TRACK.to));
    return undefined;
  };
  const high = (value) => (total > 0 ? (value / total) * 200 : 0);
  const kJ = (value) => `${number(value / 1000, 2)} kJ`;
  const bars = [["shortP", e.potential, blue], ["shortK", e.kinetic, green], ["heat", e.heat, red]];
  return (
    <Lab tool={tool} drag={{ x: "from", y: "mass" }} more={["place", "mass", "from"]} hint={w("hint")} note={w("note")}>
      <p className="lab-sc-say" role="status"><b>{w(say)}</b>{(say === "ready" || say === "over") && <span>{w(`${say}Text`)}</span>}</p>
      <Canvas className="lab-me-main lab-me-wide" width={780} height={330} label={w("scene")} onPoint={tool.watching ? undefined : hold}>
        <defs><Fade id={`${id}s`} colors={["#dbeafe", "#f8fafc"]} down /><Fade id={`${id}g`} colors={["#c7b299", "#8f7556"]} down /></defs>
        <rect width="560" height="330" fill={`url(#${id}s)`} />
        {[1, 2, 3, 4, 5].map((metre) => <g key={metre}><line x1="0" x2="560" y1={GROUND - metre * M} y2={GROUND - metre * M} stroke="#fff" strokeWidth="2" /><T x="280" y={GROUND - metre * M - 4} size="s" soft halo className="lab-sc-wide">{`${metre} m`}</T></g>)}
        <path d={`M${line}V330H${SX + 0.3 * M}Z`} fill={`url(#${id}g)`} /><path d={`M${line}`} fill="none" stroke="#475569" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="10" x2="550" y1={GROUND - top * M} y2={GROUND - top * M} stroke={amber} strokeWidth="2.5" strokeDasharray="9 7" />
        <g transform={`translate(${x} ${y - 4}) rotate(${tilt})`}>
          <Skater flip={at.v < 0} lean={Math.min(7, Math.abs(at.v))} />
          {Math.abs(at.v) > 0.3 && <Arrow x1={Math.sign(at.v) * 30} x2={Math.sign(at.v) * (36 + Math.abs(at.v) * 9)} y1={-34} y2={-34} color={green} width={6} head={15} />}
        </g>
        {!tool.watching && <Handle x={x} y={y - 34} label={w("skater")} onKey={(dx) => act("hold", s.from + dx * 0.2)} onPress={() => act(going ? "pause" : "start")}><circle r="44" fill="transparent" /></Handle>}
        <rect x="560" width="220" height="330" fill="#fff" /><line x1="560" x2="560" y1="0" y2="330" stroke="#e2e8f0" strokeWidth="2" />
        <line x1="572" x2="768" y1="280" y2="280" stroke="#64748b" strokeWidth="2.5" /><line x1="572" x2="768" y1="80" y2="80" stroke={amber} strokeWidth="2.5" strokeDasharray="9 7" />
        <T x="670" y="28" size="s">{w("total")}</T><T x="670" y="58" size="l" color="#b45309">{kJ(total)}</T>
        {bars.map(([key, value, color], n) => <g key={key}><rect x={584 + n * 62} y={280 - high(value)} width="48" height={high(value)} rx="5" fill={color} /><T x={608 + n * 62} y="304" size="s" className="lab-sc-wide">{w(key)}</T></g>)}
      </Canvas>
      <Facts items={[{ label: w("potential"), value: kJ(e.potential), color: blue }, { label: w("kinetic"), value: kJ(e.kinetic), color: green }, { label: w("heat"), value: kJ(e.heat), color: red }, { label: w("height"), value: `${number(at.y)} m` }, { label: w("speed"), value: `${number(Math.abs(at.v))} m/s` }]} />
    </Lab>
  );
}
