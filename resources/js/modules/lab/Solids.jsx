/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./visual.css";
import { useEffect, useRef, useState } from "react";
import { PiArrowsClockwiseBold } from "react-icons/pi";
import { Canvas, Controls, Handle, stillness, Stage, useFrame } from "../kit/ui";
import useTool from "../kit/useTool";
import { serverNow } from "../../pair";
import { Palette } from "./visual/parts";
import { counts, look, normal, rootView, shape, sizesOf, SOLIDS, sums, unfold } from "./visual/solid";
import { clamp, isInt, isNum, round } from "./visual/sound";

const words = {
  solid: ["Cisim", "Solid"], cube: ["Küp", "Cube"], box: ["Dikdörtgenler Prizması", "Cuboid"], prism: ["Prizma", "Prism"], pyramid: ["Piramit", "Pyramid"], cylinder: ["Silindir", "Cylinder"], cone: ["Koni", "Cone"], sphere: ["Küre", "Sphere"],
  base3: ["Üçgen {s}", "Triangular {s}"], base4: ["Kare {s}", "Square {s}"], base5: ["Beşgen {s}", "Pentagonal {s}"], base6: ["Altıgen {s}", "Hexagonal {s}"], base7: ["Yedigen {s}", "Heptagonal {s}"], base8: ["Sekizgen {s}", "Octagonal {s}"],
  n: ["Tabanın Kenar Sayısı", "Sides Of Base"], a: ["Ayrıt a (cm)", "Edge a (cm)"], b: ["Ayrıt b (cm)", "Edge b (cm)"], h: ["Yükseklik h (cm)", "Height h (cm)"], r: ["Yarıçap r (cm)", "Radius r (cm)"],
  open: ["Açınım (%)", "Unfold (%)"], unfold: ["Açınımını Göster", "Show Net"], fold: ["Kapat", "Fold Up"], spin: ["Kendiliğinden Dönsün", "Keep Turning"], mark: ["İşaretle", "Number"], none: ["Yok", "None"], faces: ["Yüzler", "Faces"], edges: ["Ayrıtlar", "Edges"], corners: ["Köşeler", "Corners"],
  see: ["Saydam", "See-Through"], answers: ["Sayıları Göster", "Show Counts"], sums: ["Hesapları Göster", "Show Calculations"], front: ["Başa Döndür", "Turn Back"],
  face: ["Yüz", "Faces"], edge: ["Ayrıt", "Edges"], corner: ["Köşe", "Corners"], curved: ["{n} eğri", "{n} curved"], volume: ["Hacim", "Volume"], surface: ["Yüzey Alanı", "Surface Area"],
  drawing: ["{name}. Döndürmek için ok tuşlarını kullanın.", "{name}. Turn it with the arrow keys."], hint: ["Döndürmek için cismi sürükleyin. Ayrıtlar santimetredir.", "Drag the solid to turn it. Edges are in centimetres."],
  noNet: ["Kürenin yüzeyi eğridir: düz bir kâğıda açılamaz.", "The surface of a sphere is curved: it has no net."], roundNote: ["Silindir ve konide eğri yüzey ve eğri ayrıt ayrıca belirtilmiştir; koninin tepesi köşe sayılmıştır.", "Curved faces and edges are told apart; the tip of the cone counts as a corner."],
  euler: ["Yüz + Köşe − Ayrıt = {f} + {c} − {e} = 2", "Faces + Corners − Edges = {f} + {c} − {e} = 2"], ta: ["T: taban alanı", "B: area of the base"], slant: ["y: yan yüz yüksekliği = {v} cm", "s: slant height = {v} cm"], slantCone: ["y: ana doğru = {v} cm", "s: slant height = {v} cm"],
};
const FRONT = { yaw: -32, pitch: 22 };
const initial = () => ({ solid: "box", n: 6, a: 6, b: 4, h: 5, r: 3, ...FRONT, open: 0, mark: "none", see: true, answers: true, sums: true, spin: null });
const clean = (v) => round(((v + 540) % 360) - 180, 1);

