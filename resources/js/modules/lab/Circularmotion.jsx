/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./newscience.css";
import { useRef } from "react";
import { PiCarBold, PiLinkBold, PiScissorsBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import { Graph, line, Say, useIds } from "./chemParts";
import { bend, circle, grip, onBend, onString } from "./circularmotion.logic";
import { usePainted, wood } from "./nsTexture";
import { clamp, elapsed, flag, goodClock, oneOf, range, settings, started, stopped, within } from "./science.logic";
import { Arrow, Facts, Lab, runButton, runWords, T, useNumber, useRedraw } from "./scienceParts";

const words = {
  ...runWords, mode: ["Deney", "Experiment"], string: ["İpe Bağlı Cisim", "Body On A String"], bend: ["Virajdaki Araba", "Car On A Bend"],
  cut: ["İpi Bırak", "Let Go"], tie: ["Yeniden Bağla", "Tie Again"], again: ["Viraja Yeniden Gir", "Take The Bend Again"],
  v: ["Hız (m/s)", "Speed (m/s)"], r: ["Yarıçap (m)", "Radius (m)"], m: ["Kütle (kg)", "Mass (kg)"], kmh: ["Hız (km/h)", "Speed (km/h)"], wide: ["Viraj Yarıçapı (m)", "Radius Of The Bend (m)"], tons: ["Arabanın Kütlesi (kg)", "Mass Of The Car (kg)"], road: ["Yol", "Road"], dry: ["Kuru", "Dry"], wet: ["Islak", "Wet"], snow: ["Karlı", "Snowy"],
  arrows: ["Vektörler", "Vectors"], slow: ["Ağır Çekim", "Slow Motion"],
  round: ["Kuvvet Merkeze, Hız Teğete", "Force To The Centre, Velocity Along The Tangent"], roundText: ["Hızın büyüklüğü aynı kalır ama yönü sürekli değişir; yönü değiştiren, merkezcil kuvvettir.", "The speed stays the same but its direction keeps changing; the centripetal force changes it."],
  free: ["Teğet Boyunca Gider", "It Goes Off Along The Tangent"], freeText: ["Kuvvet kalmayınca cisim dışarı savrulmaz; bırakıldığı andaki hızıyla düz gider.", "With no force left it is not flung outwards; it goes straight on with the velocity it had."],
  holds: ["Araba Virajda Kalır", "The Car Keeps To The Bend"], holdsText: ["Merkezcil kuvveti lastiklerle yol arasındaki sürtünme sağlar.", "Friction between tyres and road gives the centripetal force."], skids: ["Araba Yoldan Çıkar", "The Car Leaves The Road"], skidsText: ["Gereken kuvvet, sürtünmenin sağlayabildiğinden büyük. Bu virajda en çok {v} km/h.", "The force needed is more than friction can give. At most {v} km/h on this bend."],
  force: ["Merkezcil Kuvvet", "Centripetal Force"], needed: ["Gereken Kuvvet", "Force Needed"], most: ["En Büyük Sürtünme", "Greatest Friction"], accel: ["Merkezcil İvme", "Centripetal Acceleration"], period: ["Periyot (T)", "Period (T)"], frequency: ["Frekans (f)", "Frequency (f)"], turn: ["Açısal Hız (ω)", "Angular Speed (ω)"], top: ["En Büyük Hız", "Top Speed"],
  graph: ["Kuvvetin hıza göre grafiği", "Graph of force against speed"], speedAxis: ["Hız (m/s)", "Speed (m/s)"], kmhAxis: ["Hız (km/h)", "Speed (km/h)"], forceAxis: ["Kuvvet (N)", "Force (N)"], forceK: ["Kuvvet (kN)", "Force (kN)"], rule: ["Hız 2 katına çıkarsa kuvvet 4 katına çıkar.", "Twice the speed needs four times the force."], friction: ["Sürtünme Sınırı", "Limit Of Friction"],
  scene: ["Üstten görünüş: çember üzerinde dönen cisim, hız ve kuvvet vektörleri", "From above: a body going round a circle with its velocity and force"],
  hint: ["Cismi sürükleyerek yarıçapı değiştirin. İpi farklı anlarda bırakın: cisim hangi yöne gidiyor?", "Drag the body to change the radius. Let go at different moments: which way does it go?"], hintCar: ["Hızı artırın, yolu ıslatın. Arabanın kütlesi en büyük hızı değiştiriyor mu?", "Raise the speed, wet the road. Does the mass of the car change the top speed?"],
  note: ["a = v² / r, F = m·v² / r, T = 2πr / v, ω = v / r. Cisim sürtünmesiz yatay masada döner, ipin kütlesi yok sayılır; üstten bakılır. Merkezkaç kuvveti yere göre duran gözlemci için yoktur. Viraj düzdür (eğimsiz); en büyük hız v = √(μ·g·r), μ: kuru yol 0,8, ıslak yol 0,5, karlı yol 0,2 (yaklaşık), g = 9,81 m/s². Kayan arabanın lastiklerinin yavaşlatması yok sayılır. Araba, yola göre büyük çizilmiştir.", "a = v² / r, F = m·v² / r, T = 2πr / v, ω = v / r. The body slides without friction on a level table seen from above; the string has no mass. For an observer at rest there is no centrifugal force. The bend is flat; the top speed is v = √(μ·g·r) with μ about 0.8 on a dry, 0.5 on a wet and 0.2 on a snowy road, g = 9.81 m/s². The slowing of a skidding car is ignored. The car is drawn large for the road."],
};
const fields = settings({ mode: oneOf("string", "bend"), v: range(1, 8, 0.5), r: range(0.5, 2, 0.1), m: range(0.1, 2, 0.1), kmh: range(20, 130, 5), wide: range(20, 100, 5), tons: range(800, 2000, 100), road: oneOf(...Object.keys(grip)), arrows: flag, slow: flag });
// What is on the circle now, in metres, seconds and kilograms.
const body = (s) => (s.mode === "string" ? { v: s.v, r: s.r, m: s.m } : { v: s.kmh / 3.6, r: s.wide, m: s.tons, road: s.road });
// The clock counts radians. A skidding car is watched in its own time, from the start of the bend.
const paceOf = (s) => (body(s).v / body(s).r) * (s.slow ? 0.25 : 1) * (s.mode === "bend" ? 1.6 : 1);
const angleOf = (s, now) => elapsed(s.clock, now, paceOf(s));
const START = 0.6;
export const def = {
  id: "circularmotion",
  words,
  initial: () => ({ mode: "string", v: 3, r: 1.3, m: 0.5, kmh: 60, wide: 50, tons: 1200, road: "dry", arrows: true, slow: false, cut: null, clock: started(stopped(START), serverNow()) }),
  check: (s) => (fields.check(s) && goodClock(s.clock) && (s.cut === null || within(s.cut, -1e9, 1e9)) ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    const at = angleOf(s, now);
    const go = (next, angle = at) => ({ ...next, clock: s.clock.since === null ? stopped(angle) : started(stopped(angle), now) });
    switch (action) {
      case "start": return s.clock.since === null ? { ...s, clock: started(s.clock, now) } : s;
      case "pause": return s.clock.since === null ? s : { ...s, clock: stopped(at) };
      case "cut": return s.mode === "string" && s.cut === null ? { ...s, cut: at, clock: started(stopped(at), now) } : s;
      case "tie": return s.cut === null ? s : { ...s, cut: null, clock: started(stopped(s.cut), now) };
      case "again": return { ...s, clock: started(stopped(0), now) };
      default: {
        const next = fields.put(s, action, value);
        if (next === s) return s;
        if (action === "arrows") return next;
        if (action === "slow") return go(next);
        // Another bend, speed or road: the car comes in again.
        if (action === "mode" || s.mode === "bend") return { ...next, cut: null, clock: started(stopped(0), now) };
        return go({ ...next, cut: null }, s.cut ?? at);
      }
    }
  },
  controls: (s, w) => [
    ...fields.controls(s, w, ["mode"]),
    s.mode === "bend" ? { id: "again", type: "button", label: w("again"), icon: PiCarBold, main: true } : s.cut === null ? { id: "cut", type: "button", label: w("cut"), icon: PiScissorsBold, main: true } : { id: "tie", type: "button", label: w("tie"), icon: PiLinkBold, main: true },
    runButton(w, s.clock.since !== null, false),
    ...fields.controls(s, w, [...(s.mode === "string" ? ["v", "r", "m"] : ["road", "kmh", "wide", "tons"]), "arrows", "slow"]),
  ],
};

const W = 440, H = 400, MID = [220, 200];
const Car = () => (
  <g>
    <ellipse cx="2" cy="3" rx="23" ry="13" fill="#0f172a" opacity=".25" />
    {[[-12, -11], [12, -11], [-12, 11], [12, 11]].map(([x, y]) => <rect key={`${x}${y}`} x={x - 5} y={y - 2.5} width="10" height="5" rx="2" fill="#1e293b" />)}
    <rect x="-22" y="-10.500" width="44" height="21" rx="8" fill="#dc2626" /><path d="M-20 -6q20 -4 40 0" stroke="#fca5a5" strokeWidth="2" fill="none" />
    <path d="M9 -8q5 8 0 16l-7 -2v-12Z" fill="#1e3a5f" /><path d="M-14 -7q-3 7 0 14l6 -2v-10Z" fill="#1e3a5f" /><rect x="-8" y="-7" width="10" height="14" rx="3" fill="#ef4444" />
    <circle cx="20" cy="-6" r="2" fill="#fef08a" /><circle cx="20" cy="6" r="2" fill="#fef08a" />
  </g>
);

function Scene({ s, at, now, big, id, w, number, url }) {
  const string = s.mode === "string";
  const scale = string ? 88 : 158 / s.wide;
  const X = (x) => MID[0] + x * scale, Y = (y) => MID[1] - y * scale;
  const road = s.wide * scale;
  const { x, y, heading: [hx, hy], inward } = at;
  const [px, py] = [X(x), Y(y)];
  // Long enough to be seen, never so long that they leave the picture.
  const long = (value, most) => 30 + 62 * Math.min(1, value / most);
  const fl = string ? long(big.F, 30) : long(big.F, 14000), vl = string ? long(s.v, 8) : long(s.kmh, 130);
  const size = 11 + Math.cbrt(s.m) * 11;
  const turned = Math.atan2(-hy, hx) * 180 / Math.PI;
  const trail = Array.from({ length: 26 }, (_, n) => now - n * 0.045).filter((a) => a > 0 || string);
  const place = (a) => (string ? onString(a, s.r, s.cut !== null && a > s.cut ? s.cut : null) : onBend(a, s.wide, at.wide));
  return (
    <>
      <defs>
        <radialGradient id={id("ball")} cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#fff" /><stop offset=".25" stopColor="#c9d4e0" /><stop offset=".75" stopColor="#64748b" /><stop offset="1" stopColor="#334155" /></radialGradient>
        <radialGradient id={id("grass")}><stop offset="0" stopColor={s.road === "snow" ? "#f8fbff" : "#b9dca0"} /><stop offset="1" stopColor={s.road === "snow" ? "#dbe7f2" : "#8fc27b"} /></radialGradient>
        <clipPath id={id("clip")}><rect width={W} height={H} rx="14" /></clipPath>
      </defs>
      <g clipPath={`url(#${id("clip")})`}>
        {string ? (
          <>
            <rect width={W} height={H} fill="#e6cba3" />{url && <image href={url} width={W} height={H} preserveAspectRatio="none" />}
            <circle cx={MID[0]} cy={MID[1]} r={s.r * scale} fill="none" stroke="#7c4a1e" strokeWidth="2" strokeDasharray="7 7" opacity=".55" />
            {s.cut !== null && <path d={`M${X(Math.cos(s.cut) * s.r)} ${Y(Math.sin(s.cut) * s.r)}l${-Math.sin(s.cut) * 700} ${-Math.cos(s.cut) * 700}`} stroke="#1d4ed8" strokeWidth="2.5" strokeDasharray="9 7" opacity=".7" />}
          </>
        ) : (
          <>
            <rect width={W} height={H} fill={`url(#${id("grass")})`} />
            {Array.from({ length: 46 }, (_, n) => { const a = n * 2.4, far = Math.sqrt(n / 46) * 300; const [gx, gy] = [MID[0] + Math.cos(a) * far, MID[1] + Math.sin(a) * far]; return Math.abs(far - road) > 34 && <path key={n} d={`M${gx} ${gy}q-2 -6 -4 -7M${gx} ${gy}q0 -6 1 -9M${gx} ${gy}q2 -5 5 -6`} stroke={s.road === "snow" ? "#b6c7d6" : "#6da356"} strokeWidth="1.6" fill="none" strokeLinecap="round" />; })}
            <circle cx={MID[0]} cy={MID[1]} r={road} fill="none" stroke="#e5e7eb" strokeWidth="54" /><circle cx={MID[0]} cy={MID[1]} r={road} fill="none" stroke={{ dry: "#5b6470", wet: "#3f4a59", snow: "#c3ced9" }[s.road]} strokeWidth="48" />
            {s.road === "wet" && <circle cx={MID[0]} cy={MID[1]} r={road + 8} fill="none" stroke="#93c5fd" strokeWidth="5" strokeDasharray="38 60 20 80" opacity=".5" />}
            <circle cx={MID[0]} cy={MID[1]} r={road} fill="none" stroke={s.road === "snow" ? "#8795a5" : "#fff"} strokeWidth="2.5" strokeDasharray="14 12" opacity=".9" />
          </>
        )}
        {trail.map((a, n) => { const p = place(a); return <circle key={n} cx={X(p.x)} cy={Y(p.y)} r={(string ? size * 0.55 : 5) * (1 - n / 30)} fill={string ? "#475569" : at.out > 0 ? "#1f2937" : "#94a3b8"} opacity={0.34 * (1 - n / 26)} />; })}
        {string && inward && <path d={`M${MID[0]} ${MID[1]}L${px} ${py}`} stroke="#4b2e12" strokeWidth="3.500" />}
        {!string && <path d={`M${MID[0]} ${MID[1]}L${X(s.wide)} ${MID[1]}`} stroke="#475569" strokeWidth="1.600" strokeDasharray="5 5" />}
        {!string && <T x={MID[0] + road / 2} y={MID[1] + 20} size="s" halo>{`r = ${s.wide} m`}</T>}
        {string ? <><circle cx={MID[0]} cy={MID[1]} r="11" fill="#7c4a1e" /><circle cx={MID[0] - 3} cy={MID[1] - 3} r="4" fill="#d9a46b" /></> : <circle cx={MID[0]} cy={MID[1]} r="4.500" fill="#475569" />}
        {string && inward && <T x={(MID[0] + px) / 2 - hx * 20} y={(MID[1] + py) / 2 + hy * 20 + 5} size="s" halo>{`r = ${number(s.r)} m`}</T>}
        <g className={string ? "kit-handle" : undefined}>
          {string ? <><ellipse cx={px + 3} cy={py + 5} rx={size} ry={size * 0.95} fill="#0f172a" opacity=".2" /><circle cx={px} cy={py} r={size} fill={`url(#${id("ball")})`} /></> : <g transform={`translate(${px} ${py}) rotate(${turned})`}><Car /></g>}
        </g>
        {s.arrows && (
          <>
            <Arrow x1={px} y1={py} x2={px + hx * vl} y2={py - hy * vl} color="#1d4ed8" width={6} head={16} /><T x={px + hx * (vl + 16)} y={py - hy * (vl + 16) + 6} size="l" color="#1d4ed8" halo>v</T>
            {inward && <><Arrow x1={px} y1={py} x2={px + inward[0] * fl} y2={py - inward[1] * fl} color="#dc2626" width={6} head={16} /><T x={px + inward[0] * fl * 0.72 + hx * 19} y={py - inward[1] * fl * 0.72 - hy * 19 + 6} size="l" color="#dc2626" halo>F</T></>}
          </>
        )}
        {string && inward && s.arrows && <path d={`M${px + hx * 15 * 1} ${py - hy * 15}l${inward[0] * 15} ${-inward[1] * 15}l${-hx * 15} ${hy * 15}`} fill="none" stroke="#0f172a" strokeWidth="1.800" opacity=".7" />}
      </g>
      <T x="16" y="26" anchor="start" size="s" halo soft>{w(s.mode)}</T>
    </>
  );
}

export default function Circularmotion() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const id = useIds();
  const url = usePainted("wood", 440, 400, wood);
  const grab = useRef(false);
  const string = s.mode === "string";
  const one = body(s);
  const round = circle(one);
  // A body that was let go has no force on it and goes round nothing.
  const free = string && s.cut !== null;
  const big = free ? { ...round, a: 0, F: 0 } : round;
  const held = string ? null : bend(one);
  const now = angleOf(s, serverNow());
  const at = string ? onString(now, s.r, s.cut) : { ...onBend(now, s.wide, held.wide), wide: held.wide };
  const gone = string ? at.far > 6 : at.out * (158 / s.wide) > 260;
  useRedraw(s.clock.since !== null && !gone);
  const point = (kind, p) => {
    const far = Math.hypot(p.x - MID[0], p.y - MID[1]) / 88;
    if (kind === "down") { grab.current = string && s.cut === null && Math.abs(far - s.r) < 0.35; return grab.current; }
    if (kind === "up") { grab.current = false; return undefined; }
    if (grab.current) act("r", clamp(Math.round(far * 10) / 10, 0.5, 2));
    return undefined;
  };
  const head = string ? (s.cut === null ? "round" : "free") : held.holds ? "holds" : "skids";
  const last = string ? 8 : 130;
  const force = (v) => (string ? (s.m * v * v) / s.r : (s.tons * (v / 3.6) ** 2) / s.wide / 1000);
  const top = string ? Math.max(force(8) * 0.55, force(s.v)) : Math.max(held.most / 1000, force(s.kmh)) * 1.25;
  const step = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100].find((v) => top / v <= 5) ?? 100;
  const y1 = Math.ceil(top / step) * step;
  const curve = Array.from({ length: 81 }, (_, n) => (n / 80) * last).filter((v) => force(v) <= y1);
  const [x, fx] = string ? [s.v, force(s.v)] : [s.kmh, force(s.kmh)];
  return (
    <Lab tool={tool} drag={{ x: "v", y: "r" }} more={["slow"]} hint={w(string ? "hint" : "hintCar")} note={w("note")}>
      <Say head={w(head)} tone={head === "skids" ? "bad" : undefined}>{w(`${head}Text`, held ? { v: number(held.top * 3.6, 0) } : undefined)}</Say>
      <div className="lab-ns-two" style={{ "--side": "18rem" }}>
        <Canvas width={W} height={H} label={w("scene")} onPoint={tool.watching ? undefined : point} className="lab-ns-own">
          <Scene s={s} at={at} now={now} big={big} id={id} w={w} number={number} url={url} />
        </Canvas>
        <div className="lab-ns-side">
          <Facts items={[{ label: w(string ? "force" : "needed"), value: string ? `${number(big.F, 2)} N` : `${number(big.F, 0)} N`, color: "#dc2626" }, held ? { label: w("most"), value: `${number(held.most, 0)} N` } : { label: w("accel"), value: `${number(big.a, 2)} m/s²` },
            ...(string ? [{ label: w("period"), value: free ? "—" : `${number(big.T, 2)} s` }, { label: w("frequency"), value: free ? "—" : `${number(big.f, 2)} Hz` }, { label: w("turn"), value: free ? "—" : `${number(big.turn, 2)} rad/s` }] : [{ label: w("accel"), value: `${number(big.a, 2)} m/s²` }, { label: w("top"), value: `${number(held.top * 3.6, 0)} km/h` }])]} />
          <Canvas width={290} height={206} label={w("graph")} className="lab-ns-own">
            <Graph x={42} y={32} w={230} h={124} x1={last} y1={y1} stepX={string ? 2 : 30} stepY={step} nameX={w(string ? "speedAxis" : "kmhAxis")} nameY={w(string ? "forceAxis" : "forceK")} number={(v) => number(v)}>
              {(X, Y) => (
                <>
                  {held && <><path d={`M${X(0)} ${Y(held.most / 1000)}H${X(last)}`} stroke="#b45309" strokeWidth="2" strokeDasharray="6 5" /><T x={X(0) + 6} y={Y(held.most / 1000) - 6} anchor="start" size="s" color="#b45309">{w("friction")}</T></>}
                  <polyline points={line(curve.map((v) => [X(v), Y(force(v))]))} fill="none" stroke="rgb(var(--brand-600))" strokeWidth="3" />
                  {!free && <><path d={`M${X(x)} ${Y(0)}V${Y(fx)}H${X(0)}`} fill="none" stroke="#94a3b8" strokeDasharray="4 4" /><circle cx={X(x)} cy={Y(fx)} r="7" fill="#dc2626" stroke="#fff" strokeWidth="2.5" /></>}
                </>
              )}
            </Graph>
          </Canvas>
          <p className="lab-sc-note">{w("rule")}</p>
        </div>
      </div>
    </Lab>
  );
}
