/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useMemo, useRef } from "react";
import { PiArrowClockwiseBold, PiArrowCounterClockwiseBold } from "react-icons/pi";
import { Canvas, Handle } from "../kit/ui";
import useTool from "../kit/useTool";
import { fieldAt, HALF, linesOf, materials, overlap, polesOf, pullBetween, THICK } from "./magnet.logic";
import { clamp, flag, oneOf, settings, within } from "./science.logic";
import { Arrow, Lab, Spot, T } from "./scienceParts";

const words = {
  topic: ["Konu", "Topic"], one: ["Tek Mıknatıs", "One Magnet"], two: ["İki Mıknatıs", "Two Magnets"], materials: ["Neleri Çeker?", "What Does It Pull?"],
  turn1: ["1. Mıknatısı Çevir", "Turn Magnet 1"], turn2: ["2. Mıknatısı Çevir", "Turn Magnet 2"], turnIt: ["Mıknatısı Çevir", "Turn The Magnet"], lines: ["Alan Çizgileri", "Field Lines"], filings: ["Demir Tozu", "Iron Filings"], compass: ["Pusula", "Compass"], again: ["Yeniden Dene", "Try Again"],
  magnet: ["{n}. mıknatıs", "Magnet {n}"], scene: ["Mıknatıs ve manyetik alanı", "A magnet and its field"], bench: ["Mıknatısla denenen cisimler", "Objects tried with a magnet"],
  attract: ["Çekiyorlar", "They Attract"], attractText: ["Zıt kutuplar (N ve S) birbirini çeker.", "Opposite poles (N and S) attract each other."], repel: ["İtiyorlar", "They Repel"], repelText: ["Aynı kutuplar (N–N ya da S–S) birbirini iter.", "Like poles (N–N or S–S) repel each other."], weak: ["Çok Zayıf", "Very Weak"], weakText: ["Uzaklık arttıkça kuvvet hızla azalır. Mıknatısları yaklaştırın.", "The force drops quickly with distance. Bring the magnets closer."],
  oneText: ["Alan çizgileri mıknatısın dışında N kutbundan çıkar, S kutbuna girer. Sık oldukları yerde alan güçlüdür.", "Outside the magnet field lines leave the N pole and enter the S pole. Where they are close together, the field is strong."],
  pulled: ["Mıknatıs Çeker", "Pulled By The Magnet"], notPulled: ["Mıknatıs Çekmez", "Not Pulled"], try: ["Denemek için bir cisme dokunun", "Tap an object to try it"], allText: ["Mıknatıs bütün metalleri değil; demir, nikel, kobalt ve çoğu çeliği çeker.", "A magnet does not pull every metal: only iron, nickel, cobalt and most steels."],
  nail: ["Demir Çivi", "Iron Nail"], clip: ["Çelik Ataş", "Steel Clip"], nickel: ["Nikel Bilye", "Nickel Ball"], copper: ["Bakır Tel", "Copper Wire"], can: ["Alüminyum Kutu", "Aluminium Can"], wood: ["Tahta Kaşık", "Wooden Spoon"], brick: ["Plastik Tuğla", "Plastic Brick"], glass: ["Cam Bardak", "Glass"],
  hint: ["Mıknatısları ve pusulayı sürükleyin.", "Drag the magnets and the compass."],
  note: ["Alan, mıknatısın iki ucundaki iki nokta kutupla hesaplanan düzlemsel bir şemadır. Dünya’nın manyetik alanı katılmamıştır. Gerçek çizgiler üç boyutludur ve mıknatısın içinden geçerek kapanır. Pusulanın kırmızı ucu N kutbudur.", "The field is a flat model worked out from two point poles at the ends of the magnet, without the Earth’s own field. Real lines fill space and close up inside the magnet. The red end of the compass is its N pole."],
};
const [WIDTH, HEIGHT] = [740, 400];
const fields = settings({ topic: oneOf("one", "two", "materials"), lines: flag, filings: flag });
const ids = Object.keys(materials);
const goodSpot = (p) => within(p.x, 0, WIDTH) && within(p.y, 0, HEIGHT);
const used = (s) => (s.topic === "one" ? s.magnets.slice(0, 1) : s.magnets);

