/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useRef } from "react";
import { PiEyeBold, PiEyeSlashBold } from "react-icons/pi";
import { Canvas, Handle } from "../kit/ui";
import useTool from "../kit/useTool";
import { leverOf, pulleyOf, rampOf, wheelOf } from "./lever.logic";
import { clamp, flag, oneOf, range, settings } from "./science.logic";
import { Arrow, Facts, Lab, T, useNumber } from "./scienceParts";

const words = {
  machine: ["Makine", "Machine"], lever: ["Kaldıraç", "Lever"], pulley: ["Makara", "Pulley"], ramp: ["Eğik Düzlem", "Ramp"], wheel: ["Çıkrık", "Wheel And Axle"],
  fulcrum: ["Destek Yeri (m)", "Fulcrum At (m)"], load: ["Yük Yeri (m)", "Load At (m)"], effort: ["Kuvvet Yeri (m)", "Effort At (m)"], weight: ["Yük (N)", "Load (N)"], force: ["Uygulanan Kuvvet (N)", "Effort (N)"],
  example: ["Örnek", "Example"], seesaw: ["Tahterevalli", "Seesaw"], barrow: ["El Arabası", "Wheelbarrow"], tongs: ["Cımbız", "Tweezers"],
  show: ["Gereken Kuvveti Göster", "Show The Force Needed"], hide: ["Gereken Kuvveti Gizle", "Hide The Force Needed"], needed: ["Gereken Kuvvet", "Force Needed"], gain: ["Kuvvet Kazancı", "Force Gained"], loadArm: ["Yük Kolu", "Load Arm"], effortArm: ["Kuvvet Kolu", "Effort Arm"], loadTurn: ["Yük × Yük Kolu", "Load × Load Arm"], effortTurn: ["Kuvvet × Kuvvet Kolu", "Effort × Effort Arm"],
  balanced: ["Dengede!", "Balanced!"], balancedText: ["Kuvvet × kuvvet kolu = yük × yük kolu", "Effort × effort arm = load × load arm"], lifts: ["Yük Kalkıyor", "The Load Rises"], liftsText: ["Uygulanan kuvvet gerekenden büyük.", "The effort is more than needed."], stays: ["Yük Kalkmıyor", "The Load Stays Down"], staysText: ["Kuvveti ya da kuvvet kolunu büyütün.", "Use a bigger effort or a longer effort arm."],
  kind1: ["Destek ortada: çift taraflı kaldıraç (tahterevalli, makas)", "Fulcrum between: first-class lever (seesaw, scissors)"], kind2: ["Yük ortada: kuvvetten kazanç, yoldan kayıp (el arabası, ceviz kıracağı)", "Load between: second-class lever, gains force (wheelbarrow, nutcracker)"], kind3: ["Kuvvet ortada: kuvvetten kayıp, yoldan kazanç (cımbız, maşa)", "Effort between: third-class lever, gains distance (tweezers, tongs)"],
  ropes: ["Yükü Taşıyan İp Sayısı", "Ropes Carrying The Load"], lift: ["Yükün Yükselmesi (m)", "Load Lifted (m)"], pulled: ["Çekilen İp", "Rope Pulled"], work: ["Yapılan İş", "Work Done"], fixed: ["Sabit makara: kuvvetin yalnızca yönü değişir.", "Fixed pulley: it only changes the direction of the force."], movable: ["Kuvvet {n} kat azalır, çekilen ip {n} kat uzar; iş değişmez.", "The force is {n} times smaller, the rope {n} times longer; the work stays the same."],
  rise: ["Yükseklik (m)", "Height (m)"], length: ["Rampa Boyu (m)", "Ramp Length (m)"], mu: ["Sürtünme Katsayısı", "Friction Coefficient"], angle: ["Eğim Açısı", "Angle Of The Ramp"], friction: ["Sürtünme Kuvveti", "Friction"], direct: ["Dik Kaldırma İşi", "Work Lifting Straight Up"], rampText: ["Rampa uzadıkça gereken kuvvet azalır, yol uzar.", "The longer the ramp, the smaller the force and the longer the way."],
  wheelSize: ["Kol Yarıçapı (cm)", "Wheel Radius (cm)"], axle: ["Silindir Yarıçapı (cm)", "Axle Radius (cm)"], turns: ["Dönme (Tur)", "Turns"], wheelText: ["Kol yarıçapı silindirden ne kadar büyükse o kadar az kuvvet gerekir (kuyu çıkrığı, direksiyon, tornavida).", "The larger the wheel compared with the axle, the smaller the force (well winch, steering wheel, screwdriver)."], rope: ["Yükün Yükselmesi", "Load Lifted"],
  drawing: ["{name} çizimi", "Drawing of the {name}"], hint: ["Desteği, yükü ve kuvveti çubuk boyunca sürükleyin.", "Drag the fulcrum, the load and the effort along the beam."], hintLift: ["Yükü sürükleyerek kaldırın.", "Drag the load to lift it."],
  note: ["İdeal makineler: çubuğun, iplerin ve makaraların ağırlığı ile sürtünmeleri katılmaz; yalnızca rampada sürtünme eklenebilir. Gerçekte biraz daha çok kuvvet gerekir.", "Ideal machines: the weight and friction of beam, ropes and pulleys are left out; friction can be added on the ramp only. In real life a little more force is needed."],
};

