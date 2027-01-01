/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { Fragment } from "react";
import { PiArrowCounterClockwiseBold, PiArrowRightBold, PiEyeBold, PiMinusBold, PiPlusBold } from "react-icons/pi";
import useTool from "../kit/useTool";
import { chem } from "./chem.logic";
import { Pic, Say, useIds } from "./chemParts";
import { list, MOST, pictures, stateOf, tally } from "./equations.logic";
import { oneOf, settings, within } from "./science.logic";
import { Lab, T } from "./scienceParts";

const words = {
  level: ["Düzey", "Level"], 1: ["Kolay", "Easy"], 2: ["Orta", "Medium"], 3: ["Zor", "Hard"], which: ["Tepkime", "Reaction"], next: ["Sonraki Tepkime", "Next Reaction"], answer: ["Çözümü Göster", "Show The Answer"], clear: ["Baştan", "From The Start"],
  open: ["Henüz Denk Değil", "Not Balanced Yet"], openText: ["{e} atomları eşit değil: solda {a}, sağda {b}.", "The {e} atoms are not equal: {a} on the left, {b} on the right."],
  double: ["Denk, Ama Sadeleşir", "Balanced, But Can Be Smaller"], doubleText: ["Bütün katsayıları aynı sayıya bölün; en küçük tam sayılar kalsın.", "Divide all coefficients by the same number to get the smallest whole ones."],
  done: ["Denkleşti!", "Balanced!"], doneText: ["Her elementin atom sayısı iki yanda eşit: atomlar yok olmaz, yalnızca yeniden dizilir.", "Both sides have the same atoms: atoms do not vanish, they only rearrange."],
  less: ["{f}: bir azalt", "{f}: one less"], more: ["{f}: bir artır", "{f}: one more"], many: ["{n} tane {f}", "{n} of {f}"], scale: ["{e}: solda {a}, sağda {b}", "{e}: {a} on the left, {b} on the right"],
  hint: ["Yalnızca öndeki katsayılar değişir; formüldeki küçük sayılara dokunulmaz.", "Change only the numbers in front; the small numbers in a formula are never touched."],
  note: ["Moleküller şematik çizilir. Metaller ve iyonik bileşikler (Al₂O₃, NaCl gibi) gerçekte tek tek molekül değil, kristal hâlindedir; burada formül birimi gösterilir. Glikozun (C₆H₁₂O₆) atomları yalnızca sayılmaları için dizilmiştir.", "Molecules are drawn schematically. Metals and ionic compounds (such as Al₂O₃ and NaCl) are crystals, not single molecules; a formula unit is shown. The atoms of glucose (C₆H₁₂O₆) are only lined up to be counted."],
};
const fields = settings({ which: oneOf(...list.map((one) => one.id)) });
const find = (s) => list.find((one) => one.id === s.which);
const fresh = (one) => ({ which: one.id, c: one.all.map(() => 1) });
const spot = (action) => /^c[0-3]$/.test(action) && Number(action[1]);
export const def = {
  id: "equations",
  words,
  initial: () => ({ which: "CH4+O2>CO2+H2O", c: [1, 1, 1, 2] }),
  check: (s) => (fields.check(s) && Array.isArray(s.c) && s.c.length === find(s).all.length && s.c.every((n) => Number.isInteger(n) && within(n, 1, MOST)) ? s : null),
  reduce(s, action, value) {
    const one = find(s);
    const at = spot(action);
    if (at !== false && at < s.c.length) { const n = Math.min(MOST, Math.max(1, Math.round(value))); return Number.isFinite(n) && n !== s.c[at] ? { ...s, c: s.c.with ? s.c.with(at, n) : s.c.map((old, k) => (k === at ? n : old)) } : s; }
    switch (action) {
      case "which": { const next = list.find((two) => two.id === value); return next && next !== one ? fresh(next) : s; }
      case "level": { const next = list.find((two) => two.level === value); return next && one.level !== value ? fresh(next) : s; }
      case "next": return fresh(list[(list.indexOf(one) + 1) % list.length]);
      case "answer": return { ...s, c: one.answer };
      case "clear": return s.c.some((n) => n !== 1) ? fresh(one) : s;
      default: return s;
    }
  },
  controls(s, w) {
    const one = find(s);
    const ended = stateOf(one, s.c) === "done";
    return [
      ...one.all.map((formula, n) => ({ id: `c${n}`, type: "step", label: chem(formula), value: s.c[n], min: 1, max: MOST, step: 1 })),
      { id: "next", type: "button", label: w("next"), icon: PiArrowRightBold, main: true }, { id: "answer", type: "button", label: w("answer"), icon: PiEyeBold, disabled: ended }, { id: "clear", type: "button", label: w("clear"), icon: PiArrowCounterClockwiseBold, disabled: s.c.every((n) => n === 1) },
      { id: "level", type: "choice", label: w("level"), value: one.level, options: [1, 2, 3].map((id) => ({ id, label: w(String(id)) })) },
      { id: "which", type: "choice", label: w("which"), value: s.which, options: list.filter((two) => two.level === one.level).map((two) => ({ id: two.id, label: chem(`${two.left.join(" + ")} → ${two.right.join(" + ")}`) })) },
    ];
  },
};
const looks = { H: ["#ffffff", "#94a3b8", 8], O: ["#f87171", "#b91c1c", 11], C: ["#64748b", "#1e293b", 11.5], N: ["#60a5fa", "#1d4ed8", 11.5], Cl: ["#4ade80", "#15803d", 12.5], Na: ["#a78bfa", "#6d28d9", 13], K: ["#c084fc", "#7e22ce", 14], Mg: ["#bef264", "#4d7c0f", 13], Al: ["#cbd5e1", "#64748b", 13], Zn: ["#a5b4cb", "#475569", 13], Fe: ["#fb923c", "#9a3412", 13] };
// So many of one kind, in rows, as large as there is room for.
function Crowd({ formula, n, label, id }) {
  const atoms = pictures[formula];
  const reach = (axis) => Math.max(...atoms.map((a) => Math.abs(a[axis]) + looks[a[0]][2])) * 2 + 5;
  const [wide, high] = [reach(1), reach(2)];
  let best = { k: 0 };
  for (let cols = 1; cols <= n; cols += 1) { const rows = Math.ceil(n / cols); const k = Math.min(1.45, 178 / (cols * wide), 142 / (rows * high)); if (k > best.k) best = { k, cols, rows }; }
  const { k, cols, rows } = best;
  return (
    <Pic width={190} height={150} label={label}>
      <rect width="190" height="150" rx="14" fill="#f4f8fd" />
      {Array.from({ length: n }, (_, m) => { const row = Math.floor(m / cols); const inRow = row === rows - 1 ? n - row * cols : cols; return <g key={m} className="lab-ch-pop" transform={`translate(${95 + (m % cols - (inRow - 1) / 2) * wide * k} ${75 + (row - (rows - 1) / 2) * high * k}) scale(${k})`}>{atoms.map(([e, x, y], q) => <circle key={q} cx={x} cy={y} r={looks[e][2]} fill={`url(#${id(e)})`} stroke={looks[e][1]} strokeWidth="1.3" />)}</g>; })}
    </Pic>
  );
}
function Scale({ e, a, b, label }) {
  const tilt = Math.max(-11, Math.min(11, (b - a) * 4));
  const same = a === b;
  const down = (side) => Math.sin((tilt * Math.PI) / 180) * 62 * side;
  return (
    <Pic width={210} height={112} label={label}>
      <rect width="210" height="112" rx="14" fill={same ? "#ecfdf3" : "#fff7ed"} />
      <path d="M105 34V96M78 99H132" stroke="#64748b" strokeWidth="6" strokeLinecap="round" />
      <g style={{ transition: "transform .5s", transform: `rotate(${tilt}deg)`, transformOrigin: "105px 34px" }}><path d="M43 34H167" stroke="#475569" strokeWidth="6" strokeLinecap="round" /></g>
      {[[-1, a], [1, b]].map(([side, count]) => <g key={side} style={{ transition: "transform .5s", transform: `translate(${105 + side * 62}px, ${34 + down(side)}px)` }}><path d="M0 0L-26 34H26Z" fill="none" stroke="#94a3b8" strokeWidth="2" /><path d="M-31 34H31q-5 15 -31 15T-31 34Z" fill={looks[e][0]} stroke={looks[e][1]} strokeWidth="2" /><T y="29" size="l">{count}</T></g>)}
      <circle cx="105" cy="34" r="15" fill={looks[e][0]} stroke={looks[e][1]} strokeWidth="2.500" /><T x="105" y="39" color={e === "C" ? "#fff" : "#0f172a"}>{e}</T>
      <T x="105" y="76" size="l" color={same ? "#15803d" : "#c2410c"} halo>{same ? "=" : "≠"}</T>
    </Pic>
  );
}