export const def = {
  id: "magnet",
  words,
  initial: () => ({ topic: "one", lines: true, filings: false, magnets: [{ x: 250, y: 200, turn: 0 }, { x: 500, y: 200, turn: 0 }], compass: { x: 600, y: 90 }, tried: [] }),
  check: (s) => (fields.check(s) && s.magnets.length === 2 && s.magnets.every((one) => goodSpot(one) && [0, 1, 2, 3].includes(one.turn)) && !overlap(...s.magnets) && goodSpot(s.compass) && Array.isArray(s.tried) && s.tried.every((id) => ids.includes(id)) && new Set(s.tried).size === s.tried.length ? s : null),
  reduce(s, action, value) {
    const turn = (n) => {
      const magnets = s.magnets.map((one, at) => (at === n ? { ...one, turn: (one.turn + 1) % 4 } : one));
      // No room for a quarter turn: half a turn then.
      return { ...s, magnets: overlap(...magnets) ? s.magnets.map((one, at) => (at === n ? { ...one, turn: (one.turn + 2) % 4 } : one)) : magnets };
    };
    switch (action) {
      case "turn1": return turn(0);
      case "turn2": return turn(1);
      case "topic": {
        const next = fields.put(s, action, value);
        return next;
      }
      case "drag": {
        if (!(value?.n === 0 || value?.n === 1) || !Number.isFinite(value.x) || !Number.isFinite(value.y)) return s;
        const magnets = s.magnets.map((one, at) => (at === value.n ? { ...one, x: Math.round(clamp(value.x, 75, WIDTH - 75)), y: Math.round(clamp(value.y, 75, HEIGHT - 75)) } : one));
        return overlap(...magnets) ? s : { ...s, magnets };
      }
      case "compass": return Number.isFinite(value?.x) && Number.isFinite(value?.y) ? { ...s, compass: { x: Math.round(clamp(value.x, 30, WIDTH - 30)), y: Math.round(clamp(value.y, 30, HEIGHT - 30)) } } : s;
      case "try": return ids.includes(value) && !s.tried.includes(value) ? { ...s, tried: [...s.tried, value] } : s;
      case "again": return s.tried.length ? { ...s, tried: [] } : s;
      default: return fields.put(s, action, value);
    }
  },
  controls: (s, w) => [
    ...fields.controls(s, w, ["topic"]),
    ...(s.topic === "materials" ? [
      s.tried.length < ids.length && { id: "try", type: "choice", label: w("try"), value: "", options: ids.filter((id) => !s.tried.includes(id)).map((id) => ({ id, label: w(id) })) },
      { id: "again", type: "button", label: w("again"), icon: PiArrowCounterClockwiseBold, disabled: !s.tried.length },
    ] : [
      { id: "turn1", type: "button", label: w(s.topic === "one" ? "turnIt" : "turn1"), icon: PiArrowClockwiseBold },
      s.topic === "two" && { id: "turn2", type: "button", label: w("turn2"), icon: PiArrowClockwiseBold },
      ...fields.controls(s, w, ["lines", "filings"]),
    ]),
  ].filter(Boolean),
};

const Bar = ({ turn }) => (
  <g>
    <g transform={`rotate(${turn * 90})`}><rect x={-HALF} y={-THICK} width={HALF * 2} height={THICK * 2} rx="6" fill="#2563eb" /><path d={`M0 ${-THICK}H${HALF - 6}a6 6 0 0 1 6 6V${THICK - 6}a6 6 0 0 1 -6 6H0Z`} fill="#dc2626" /><rect x={-HALF} y={-THICK} width={HALF * 2} height={THICK * 2} rx="6" fill="none" stroke="#1e293b" strokeWidth="2.5" /></g>
    {[[1, "N"], [-1, "S"]].map(([side, letter]) => <text key={letter} x={[1, 0, -1, 0][turn] * side * 44} y={[0, 1, 0, -1][turn] * side * 44 + 9} fontSize="26" textAnchor="middle" style={{ fill: "#fff", fontWeight: 800 }}>{letter}</text>)}
  </g>
);