export const def = {
  id: "solids",
  words,
  initial,
  check: (s) => (SOLIDS.includes(s.solid) && isInt(s.n, 3, 8) && ["a", "b", "h", "r"].every((k) => isNum(s[k], 1, 12)) && isNum(s.yaw, -180, 180) && isNum(s.pitch, -90, 90) && isNum(s.open, 0, 100) && ["none", "faces", "edges", "corners"].includes(s.mark) && [s.see, s.answers, s.sums].every((v) => typeof v === "boolean") && (s.spin === null || isNum(s.spin, 0, 1e14)) ? s : null),
  reduce(s, action, value) {
    const still = () => ({ yaw: turned(s, serverNow()), spin: null });
    switch (action) {
      case "solid": return SOLIDS.includes(value) ? { ...s, solid: value, open: 0, mark: "none" } : s;
      case "n": return { ...s, n: clamp(Math.round(value), 3, 8) };
      case "a": case "b": case "h": case "r": return isNum(value) ? { ...s, [action]: clamp(value, 1, 12) } : s;
      case "turn": return isNum(value?.yaw) && isNum(value?.pitch) ? { ...s, spin: null, yaw: clean(value.yaw), pitch: round(clamp(value.pitch, -90, 90)) } : s;
      case "front": return { ...s, ...FRONT, spin: null };
      case "open": return isNum(value) && s.solid !== "sphere" ? { ...s, ...still(), open: clamp(value, 0, 100) } : s;
      case "net": return s.solid === "sphere" ? s : { ...s, ...still(), open: s.open > 50 ? 0 : 100 };
      case "spin": return value ? { ...s, spin: s.spin ?? serverNow(), open: 0 } : { ...s, ...still() };
      case "mark": return { ...s, mark: value };
      case "see": case "answers": case "sums": return { ...s, [action]: value };
      default: return s;
    }
  },
  controls: (s, w) => [
    { id: "solid", type: "choice", label: w("solid"), value: s.solid, options: SOLIDS.map((id) => ({ id, label: w(id) })) },
    ...sizesOf(s.solid).map((id) => ({ id, type: "step", label: w(id), value: s[id], min: id === "n" ? 3 : 1, max: id === "n" ? 8 : 12 })),
    { id: "net", type: "button", label: w(s.open > 50 ? "fold" : "unfold"), main: true, disabled: s.solid === "sphere" },
    { id: "open", type: "step", label: w("open"), value: s.open, min: 0, max: 100, step: 10 },
    !isRound(s) && { id: "mark", type: "choice", label: w("mark"), value: s.mark, options: ["none", "faces", "edges", "corners"].map((id) => ({ id, label: w(id) })) },
    { id: "see", type: "toggle", label: w("see"), value: s.see },
    { id: "spin", type: "toggle", label: w("spin"), value: s.spin !== null },
    { id: "answers", type: "toggle", label: w("answers"), value: s.answers },
    { id: "sums", type: "toggle", label: w("sums"), value: s.sums },
    { id: "front", type: "button", label: w("front"), icon: PiArrowsClockwiseBold },
  ],
};
const isRound = (s) => ["cylinder", "cone", "sphere"].includes(s.solid);
const turned = (s, now) => (s.spin === null ? s.yaw : clean(s.yaw + ((now - s.spin) / 1000) * 20));

const W = 620;
const H = 330;
const tone = (shade, hue) => `hsl(${hue} ${hue === 42 ? 92 : 62}% ${Math.round(52 + shade * 30)}%)`;