const spot = range(0, 10, 0.5);
const fields = settings({
  machine: oneOf("lever", "pulley", "ramp", "wheel"), fulcrum: spot, load: spot, effort: spot, weight: range(10, 300, 10), force: range(0, 600, 5),
  ropes: range(1, 6), lift: range(0, 2, 0.1), length: range(4, 10, 0.5), rise: range(1, 3.5, 0.5), mu: range(0, 0.6, 0.05), moved: range(0, 1, 0.01), wheelSize: range(20, 60, 5), axle: range(5, 20, 1), turns: range(0, 3, 0.1), shown: flag,
});
const examples = { seesaw: { fulcrum: 5, load: 2, effort: 9 }, barrow: { fulcrum: 1, load: 3, effort: 9 }, tongs: { fulcrum: 1, load: 9, effort: 4 } };

export const def = {
  id: "lever",
  words,
  initial: () => ({ machine: "lever", fulcrum: 5, load: 2, effort: 9, weight: 120, force: 90, ropes: 2, lift: 0.5, length: 6, rise: 2, mu: 0, moved: 0.35, wheelSize: 40, axle: 10, turns: 0.5, shown: true }),
  check: (s) => (fields.check(s) && s.effort !== s.fulcrum ? s : null),
  reduce(s, action, value) {
    if (action === "example") return Object.hasOwn(examples, value) ? { ...s, ...examples[value] } : s;
    if (action === "answer") return { ...s, shown: !s.shown };
    const next = fields.put(s, action, value);
    // An effort on the fulcrum itself turns nothing.
    return next.effort === next.fulcrum ? s : next;
  },
  controls: (s, w) => [
    ...fields.controls(s, w, ["machine"]),
    ...(s.machine === "lever" ? [
      { id: "example", type: "choice", label: w("example"), value: Object.keys(examples).find((id) => ["fulcrum", "load", "effort"].every((key) => examples[id][key] === s[key])) ?? "", options: Object.keys(examples).map((id) => ({ id, label: w(id) })) },
      ...fields.controls(s, w, ["weight", "force", "load", "fulcrum", "effort"]),
    ] : fields.controls(s, w, ["weight", ...{ pulley: ["ropes", "lift"], ramp: ["length", "rise", "mu"], wheel: ["wheelSize", "axle", "turns"] }[s.machine]])),
    { id: "answer", type: "button", label: w(s.shown ? "hide" : "show"), icon: s.shown ? PiEyeSlashBold : PiEyeBold },
  ],
};