function Field({ s, act, tool }) {
  const { w } = tool;
  const held = useRef(null);
  const magnets = used(s);
  const key = JSON.stringify(magnets);
  const { poles, lines, dust } = useMemo(() => {
    const found = polesOf(JSON.parse(key));
    const grains = [];
    for (let row = 0; row < 24; row += 1) for (let col = 0; col < 44; col += 1) {
      const [x, y] = [(col + 0.5 + Math.sin(row * 7 + col * 3) * 0.35) * (WIDTH / 44), (row + 0.5 + Math.cos(row * 5 + col * 11) * 0.35) * (HEIGHT / 24)];
      const [bx, by] = fieldAt(found, x, y);
      const size = Math.hypot(bx, by);
      grains.push([x, y, bx / size, by / size, clamp((Math.log10(size) + 5.4) / 2.2, 0.08, 1)]);
    }
    return { poles: found, lines: linesOf(found, WIDTH, HEIGHT), dust: grains };
  }, [key]);
  const [bx, by] = fieldAt(poles, s.compass.x, s.compass.y);
  const needle = (Math.atan2(by, bx) * 180) / Math.PI;
  const pull = s.topic === "two" ? pullBetween(...s.magnets) : null;
  const state = !pull ? null : pull.strength < 1.2e-5 ? "weak" : pull.force > 0 ? "attract" : "repel";
  const point = (kind, p) => {
    if (kind === "down") {
      const near = Math.hypot(p.x - s.compass.x, p.y - s.compass.y) < 34 ? "compass" : magnets.findIndex((one) => overlap(one, { ...p, turn: 0 }) && Math.abs(p.x - one.x) < (one.turn % 2 ? THICK : HALF) + 12 && Math.abs(p.y - one.y) < (one.turn % 2 ? HALF : THICK) + 12);
      if (near === -1) return false;
      const from = near === "compass" ? s.compass : magnets[near];
      held.current = { what: near, dx: from.x - p.x, dy: from.y - p.y };
    } else if (kind === "move" && held.current) {
      const to = { x: p.x + held.current.dx, y: p.y + held.current.dy };
      if (held.current.what === "compass") act("compass", to); else act("drag", { n: held.current.what, ...to });
    }
    return undefined;
  };
  // How long the arrows are says how strong: on a scale that keeps both near and far visible.
  const size = pull ? clamp(18 + Math.log10(pull.strength / 1e-5) * 32, 14, 90) : 0;
  const [dx, dy] = pull ? (() => { const [a, b] = s.magnets; const far = Math.hypot(b.x - a.x, b.y - a.y); return [(b.x - a.x) / far, (b.y - a.y) / far]; })() : [0, 0];
  return (
    <>
      <Canvas width={WIDTH} height={HEIGHT} label={w("scene")} onPoint={tool.watching ? undefined : point}>
        {s.filings && dust.map(([x, y, a, b, dense], n) => <line key={n} x1={x - a * 7} y1={y - b * 7} x2={x + a * 7} y2={y + b * 7} stroke="#334155" strokeWidth="2" strokeLinecap="round" opacity={dense} />)}
        {s.lines && lines.map((points, n) => {
          const middle = points.slice(0, points.findIndex(([x, y]) => x < 0 || y < 0 || x > WIDTH || y > HEIGHT) >>> 0);
          const at = Math.floor(middle.length / 2);
          const [p, q] = [middle[at], middle[at + 1]];
          return <g key={n}><polyline points={points.filter((_, m) => m % 3 === 0 || m === points.length - 1).map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")} fill="none" stroke="#0891b2" strokeWidth="2" opacity=".75" />{q && middle.length > 12 && <path d="M7 0L-6 -6V6Z" fill="#0891b2" transform={`translate(${p[0]} ${p[1]}) rotate(${(Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI})`} />}</g>;
        })}
        {magnets.map((one, n) => <Handle key={n} x={one.x} y={one.y} label={w("magnet", { n: n + 1 })} onKey={tool.watching ? undefined : (a, b) => act("drag", { n, x: one.x + a * 10, y: one.y + b * 10 })} onPress={tool.watching ? undefined : () => act(`turn${n + 1}`)}><Bar turn={one.turn} /></Handle>)}
        {state && state !== "weak" && s.magnets.map((one, n) => { const way = (n ? -1 : 1) * (state === "attract" ? 1 : -1); const [x, y] = [one.x, one.y - (one.turn % 2 ? HALF : THICK) - 20]; return <Arrow key={n} x1={x - dx * way * size * 0.5} y1={y - dy * way * size * 0.5} x2={x + dx * way * size * 0.5} y2={y + dy * way * size * 0.5} color={state === "attract" ? "#15803d" : "#c2410c"} width={8} head={18} />; })}
        <Handle x={s.compass.x} y={s.compass.y} label={w("compass")} onKey={tool.watching ? undefined : (a, b) => act("compass", { x: s.compass.x + a * 10, y: s.compass.y + b * 10 })}>
          <circle r="28" fill="#fff" stroke="#a16207" strokeWidth="5" /><g transform={`rotate(${needle})`}><path d="M21 0L0 -7V7Z" fill="#dc2626" /><path d="M-21 0L0 -7V7Z" fill="#94a3b8" /></g><circle r="3" fill="#1e293b" />
        </Handle>
      </Canvas>
      <p className="lab-sc-say" role="status">{state ? <><b>{w(state)}</b><span>{w(`${state}Text`)}</span></> : <span>{w("oneText")}</span>}</p>
    </>
  );
}

const pictures = {
  nail: <path d="M-26 -5h6v-7h6v7h38l8 5l-8 5h-38v7h-6v-7h-6z" fill="#94a3b8" stroke="#475569" strokeWidth="2" />,
  clip: <path d="M-18 8h30a10 10 0 0 0 0 -20h-34a7 7 0 0 0 0 14h30" fill="none" stroke="#64748b" strokeWidth="4" strokeLinecap="round" />,
  nickel: <><circle r="16" fill="#cbd5e1" stroke="#64748b" strokeWidth="2" /><circle cx="-5" cy="-6" r="5" fill="#fff" /></>,
  copper: <path d="M-26 12C-26 -20 -10 -20 -10 6S4 -20 4 6S20 -20 20 12" fill="none" stroke="#c2703d" strokeWidth="5" strokeLinecap="round" />,
  can: <><rect x="-13" y="-20" width="26" height="40" rx="5" fill="#e2e8f0" stroke="#64748b" strokeWidth="2" /><rect x="-13" y="-8" width="26" height="16" fill="#22c55e" /></>,
  wood: <><ellipse cx="-16" rx="13" ry="9" fill="#d6a76a" stroke="#92683a" strokeWidth="2" /><rect x="-4" y="-3.5" width="32" height="7" rx="3" fill="#d6a76a" stroke="#92683a" strokeWidth="2" /></>,
  brick: <><rect x="-22" y="-8" width="44" height="22" rx="2" fill="#facc15" stroke="#a16207" strokeWidth="2" /><path d="M-16 -8v-7h10v7M6 -8v-7h10v7" fill="#facc15" stroke="#a16207" strokeWidth="2" /></>,
  glass: <path d="M-15 -20H15L10 20H-10Z" fill="#dff3fb" stroke="#38a3c7" strokeWidth="2.5" />,
};
function Materials({ s, act, tool }) {
  const { w } = tool;
  const pulled = s.tried.filter((id) => materials[id]);
  const left = s.tried.filter((id) => !materials[id]);
  return (
    <>
      <Canvas width={WIDTH} height={HEIGHT} label={w("bench")}>
        <rect x="16" y="16" width="340" height="206" rx="18" fill="#f0fdf4" stroke="#86efac" strokeWidth="2" /><rect x="384" y="16" width="340" height="206" rx="18" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
        <T x="186" y="46" color="#166534">{w("pulled")}</T><T x="554" y="46">{w("notPulled")}</T>
        <g transform="translate(186 90)"><Bar turn={0} /></g>
        <rect x="16" y="246" width="708" height="140" rx="18" fill="#fffbeb" />
        {ids.map((id, n) => {
          const [a, b] = [pulled.indexOf(id), left.indexOf(id)];
          const [x, y] = a >= 0 ? [76 + a * 110, 138] : b >= 0 ? [434 + (b % 3) * 120, 96 + Math.floor(b / 3) * 74] : [62 + n * 88, 300];
          return (
            <g key={id} style={{ transform: `translate(${x}px, ${y}px)`, transition: "transform .7s cubic-bezier(.3,.8,.3,1)" }}>
              <Spot label={w(id)} onPress={tool.watching || s.tried.includes(id) ? null : () => act("try", id)}><rect x="-43" y="-34" width="86" height="92" rx="12" fill="transparent" />{pictures[id]}
                {w(id).split(" ").map((part, line) => <T key={part} y={38 + line * 15} size="s" className={s.tried.includes(id) ? "" : "lab-sc-wide"}>{part}</T>)}</Spot>
            </g>
          );
        })}
      </Canvas>
      <p className="lab-sc-say" role="status"><span>{w(s.tried.length === ids.length ? "allText" : "try")}</span></p>
    </>
  );
}

export default function Magnet() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  return (
    <Lab tool={tool} without={["try"]} hint={s.topic === "materials" ? null : w("hint")} note={w(s.topic === "materials" ? "allText" : "note")}>
      {s.topic === "materials" ? <Materials s={s} act={act} tool={tool} /> : <Field s={s} act={act} tool={tool} />}
    </Lab>
  );
}
