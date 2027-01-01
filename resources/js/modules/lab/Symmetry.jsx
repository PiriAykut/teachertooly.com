/* eslint-disable react-refresh/only-export-components */
import "./studioarts.css";
import { useMemo, useRef, useState } from "react";
import { PiEraserBold, PiPlayBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import { goodTravel, partOf, stay, travel, travelling } from "./artsTime";
import { flag, oneOf, range, settings } from "./science.logic";
import { Lab, useRedraw } from "./scienceParts";
import { axesOf, axisAngles, copiesOf, countOf, HIGH, LIMITS, pathOf, samples, tidy, WIDE } from "./symmetry.logic";

const words = {
  kind: ["Simetri", "Symmetry"], v: ["Dikey Eksen", "Vertical Axis"], h: ["Yatay Eksen", "Horizontal Axis"], both: ["İki Eksen", "Two Axes"], turn: ["Dönme (Mandala)", "Rotation (Mandala)"], folds: ["Tekrar Sayısı", "Number Of Repeats"], mirror: ["Aynalı", "Mirrored"],
  color: ["Renk", "Colour"], width: ["Kalınlık", "Thickness"], axes: ["Eksenleri Göster", "Show The Axes"], dark: ["Koyu Zemin", "Dark Background"], sample: ["Örnek Çizim", "Sample Drawing"], mandala: ["Mandala", "Mandala"], snow: ["Kar Tanesi", "Snowflake"], butterfly: ["Kelebek", "Butterfly"], own: ["Kendi Çizimim", "My Own Drawing"],
  play: ["Çizimi Canlandır", "Replay The Drawing"], clear: ["Temizle", "Clear"], clearAsk: ["Bütün çizgiler silinsin mi?", "Erase all lines?"],
  c0: ["Kırmızı", "Red"], c1: ["Turuncu", "Orange"], c2: ["Sarı", "Yellow"], c3: ["Yeşil", "Green"], c4: ["Gök Mavisi", "Sky Blue"], c5: ["Mavi", "Blue"], c6: ["Mor", "Purple"], c7: ["Lacivert", "Navy"], c8: ["Beyaz", "White"],
  say: ["{n} simetri ekseni", "{n} lines of symmetry"], sayOne: ["1 simetri ekseni", "1 line of symmetry"], saySpin: ["Yalnızca dönme simetrisi", "Rotational symmetry only"], sayText: ["Çizim eksen boyunca katlansa iki yarısı üst üste gelir.", "Fold the drawing along an axis and the two halves match."], turnText: ["Desen {deg}° dönünce kendisiyle çakışır.", "Turned by {deg}°, the pattern falls onto itself."],
  board: ["Simetrili çizim tahtası", "Drawing board with symmetry"], full: ["Tahta doldu. Yeni çizgi için geri alın veya temizleyin.", "The board is full. Undo or clear to draw more."],
  hint: ["Parmağınızla veya kalemle çizin; çizginin kopyaları aynı anda oluşur. Çizimden sonra tekrar sayısını değiştirip ne olduğuna bakın.", "Draw with a finger or pen; the copies appear at once. Then change the number of repeats and see what happens."],
  note: ["Eksen sayısı çizim aracının kuralıdır. Ek olarak simetrik bir şekil çizerseniz desenin gerçekte daha çok ekseni olabilir; örneğin ortaya çizilen tam bir çemberin sonsuz ekseni vardır.", "The number of axes is that of the drawing rule. If you draw something symmetrical in itself, the pattern may have more: a full circle round the middle has endlessly many."],
};
const colors = ["#dc2626", "#f97316", "#eab308", "#16a34a", "#06b6d4", "#2563eb", "#9333ea", "#1e293b", "#ffffff"];
const EACH = 0.35;
const fields = settings({ kind: oneOf("v", "h", "both", "turn"), folds: range(2, 20), mirror: flag, color: range(0, 8), width: range(2, 20), axes: flag, dark: flag });
const goodStroke = (one) => Number.isInteger(one.c) && one.c >= 0 && one.c < colors.length && Number.isInteger(one.w) && one.w > 0 && one.w <= 20 && Array.isArray(one.p) && one.p.length >= 2 && one.p.length % 2 === 0 && one.p.length <= LIMITS.points * 2 && one.p.every((v) => Number.isInteger(v) && Math.abs(v) <= 400);
const sampleOf = (s) => Object.keys(samples).find((id) => samples[id].strokes === s.strokes || JSON.stringify(samples[id].strokes) === JSON.stringify(s.strokes)) ?? "";
const seconds = (s) => Math.max(1, s.strokes.length * EACH);
export const def = {
  id: "symmetry",
  words,
  initial: () => ({ ...samples.mandala, color: 5, width: 6, axes: true, ...stay({ way: 1 }, 1) }),
  check: (s) => (fields.check(s) && [s.folds, s.color, s.width].every(Number.isInteger) && Array.isArray(s.strokes) && s.strokes.length <= LIMITS.strokes && s.strokes.every(goodStroke) && countOf(s.strokes) <= LIMITS.all && goodTravel(s) ? s : null),
  reduce(s, action, value) {
    switch (action) {
      case "stroke": {
        if (!Array.isArray(value) || !value.length || !value.every((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)) || s.strokes.length >= LIMITS.strokes) return s;
        const strokes = [...s.strokes, { c: s.color, w: s.width, p: tidy(value) }];
        return countOf(strokes) <= LIMITS.all ? stay({ ...s, strokes }, 1) : s;
      }
      case "play": return s.strokes.length ? travel(s, 1, serverNow(), seconds(s), 0) : s;
      case "clear": return s.strokes.length ? stay({ ...s, strokes: [] }, 1) : s;
      case "sample": return Object.hasOwn(samples, value) ? stay({ ...s, ...samples[value] }, 1) : s;
      default: {
        const next = fields.put(s, action, typeof value === "number" ? Math.round(value) : value);
        // White shows on a dark board only, navy on a light one.
        return next !== s && action === "dark" && ((value && s.color === 7) || (!value && s.color === 8)) ? { ...next, color: value ? 8 : 7 } : next;
      }
    }
  },
  controls(s, w) {
    const now = sampleOf(s);
    return [
      { id: "play", type: "button", label: w("play"), icon: PiPlayBold, main: true, disabled: !s.strokes.length },
      { id: "clear", type: "button", label: w("clear"), icon: PiEraserBold, disabled: !s.strokes.length },
      ...fields.controls(s, w, ["kind", s.kind === "turn" && "mirror"]),
      { id: "sample", type: "choice", label: w("sample"), value: now, options: [...Object.keys(samples).map((id) => ({ id, label: w(id) })), ...(now ? [] : [{ id: "", label: w("own") }])] },
      ...fields.controls(s, w, ["axes", "dark"]),
      { id: "color", type: "choice", label: w("color"), value: s.color, options: colors.map((_, id) => ({ id, label: w(`c${id}`) })) },
      ...fields.controls(s, w, [s.kind === "turn" && "folds", "width"]),
    ];
  },
};

export default function Symmetry() {
  const tool = useTool(def);
  const { state: s, act, w, watching } = tool;
  const now = serverNow();
  const moving = travelling(s, now, seconds(s));
  useRedraw(moving);
  const done = partOf(s, now, seconds(s)) * s.strokes.length;
  // The line under the finger is kept here until it is finished.
  const points = useRef(null);
  const [live, setLive] = useState(null);
  const copies = useMemo(() => copiesOf({ kind: s.kind, folds: s.folds, mirror: s.mirror }), [s.kind, s.folds, s.mirror]);
  const paths = useMemo(() => s.strokes.map((one) => pathOf(one.p)), [s.strokes]);
  const draw = (kind, p) => {
    const at = [p.x - WIDE / 2, p.y - HIGH / 2];
    if (kind === "down") points.current = [at];
    else if (kind === "move") { const last = points.current.at(-1); if (Math.hypot(at[0] - last[0], at[1] - last[1]) > 2.5 && points.current.length < 3000) points.current.push(at); } else { act("stroke", points.current); points.current = null; setLive(null); return; }
    setLive(pathOf(points.current.flat().map((v) => Math.round(v * 10) / 10)));
  };
  const axes = axesOf(s);
  const full = s.strokes.length >= LIMITS.strokes || countOf(s.strokes) >= LIMITS.all - LIMITS.points;
  const far = Math.hypot(WIDE, HIGH) / 2;
  return (
    <Lab tool={tool} more={["axes", "dark"]} without={["color"]} hint={full ? null : w("hint")} note={w("note")}
      top={<div className="lab-ar-paints" role="group" aria-label={w("color")}>{colors.map((color, n) => (n === 7 && s.dark) || (n === 8 && !s.dark) ? null : <button key={color} type="button" aria-label={w(`c${n}`)} title={w(`c${n}`)} aria-pressed={s.color === n} style={{ "--paint": color }} onClick={() => act("color", n)} />)}{full && <p className="tool-error">{w("full")}</p>}</div>}>
      <p className="lab-sc-say" role="status"><b>{axes === 0 ? w("saySpin") : axes === 1 ? w("sayOne") : w("say", { n: axes })}</b><span>{s.kind === "turn" ? w("turnText", { deg: new Intl.NumberFormat(tool.locale, { maximumFractionDigits: 1 }).format(360 / s.folds) }) : w("sayText")}</span></p>
      <Canvas width={WIDE} height={HIGH} label={w("board")} onPoint={watching ? undefined : draw} style={{ background: s.dark ? "#0f172a" : "#fffefb", cursor: watching ? undefined : "crosshair" }}>
        <defs><clipPath id="lab-ar-sheet"><rect x={-WIDE / 2} y={-HIGH / 2} width={WIDE} height={HIGH} rx="14" /></clipPath></defs>
        <g transform={`translate(${WIDE / 2} ${HIGH / 2})`} clipPath="url(#lab-ar-sheet)" fill="none" strokeLinecap="round" strokeLinejoin="round">
          {s.axes && axisAngles(s).map((deg) => <line key={deg} y1={-far} y2={s.kind === "turn" && !s.mirror ? 0 : far} transform={`rotate(${deg})`} stroke={s.dark ? "#475569" : "#cbd5e1"} strokeWidth="1.5" strokeDasharray="7 7" />)}
          {copies.map((copy) => (
            <g key={copy} transform={copy || undefined}>
              {s.strokes.map((one, n) => (n < done || done >= s.strokes.length) && <path key={n} d={paths[n]} stroke={colors[one.c]} strokeWidth={one.w} {...(moving && done - n < 1 ? { pathLength: 1, strokeDasharray: `${Math.max(0.001, done - n)} 2` } : {})} />)}
              {live && <path d={live} stroke={colors[s.color]} strokeWidth={s.width} />}
            </g>
          ))}
        </g>
      </Canvas>
    </Lab>
  );
}