const red = "#dc2626";
const blue = "#2563eb";
const smooth = { transition: "transform .5s cubic-bezier(.3,.7,.3,1)" };
const Weight = ({ w: wide, h, label }) => <g><rect x={-wide / 2} y={-h} width={wide} height={h} rx="6" fill="#f59e0b" stroke="#b45309" strokeWidth="3" /><T y={-h / 2 + 6} color="#451a03">{label}</T></g>;

function Beam({ s, act, tool, number }) {
  const { w } = tool;
  const at = leverOf(s);
  const x = (place) => 80 + place * 60;
  const [pivot, beam, ground] = [x(s.fulcrum), 190, 268];
  // The end that is down touches the ground; a balanced beam lies level.
  const loadWay = Math.sign(s.load - s.fulcrum) || Math.sign(s.fulcrum - s.effort);
  const downWay = at.state === "balanced" ? 0 : at.state === "stays" ? loadWay : -loadWay;
  const end = downWay > 0 ? x(10) + 20 - pivot : pivot - x(0) + 20;
  const tilt = downWay * Math.min(16, (Math.asin(Math.min(1, (ground - beam - 8) / Math.max(1, end))) * 180) / Math.PI);
  const turned = (place, up = 0) => { const a = (tilt * Math.PI) / 180; const d = x(place) - pivot; return [pivot + d * Math.cos(a) + up * Math.sin(a), beam + d * Math.sin(a) - up * Math.cos(a)]; };
  const [lx, ly] = turned(s.load);
  const [ex, ey] = turned(s.effort);
  const long = 34 + Math.min(80, s.force * 0.16);
  const held = useRef(null);
  const point = (kind, p) => {
    if (kind === "down") {
      const near = [["effort", ex, at.down ? ey - 50 : ey + 40], ["load", lx, ly - 30], ["fulcrum", pivot, beam + 45]].map(([id, a, b]) => [id, Math.hypot(p.x - a, p.y - b)]).sort((a, b) => a[1] - b[1])[0];
      if (near[1] > 62) return false;
      held.current = near[0];
    } else if (held.current) act(held.current, clamp(Math.round(((p.x - 80) / 60) * 2) / 2, 0, 10));
    return undefined;
  };
  const keys = (id) => (tool.watching ? undefined : (dx) => dx && act(id, s[id] + dx * 0.5));
  return (
    <>
      <Canvas width={760} height={330} label={w("drawing", { name: w("lever") })} onPoint={tool.watching ? undefined : point} style={{ background: "linear-gradient(#f0f9ff 0 81%, #d9e7d3 81%)" }}>
        <line x1={x(s.fulcrum)} x2={x(s.load)} y1="296" y2="296" stroke="#b45309" strokeWidth="4" /><line x1={x(s.fulcrum)} x2={x(s.effort)} y1="318" y2="318" stroke={blue} strokeWidth="4" />
        {[[s.load, 296, "#92400e", at.loadArm], [s.effort, 318, "#1e40af", at.effortArm]].map(([place, y, color, arm]) => <g key={y}><circle cx={x(place)} cy={y} r="5" fill={color} /><circle cx={pivot} cy={y} r="5" fill="#334155" />{arm > 0.9 && <T x={(x(place) + pivot) / 2} y={y + 6} color={color} halo>{`${number(arm)} m`}</T>}</g>)}
        <Handle x={pivot} y={beam + 6} label={w("fulcrum")} onKey={keys("fulcrum")}><path d={`M0 0L34 ${ground - beam - 6}H-34Z`} fill="#475569" stroke="#1e293b" strokeWidth="3" strokeLinejoin="round" /></Handle>
        <g style={{ ...smooth, transform: `rotate(${tilt}deg)`, transformOrigin: `${pivot}px ${beam}px` }}>
          <rect x={x(0) - 20} y={beam - 7} width="640" height="14" rx="6" fill="#a16207" stroke="#713f12" strokeWidth="2" />
          {Array.from({ length: 11 }, (_, n) => <line key={n} x1={x(n)} x2={x(n)} y1={beam - 6} y2={beam + (n % 5 ? 0 : 6)} stroke="#fef3c7" strokeWidth="2" />)}
          <Handle x={x(s.load)} y={beam - 8} label={w("load")} onKey={keys("load")}><Weight w={54 + s.weight * 0.1} h={40 + s.weight * 0.08} label={`${s.weight} N`} /></Handle>
        </g>
        <g style={{ ...smooth, transform: `translate(${ex}px, ${ey}px)` }}>
          <Handle x={0} y={0} label={w("effort")} onKey={keys("effort")}>
            <rect x="-30" y={at.down ? -120 : 0} width="60" height="120" fill="transparent" />
            {at.down ? <Arrow x1={0} y1={-10 - long} x2={0} y2={-9} color={blue} width={8} head={20} /> : <Arrow x1={0} y1={12 + long * 0.75} x2={0} y2={10} color={blue} width={8} head={20} />}
          </Handle>
          <T y={at.down ? -20 - long : 32 + long * 0.75} color="#1d4ed8" halo>{`${s.force} N`}</T>
        </g>
      </Canvas>
      <p className="lab-sc-say" role="status" data-tone={at.state === "balanced" ? "good" : undefined}><b>{w(at.state)}</b><span>{w(`${at.state}Text`)}</span></p>
      <p className="lab-sc-say"><span>{w(`kind${at.kind}`)}</span></p>
      <Facts items={[
        { label: w("loadTurn"), value: `${number(s.weight * at.loadArm)} N·m`, color: "#f59e0b" }, { label: w("effortTurn"), value: `${number(s.force * at.effortArm)} N·m`, color: blue },
        { label: w("needed"), value: s.shown ? `${number(at.needed)} N` : "?" }, { label: w("gain"), value: s.shown && Number.isFinite(at.gain) ? `${number(at.gain, 2)} ×` : "?" },
      ]} />
    </>
  );
}