export default function Equations() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const id = useIds();
  const one = find(s);
  const counts = tally(one, s.c);
  const state = stateOf(one, s.c);
  const off = counts.find(([, a, b]) => a !== b);
  return (
    <Lab tool={tool} without={["c0", "c1", "c2", "c3"]} hint={w("hint")} note={w("note")}>
      <Say head={w(state)} tone={state === "done" ? "good" : undefined}>{w(`${state}Text`, off ? { e: off[0], a: off[1], b: off[2] } : undefined)}</Say>
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true"><defs>{Object.entries(looks).map(([e, [light, dark]]) => <radialGradient key={e} id={id(e)} cx=".35" cy=".3" r=".9"><stop offset="0" stopColor="#fff" /><stop offset=".45" stopColor={light} /><stop offset="1" stopColor={e === "H" ? "#dbe3ec" : dark} /></radialGradient>)}</defs></svg>
      <div className="lab-ch-sides" dir="ltr">
        {one.all.map((formula, n) => (
          <Fragment key={`${n}${formula}`}>
            {n > 0 && <b>{n === one.left.length ? <span style={state === "done" ? { color: "rgb(21 128 61)" } : undefined}>→</span> : "+"}</b>}
            <div className="lab-ch-kind">
              <Crowd formula={formula} n={s.c[n]} id={id} label={w("many", { n: s.c[n], f: chem(formula) })} />
              <strong><em>{s.c[n] > 1 ? s.c[n] : ""}</em>{chem(formula)}</strong>
              {!tool.watching && <span className="tool-control"><button type="button" aria-label={w("less", { f: chem(formula) })} disabled={s.c[n] <= 1} onClick={() => act(`c${n}`, s.c[n] - 1)}><PiMinusBold aria-hidden="true" /></button><button type="button" aria-label={w("more", { f: chem(formula) })} disabled={s.c[n] >= MOST} onClick={() => act(`c${n}`, s.c[n] + 1)}><PiPlusBold aria-hidden="true" /></button></span>}
            </div>
          </Fragment>
        ))}
      </div>
      <div className="lab-ch-scales">{counts.map(([e, a, b]) => <Scale key={e} e={e} a={a} b={b} label={w("scale", { e, a, b })} />)}</div>
    </Lab>
  );
}