function Body({ s, open, yaw }) {
  if (s.solid === "sphere") {
    const R = 128;
    const belt = (height) => { const r = Math.sqrt(1 - height * height) * R; const tip = Math.sin((s.pitch * Math.PI) / 180); return { r, flat: Math.abs(r * tip), y: -height * R * Math.cos((s.pitch * Math.PI) / 180), front: tip >= 0 ? 0 : 1 }; };
    return (
      <g transform={`translate(${W / 2} ${H / 2})`}>
        <defs><radialGradient id="lab-ball" cx="38%" cy="32%" r="72%"><stop offset="0%" stopColor={tone(1.2, 214)} /><stop offset="100%" stopColor={tone(0.05, 214)} /></radialGradient></defs>
        <circle r={R} fill="url(#lab-ball)" stroke="#1e3a8a" strokeWidth="2.5" />
        {[-0.6, 0, 0.6].map((height) => { const { r, flat, y, front } = belt(height); return <g key={height} fill="none" stroke="#1e3a8a" strokeWidth={height ? 1.2 : 2.2}><path d={`M${-r},${y}A${r},${Math.max(0.1, flat)} 0 0 ${front} ${r},${y}`} /><path d={`M${-r},${y}A${r},${Math.max(0.1, flat)} 0 0 ${1 - front} ${r},${y}`} strokeDasharray="5 5" opacity="0.55" /></g>; })}
        <line x1="0" y1="0" x2={R} y2="0" stroke="#0f172a" strokeWidth="2.5" /><circle r="4.5" fill="#0f172a" /><text x={R / 2} y="-9" fontSize="20" textAnchor="middle">r</text>
      </g>
    );
  }
  const model = shape(s);
  const part = open / 100;
  const goal = rootView(model);
  const ease = part * part * (3 - 2 * part);
  const way = ((goal.yaw - yaw + 540) % 360) - 180;
  const [ny, np] = [yaw + way * ease, s.pitch + (goal.pitch - s.pitch) * ease];
  const space = unfold(model, part).map((face) => face.map((p) => look(p, ny, np)));
  const all = space.flat();
  const box = [0, 1].map((k) => [Math.min(...all.map((p) => p[k])), Math.max(...all.map((p) => p[k]))]);
  // Closed, the size does not jump about as it turns.
  const reach = Math.max(...model.points.map((p) => Math.hypot(...p))) * 1.8;
  const zoom = Math.min((W - 60) / Math.max(box[0][1] - box[0][0], (1 - ease) * reach), (H - 44) / Math.max(box[1][1] - box[1][0], (1 - ease) * reach));
  const [mx, my] = box.map(([from, to]) => ((from + to) / 2));
  const at = ([x, y]) => [W / 2 + (x - mx) * zoom, H / 2 - (y - my) * zoom];
  const faces = space.map((points, f) => {
    const n = normal(points);
    return { f, points, n, kind: model.faces[f].kind, front: n[2] > 1e-6, deep: points.reduce((sum, p) => sum + p[2], 0) / points.length };
  }).sort((a, b) => a.deep - b.deep);
  const smooth = (f, k) => {
    // Lines between the strips of a round side are not edges.
    if (!model.round || model.faces[f].kind !== "side") return false;
    const ends = [model.faces[f].at[k], model.faces[f].at[(k + 1) % model.faces[f].at.length]];
    return !(ends.every((c) => c < 48) || ends.every((c) => c >= 48)) || (s.solid === "cone" && ends.includes(48));
  };
  // On a closed round body the outline is drawn where its side turns away from us.
  const outline = (f, k) => {
    if (!model.round || !smooth(f, k)) return false;
    const other = s.solid === "cone" ? (k === 1 ? (f + 1) % 48 : (f + 47) % 48) : (k === 1 ? (f + 1) % 48 : (f + 47) % 48);
    const torn = part > 0.001 && !(model.tree[f] === other || model.tree[other] === f);
    return torn || (normal(space[f])[2] > 1e-6) !== (normal(space[other])[2] > 1e-6);
  };
  const line = (p, q, extra) => { const [a, b] = [at(p), at(q)]; return <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} strokeLinecap="round" {...extra} />; };
  const draw = ({ f, points, n, kind, front }, pass) => {
    const closed = part < 0.001;
    if (closed && (pass === "back") === front) return null;
    const shade = clamp(0.25 + 0.75 * Math.abs(n[0] * -0.35 + n[1] * 0.55 + n[2] * 0.76), 0, 1);
    const hidden = closed && !front;
    return (
      <g key={`${f}${pass}`}>
        {!(hidden && !s.see) && <polygon points={points.map((p) => at(p).join(",")).join(" ")} fill={tone(front ? shade : shade * 0.55, kind === "base" ? 42 : 214)} fillOpacity={closed ? (s.see ? (front ? 0.5 : 0.35) : 1) : front || !s.see ? 0.95 : 0.9} stroke={model.round ? tone(front ? shade : shade * 0.55, kind === "base" ? 42 : 214) : "none"} strokeOpacity={closed && s.see ? 0 : 1} strokeWidth="0.8" />}
        {!(hidden && !s.see) && points.map((p, k) => {
          if (smooth(f, k) && !outline(f, k)) return null;
          return <g key={k}>{line(p, points[(k + 1) % points.length], hidden ? { stroke: "#1e3a8a", strokeWidth: 1.6, strokeDasharray: "6 6", strokeOpacity: 0.7 } : { stroke: "#172554", strokeWidth: 2.6 })}</g>;
        })}
      </g>
    );
  };
  const badge = (key, p, text, back) => { const [x, y] = at(p); return <g key={key} opacity={back ? 0.6 : 1}><circle cx={x} cy={y} r="13" fill={back ? "#fff" : "#172554"} stroke="#172554" strokeWidth="2" /><text x={x} y={y + 5.5} textAnchor="middle" fontSize="15" style={{ fill: back ? "#172554" : "#fff" }}>{text}</text></g>; };
  const middle = (points) => points.reduce((sum, p) => [sum[0] + p[0] / points.length, sum[1] + p[1] / points.length, sum[2] + p[2] / points.length], [0, 0, 0]);
  const marks = [];
  if (!model.round && s.mark === "faces") faces.forEach((face) => marks.push(badge(face.f, middle(face.points), face.f + 1, part < 0.001 && !face.front)));
  if (!model.round && part < 0.001 && (s.mark === "edges" || s.mark === "corners")) {
    const seen = new Map();
    faces.forEach((face) => face.points.forEach((p, k) => {
      const [c, d] = [model.faces[face.f].at[k], model.faces[face.f].at[(k + 1) % face.points.length]];
      const key = s.mark === "corners" ? `${c}` : [c, d].sort((x, y) => x - y).join("-");
      const old = seen.get(key);
      seen.set(key, { p: s.mark === "corners" ? p : middle([p, face.points[(k + 1) % face.points.length]]), front: old?.front || face.front });
    }));
    [...seen.entries()].sort(([x], [y]) => x.localeCompare(y, "en", { numeric: true })).forEach(([key, { p, front }], k) => marks.push(badge(key, p, k + 1, !front)));
  }
  return <g strokeLinejoin="round">{part < 0.001 && faces.map((face) => draw(face, "back"))}{faces.map((face) => draw(face, "front"))}{marks}</g>;
}