// Rope 0 is the one that is pulled; ropes 1…n carry the lower block. Wheels join them in turn:
// above 0–1, 2–3, 4–5, below 1–2, 3–4, 5–6.
function Pulley({ s, act, tool, number }) {
  const { w } = tool;
  const at = pulleyOf(s);
  const gap = 46;
  const x = (rope) => 330 - (s.ropes * gap) / 2 + rope * gap;
  const [top, bottom] = [86, 262 - s.lift * 56];
  const wheels = (from) => Array.from({ length: Math.ceil((s.ropes + 1) / 2) }, (_, n) => from + n * 2).filter((rope) => rope + 1 <= s.ropes);
  const center = s.ropes === 1 ? x(1) : (x(1) + x(s.ropes)) / 2;
  const pull = 150 + s.lift * 46;
  const wheel = (cx, cy) => <g key={`${cx}${cy}`}><circle cx={cx} cy={cy} r={gap / 2} fill="#cbd5e1" stroke="#475569" strokeWidth="3" /><circle cx={cx} cy={cy} r="5" fill="#475569" /></g>;
  const point = (kind, p) => { if (kind === "down") return Math.abs(p.x - center) < 90 && p.y > bottom - 40; if (kind === "move") act("lift", clamp(Math.round(((262 - (p.y - 56)) / 56) * 10) / 10, 0, 2)); return undefined; };
  return (
    <>
      <Canvas width={760} height={360} label={w("drawing", { name: w("pulley") })} onPoint={tool.watching ? undefined : point} style={{ background: "#f8fafc" }}>
        <rect x={x(0) - 50} y="18" width={s.ropes * gap + 130} height="16" rx="4" fill="#92683a" />
        {wheels(0).map((rope) => <line key={rope} x1={(x(rope) + x(rope + 1)) / 2} x2={(x(rope) + x(rope + 1)) / 2} y1="34" y2={top} stroke="#475569" strokeWidth="6" />)}
        {s.ropes > 1 && <rect x={x(1) - 4} y={bottom - 5} width={Math.max(8, x(s.ropes) - x(1) + 8)} height="10" rx="5" fill="#475569" />}
        {wheels(0).map((rope) => wheel((x(rope) + x(rope + 1)) / 2, top))}
        {wheels(1).map((rope) => wheel((x(rope) + x(rope + 1)) / 2, bottom))}
        {Array.from({ length: s.ropes }, (_, n) => n + 1).map((rope) => <line key={rope} x1={x(rope)} x2={x(rope)} y1={s.ropes % 2 === 0 && rope === s.ropes ? 34 : top} y2={bottom} stroke="#dc2626" strokeWidth="4" />)}
        {wheels(0).map((rope) => <path key={rope} d={`M${x(rope)} ${top}a${gap / 2} ${gap / 2} 0 0 1 ${gap} 0`} fill="none" stroke="#dc2626" strokeWidth="4" />)}
        {wheels(1).map((rope) => <path key={rope} d={`M${x(rope)} ${bottom}a${gap / 2} ${gap / 2} 0 0 0 ${gap} 0`} fill="none" stroke="#dc2626" strokeWidth="4" />)}
        <line x1={x(0)} x2={x(0)} y1={top} y2={pull} stroke="#dc2626" strokeWidth="4" />
        <Arrow x1={x(0)} y1={pull} x2={x(0)} y2={pull + 46} color={blue} width={8} head={20} />
        <T x={x(0) - 16} y={pull + 30} anchor="end" color="#1d4ed8" size="l">{s.shown ? `${number(at.needed)} N` : "?"}</T>
        <line x1={center} x2={center} y1={bottom} y2={bottom + 32} stroke="#475569" strokeWidth="5" />
        <Handle x={center} y={bottom + 88} label={w("lift")} onKey={tool.watching ? undefined : (_, dy) => dy && act("lift", s.lift - dy * 0.1)}><Weight w={84} h={58} label={`${s.weight} N`} /></Handle>
        {Array.from({ length: s.ropes }, (_, n) => n + 1).map((rope) => <T key={rope} x={x(rope) + 12} y={(top + bottom) / 2 + 6} anchor="start" size="s" color={red}>{rope}</T>)}
        <g transform="translate(640 0)"><line y1="120" y2="350" stroke="#94a3b8" strokeWidth="2" />{[0, 0.5, 1, 1.5, 2].map((m) => <g key={m}><line x1="-8" x2="8" y1={350 - m * 56} y2={350 - m * 56} stroke="#64748b" strokeWidth="2" /><T x="16" y={355 - m * 56} anchor="start" size="s" soft>{`${number(m)} m`}</T></g>)}<circle cy={350 - s.lift * 56} r="6" fill="#f59e0b" /></g>
      </Canvas>
      <p className="lab-sc-say"><span>{s.ropes === 1 ? w("fixed") : w("movable", { n: s.ropes })}</span></p>
      <Facts items={[{ label: w("needed"), value: s.shown ? `${number(at.needed)} N` : "?", color: blue }, { label: w("gain"), value: s.shown ? `${s.ropes} ×` : "?" }, { label: w("pulled"), value: `${number(at.pulled, 2)} m`, color: red }, { label: w("work"), value: `${number(at.work)} J` }]} />
    </>
  );
}

function Ramp({ s, act, tool, number }) {
  const { w } = tool;
  const at = rampOf(s);
  const scale = 62;
  const [foot, ground] = [60, 300];
  const a = (at.angle * Math.PI) / 180;
  const head = [foot + s.length * scale * Math.cos(a), ground - s.rise * scale];
  const long = s.length * scale;
  const along = 46 + (long - 92) * s.moved;
  const [bx, by] = [foot + along * Math.cos(a), ground - along * Math.sin(a)];
  const pull = 26 + Math.min(120, at.needed * 0.55);
  const point = (kind, p) => { if (kind === "down") return Math.hypot(p.x - bx, p.y - by + 24) < 70; if (kind === "move") act("moved", clamp(Math.round((((p.x - foot) * Math.cos(a) + (ground - p.y) * Math.sin(a) - 46) / (long - 92)) * 100) / 100, 0, 1)); return undefined; };
  return (
    <>
      <Canvas width={760} height={330} label={w("drawing", { name: w("ramp") })} onPoint={tool.watching ? undefined : point} style={{ background: "linear-gradient(#f0f9ff 0 91%, #d9e7d3 91%)" }}>
        <path d={`M${foot} ${ground}H${head[0]}V${head[1]}Z`} fill="#cbd5e1" stroke="#475569" strokeWidth="3" strokeLinejoin="round" />
        <path d={`M${foot + 52} ${ground}A52 52 0 0 0 ${foot + 52 * Math.cos(a)} ${ground - 52 * Math.sin(a)}`} fill="none" stroke="#475569" strokeWidth="2" />
        <T x={foot + 62} y={ground - 8} anchor="start">{`${number(at.angle)}°`}</T>
        <T x={head[0] + 12} y={(ground + head[1]) / 2} anchor="start">{`${number(s.rise)} m`}</T>
        <T x={(foot + head[0]) / 2} y={(ground + head[1]) / 2 + 34}>{`${number(s.length)} m`}</T>
        <g transform={`translate(${bx} ${by}) rotate(${-at.angle})`}>
          <Arrow x1={38} y1={-26} x2={38 + pull} y2={-26} color={blue} width={8} head={20} />
          {s.mu > 0 && <Arrow x1={-38} y1={-8} x2={-38 - Math.min(90, at.friction * 0.55) - 8} y2={-8} color={red} width={6} head={14} />}
          <Handle x={0} y={-2} label={w("weight")} onKey={tool.watching ? undefined : (dx, dy) => act("moved", s.moved + (dx || -dy) * 0.05)}><Weight w={74} h={50} label={`${s.weight} N`} /></Handle>
        </g>
        <T x={bx + (52 + pull) * Math.cos(a) - 30 * Math.sin(a)} y={by - (52 + pull) * Math.sin(a) - 36 * Math.cos(a)} size="l" color="#1d4ed8" halo>{s.shown ? `${number(at.needed)} N` : "?"}</T>
      </Canvas>
      <p className="lab-sc-say"><span>{w("rampText")}</span></p>
      <Facts items={[{ label: w("needed"), value: s.shown ? `${number(at.needed)} N` : "?", color: blue }, s.mu > 0 && { label: w("friction"), value: `${number(at.friction)} N`, color: red }, { label: w("gain"), value: s.shown ? `${number(s.weight / at.needed, 2)} ×` : "?" }, { label: w("work"), value: s.shown ? `${number(at.work)} J` : "?" }, { label: w("direct"), value: `${number(at.direct)} J` }]} />
    </>
  );
}