const formulas = {
  cube: ["V = a³", "A = 6a²"], box: ["V = a · b · h", "A = 2(ab + ah + bh)"], prism: ["V = T · h", "A = 2T + n · a · h"], pyramid: ["V = T · h ÷ 3", "A = T + n · a · y ÷ 2"],
  cylinder: ["V = πr²h", "A = 2πr(r + h)"], cone: ["V = πr²h ÷ 3", "A = πr(r + y)"], sphere: ["V = 4πr³ ÷ 3", "A = 4πr²"],
};
const icons = {
  cube: <path d="M4,8L12,4L20,8V17L12,21L4,17ZM4,8L12,12L20,8M12,12V21" />, box: <path d="M2.5,10L7,6.5H21.5V14.5L17,18H2.5ZM2.5,10H17V18M17,10L21.5,6.5" />, prism: <path d="M8,4.5L3,8.5L5,19L14,20.5L21,16L19,6ZM8,4.5L3,8.5L12.5,10.5L19,6ZM12.5,10.5L14,20.5" />, pyramid: <path d="M12,3L3,17L10.5,21L21,16ZM12,3L10.5,21" />,
  cylinder: <path d="M5,6A7,2.8 0 0 1 19,6A7,2.8 0 0 1 5,6V18A7,2.8 0 0 0 19,18V6" />, cone: <path d="M12,3L5,18A7,2.8 0 0 0 19,18ZM5,18A7,2.8 0 0 1 19,18" />, sphere: <path d="M3.5,12A8.5,8.5 0 1 1 20.5,12A8.5,8.5 0 1 1 3.5,12A8.5,3 0 0 0 20.5,12" />,
};
const Icons = Object.fromEntries(SOLIDS.map((id) => [id, function Icon(props) { return <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" {...props}>{icons[id]}</svg>; }]));

export default function Solids() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const held = useRef(null);
  const [, redraw] = useState(0);
  const spinning = s.spin !== null && !stillness();
  useFrame(spinning, () => redraw((n) => n + 1));
  // The net opens before the eyes of the class; what is kept is only where it ends.
  const [open, setOpen] = useState(s.open);
  useEffect(() => {
    if (stillness()) { setOpen(s.open); return undefined; }
    let frame;
    const go = () => {
      let done = false;
      setOpen((old) => { const gap = s.open - old; done = Math.abs(gap) < 0.6; return done ? s.open : old + Math.sign(gap) * Math.max(0.5, Math.min(1.7, Math.abs(gap) * 0.09)); });
      frame = requestAnimationFrame(() => { if (!done) go(); });
    };
    go();
    return () => cancelAnimationFrame(frame);
  }, [s.open]);
  const number = new Intl.NumberFormat(tool.locale, { maximumFractionDigits: 2 });
  const yaw = spinning ? turned(s, serverNow()) : s.yaw;
  const count = counts(s);
  const sum = sums(s);
  const name = s.solid === "prism" || s.solid === "pyramid" ? w(`base${s.n}`, { s: w(s.solid) }) : w(s.solid);
  const [volume, surface] = formulas[s.solid].map((text) => (tool.lang === "tr" ? text : text.replace(/T/g, "B").replace(/y/g, "s")));
  const point = (kind, at) => {
    if (kind === "down") held.current = { at, yaw, pitch: s.pitch };
    else if (held.current && kind === "move") act("turn", { yaw: held.current.yaw + (at.x - held.current.at.x) * 0.55, pitch: held.current.pitch + (at.y - held.current.at.y) * 0.45 });
    else held.current = null;
  };
  const tile = (key, n, curved) => <div><dt>{w(key)}</dt><dd>{s.answers ? <>{n}{curved ? <small> ({w("curved", { n: curved })})</small> : null}</> : "?"}</dd></div>;
  const shown = { ...s };
  return (
    <Stage tool={tool} controls={["solid", "n", "a", "b", "h", "r", "net", "open"]}>
      {!tool.watching && <Palette label={w("solid")} value={s.solid} onChange={(id) => act("solid", id)} options={SOLIDS.map((id) => ({ id, label: w(id), Icon: Icons[id] }))} />}
      <p className="lab-title">{name}</p>
      <Canvas width={W} height={H} label={name} onPoint={tool.watching ? undefined : point} style={{ cursor: tool.watching ? undefined : "grab" }}>
        {!tool.watching && <Handle x={W / 2} y={H / 2} label={w("drawing", { name })} onKey={(dx, dy) => act("turn", { yaw: yaw + dx * 10, pitch: s.pitch + dy * 10 })}><circle r="150" fill="none" stroke="transparent" /></Handle>}
        <Body s={shown} open={open} yaw={yaw} />
      </Canvas>
      <dl className="lab-facts">
        {tile("face", count.faces, count.curvedFaces)}{tile("edge", count.edges, count.curvedEdges)}{tile("corner", count.corners)}
        <div><dt>{w("volume")}</dt><dd>{s.sums ? <>{number.format(sum.volume)} <small>cm³</small></> : "?"}</dd></div>
        <div><dt>{w("surface")}</dt><dd>{s.sums ? <>{number.format(sum.surface)} <small>cm²</small></> : "?"}</dd></div>
      </dl>
      <p className="lab-soft lab-middle">
        {[volume, surface, ...(s.solid === "prism" || s.solid === "pyramid" ? [w("ta")] : []), ...(sum.slant && s.sums ? [w(s.solid === "cone" ? "slantCone" : "slant", { v: number.format(sum.slant) })] : []), ...(!isRound(s) && s.answers ? [w("euler", { f: count.faces, c: count.corners, e: count.edges })] : [])].map((text) => <span key={text}>{text}</span>)}
      </p>
      {s.solid === "sphere" && <p className="lab-soft lab-middle">{w("noNet")}</p>}
      {(s.solid === "cylinder" || s.solid === "cone") && <p className="lab-soft lab-middle">{w("roundNote")}</p>}
      {!tool.watching && <Controls tool={tool} only={["n", "a", "b", "h", "r", "net", "open"]} />}
      {!tool.watching && <p className="tool-hint">{w("hint")}</p>}
    </Stage>
  );
}