function Winch({ s, act, tool, number }) {
  const { w } = tool;
  const at = wheelOf({ wheel: s.wheelSize, axle: s.axle, weight: s.weight });
  const [cx, cy] = [330, 168];
  const [big, small] = [s.wheelSize * 2.3, s.axle * 2.3];
  const lift = 2 * Math.PI * (s.axle / 100) * s.turns;
  const turn = -s.turns * 360;
  const hand = (turn * Math.PI) / 180;
  const low = 300 - lift * 32;
  const [hx, hy] = [cx - big * Math.cos(hand), cy - big * Math.sin(hand)];
  const point = (kind, p) => {
    if (kind === "down") return Math.hypot(p.x - cx, p.y - cy) < big + 30;
    if (kind !== "move") return undefined;
    // The handle follows the finger, by the shortest way.
    const wanted = Math.atan2(cy - p.y, cx - p.x) / (2 * Math.PI);
    const diff = ((-wanted - s.turns) % 1 + 1.5) % 1 - 0.5;
    act("turns", clamp(Math.round((s.turns + diff) * 20) / 20, 0, 3));
    return undefined;
  };
  return (
    <>
      <Canvas width={760} height={370} label={w("drawing", { name: w("wheel") })} onPoint={tool.watching ? undefined : point} style={{ background: "#f8fafc" }}>
        <path d={`M${cx - 40} 364L${cx} ${cy}L${cx + 40} 364`} fill="none" stroke="#a16207" strokeWidth="12" strokeLinejoin="round" />
        <circle cx={cx} cy={cy} r={big} fill="none" stroke="#475569" strokeWidth="9" />
        <g transform={`rotate(${turn} ${cx} ${cy})`} stroke="#64748b" strokeWidth="6">{[0, 60, 120].map((d) => <line key={d} x1={cx - big} x2={cx + big} y1={cy} y2={cy} transform={`rotate(${d} ${cx} ${cy})`} />)}</g>
        <line x1={cx + small} x2={cx + small} y1={cy} y2={low - 52} stroke={red} strokeWidth="4" />
        <circle cx={cx} cy={cy} r={small} fill="#d6a76a" stroke="#92683a" strokeWidth="4" />
        <circle cx={cx} cy={cy} r="5" fill="#334155" />
        <g transform={`translate(${cx + small} ${low})`}><Weight w={80} h={52} label={`${s.weight} N`} /></g>
        <line x1={cx} x2={hx} y1={cy} y2={hy} stroke={blue} strokeWidth="5" /><line x1={cx} x2={cx} y1={cy} y2={cy - small} stroke={red} strokeWidth="5" />
        <g transform={`translate(${hx} ${hy})`}><Arrow x1={0} y1={0} x2={-64 * Math.sin(hand)} y2={64 * Math.cos(hand)} color={blue} width={8} head={20} /></g>
        <Handle x={hx} y={hy} label={w("turns")} onKey={tool.watching ? undefined : (dx, dy) => act("turns", s.turns + (dx || -dy) * 0.1)} r={15} fill={blue} />
        <T x={hx < cx ? cx - big - 24 : cx + big + 24} y={hy + 8} anchor={hx < cx ? "end" : "start"} size="l" color="#1d4ed8" halo>{s.shown ? `${number(at.needed)} N` : "?"}</T>
        <T x="20" y="34" anchor="start" color="#1e40af">{`R = ${s.wheelSize} cm`}</T><T x="20" y="64" anchor="start" color="#b91c1c">{`r = ${s.axle} cm`}</T>
        <T x="742" y="34" anchor="end">{`${w("rope")}: ${number(lift, 2)} m`}</T>
      </Canvas>
      <p className="lab-sc-say"><span>{w("wheelText")}</span></p>
      <Facts items={[{ label: w("needed"), value: s.shown ? `${number(at.needed)} N` : "?", color: blue }, { label: w("gain"), value: s.shown ? `${number(at.gain, 2)} ×` : "?" }, { label: w("rope"), value: `${number(lift, 2)} m` }, { label: w("work"), value: `${number(lift * s.weight)} J` }]} />
    </>
  );
}

const shows = { lever: Beam, pulley: Pulley, ramp: Ramp, wheel: Winch };
export default function Lever() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const Show = shows[s.machine];
  return (
    <Lab tool={tool} drag={{ x: "fulcrum", y: "force" }} more={["example", "fulcrum", "load", "effort"]} hint={w(s.machine === "lever" ? "hint" : "hintLift")} note={w("note")}>
      <Show s={s} act={act} tool={tool} number={number} />
    </Lab>
  );
}
