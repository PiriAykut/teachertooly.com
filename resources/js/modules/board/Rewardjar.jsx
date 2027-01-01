/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState } from "react";
import { PiArrowCounterClockwiseBold, PiConfettiDuotone, PiGiftDuotone, PiPlusBold, PiTrophyDuotone } from "react-icons/pi";
import { playEffect } from "../../utils/sounds";
import { Canvas, Stage, TextField } from "../kit/ui";
import useTool from "../kit/useTool";
import { isWhole, packJar, text } from "./logic";
import "./board.css";
import { pick } from "../../words";

const words = {
  add: ["Bir Tane Ekle", "Add One"], five: ["Beş Tane Ekle", "Add Five"], take: ["Birini Geri Al", "Take One Back"], goal: ["Hedef", "Goal"], kind: ["Ne Birikiyor?", "What Goes In?"], marble: ["Bilye", "Marbles"], star: ["Yıldız", "Stars"], heart: ["Kalp", "Hearts"],
  next: ["Yeni Kavanoz", "New Jar"], prize: ["Ödül", "Reward"], prizeHint: ["Örn. Bahçede bir ders", "E.g. A lesson outside"], left: ["Hedefe {n} kaldı", "{n} more to the goal"], full: ["Kavanoz Doldu!", "The Jar Is Full!"], earned: ["Sınıf birlikte başardı.", "The class did it together."],
  jars: ["Doldurulan Kavanoz", "Jars Filled"], jar: ["Ödül kavanozu: {a} / {b}", "Reward jar: {a} of {b}"], clear: ["Sayacı Sıfırla", "Clear The Counter"], clearAsk: ["Doldurulan kavanoz sayısı sıfırlansın mı?", "Put the number of filled jars back to zero?"],
};
const kinds = ["marble", "star", "heart"];
const colors = ["#ef4444", "#f59e0b", "#22c55e", "#3b82f6", "#a855f7", "#ec4899", "#14b8a6"];
const shapes = {
  star: "M0,-1L.29,-.4L.95,-.31L.48,.15L.59,.81L0,.5L-.59,.81L-.48,.15L-.95,-.31L-.29,-.4Z",
  heart: "M0,.85C-1.1,.1 -1,-.75 -.48,-.78C-.2,-.8 0,-.58 0,-.38C0,-.58 .2,-.8 .48,-.78C1,-.75 1.1,.1 0,.85Z",
};

export const def = {
  id: "rewardjar",
  words,
  initial: (lang) => ({ kind: "marble", goal: 30, count: 12, filled: 0, prize: pick(["Bahçede Oyun Saati", "Games Outside"], lang) }),
  check: (s) => (kinds.includes(s.kind) && isWhole(s.goal, 5, 100) && isWhole(s.count, 0, s.goal) && isWhole(s.filled, 0, 9999) && typeof s.prize === "string" && s.prize.length <= 80 ? s : null),
  reduce(s, action, value) {
    const add = (n) => (s.count >= s.goal ? s : { ...s, count: Math.min(s.goal, s.count + n) });
    switch (action) {
      case "add": return add(1);
      case "five": return add(5);
      case "take": return s.count ? { ...s, count: s.count - 1 } : s;
      case "goal": return isWhole(value, 5, 100) ? { ...s, goal: value, count: Math.min(s.count, value) } : s;
      case "kind": return kinds.includes(value) && value !== s.kind ? { ...s, kind: value } : s;
      case "prize": return { ...s, prize: text(value, 80) };
      case "next": return s.count < s.goal ? s : { ...s, count: 0, filled: Math.min(9999, s.filled + 1) };
      case "clear": return s.filled ? { ...s, filled: 0 } : s;
      default: return s;
    }
  },
  controls: (s, w) => [
    s.count < s.goal ? { id: "add", type: "button", label: w("add"), icon: PiPlusBold, main: true } : { id: "next", type: "button", label: w("next"), main: true },
    { id: "five", type: "button", label: w("five"), disabled: s.count >= s.goal },
    { id: "take", type: "button", label: w("take"), icon: PiArrowCounterClockwiseBold, disabled: !s.count },
    { id: "goal", type: "step", label: w("goal"), value: s.goal, min: 5, max: 100, step: 5 },
    { id: "kind", type: "choice", label: w("kind"), value: s.kind, options: kinds.map((id) => ({ id, label: w(id) })) },
    s.filled > 0 && { id: "clear", type: "button", label: w("clear"), confirm: w("clearAsk") },
  ],
};

const WIDE = 200;
const TALL = 220;

export default function Rewardjar() {
  const tool = useTool(def);
  const { state: s, act, w, watching } = tool;
  const { r, spots } = useMemo(() => packJar(s.goal, WIDE, TALL), [s.goal]);
  // What was in the jar on opening lies still; what is added falls in.
  const [first] = useState(s.count);
  const full = s.count >= s.goal;
  const drop = () => {
    if (watching || full) return;
    act("add");
    playEffect(s.count + 1 >= s.goal ? "fanfare" : "correct");
  };
  return (
    <Stage tool={tool} title={w("jar", { a: s.count, b: s.goal })} aside={<div className="kit-controls"><TextField label={w("prize")} value={s.prize} max={80} placeholder={w("prizeHint")} onChange={(next) => act("prize", next)} /></div>}>
      <div className="cb-jar" data-full={full || undefined}>
        {(s.prize || full) && (
          <div className="cb-jar-prize">{full ? <PiConfettiDuotone aria-hidden="true" /> : <PiGiftDuotone aria-hidden="true" />}<div>{full && <span>{w("full")}</span>}<b>{s.prize || w("earned")}</b></div></div>
        )}
        <Canvas width={300} height={300} label={w("jar", { a: s.count, b: s.goal })} onClick={drop} style={{ cursor: watching || full ? undefined : "pointer" }}>
          <defs>
            <linearGradient id="cb-glass" x1="0" x2="1"><stop offset="0" stopColor="#bae6fd" stopOpacity=".55" /><stop offset=".25" stopColor="#f0f9ff" stopOpacity=".3" /><stop offset=".8" stopColor="#e0f2fe" stopOpacity=".25" /><stop offset="1" stopColor="#7dd3fc" stopOpacity=".5" /></linearGradient>
            <radialGradient id="cb-shine" cx=".35" cy=".3" r=".75"><stop offset="0" stopColor="#fff" stopOpacity=".8" /><stop offset=".35" stopColor="#fff" stopOpacity=".1" /><stop offset="1" stopColor="#000" stopOpacity=".22" /></radialGradient>
          </defs>
          <ellipse cx="150" cy="288" rx="112" ry="8" fill="#0f172a" opacity=".1" />
          <path d="M70 44C70 58 42 58 42 84V254Q42 286 74 286H226Q258 286 258 254V84C258 58 230 58 230 44Z" fill="url(#cb-glass)" stroke="#7dd3fc" strokeWidth="3" />
          <g transform="translate(50 62)">
            {spots.slice(0, s.count).map(({ x, y }, n) => (
              <g key={n} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
                <g className={n >= first ? "cb-falls" : undefined}>
                  {s.kind === "marble" ? <><circle r={r - 0.6} fill={colors[(n * 5 + (n >> 2)) % colors.length]} /><circle r={r - 0.6} fill="url(#cb-shine)" /></>
                    : <path d={shapes[s.kind]} transform={`scale(${r * 1.02})`} fill={s.kind === "star" ? "#fbbf24" : colors[(n * 5) % 2 ? 5 : 0]} stroke={s.kind === "star" ? "#d97706" : "#be123c"} strokeWidth=".08" strokeLinejoin="round" />}
                </g>
              </g>
            ))}
          </g>
          <path d="M58 100V236" stroke="#fff" strokeWidth="9" strokeLinecap="round" opacity=".65" />
          {!full && <rect x="62" y="30" width="176" height="18" rx="9" fill="#e0f2fe" stroke="#7dd3fc" strokeWidth="3" />}
          {full && <><rect x="56" y="18" width="188" height="32" rx="9" fill="rgb(var(--brand-600))" /><rect x="56" y="40" width="188" height="10" rx="5" fill="rgb(var(--brand-800))" /></>}
        </Canvas>
        <p className="cb-jar-count"><b>{s.count}</b> / {s.goal}</p>
        <p className="kit-note">{full ? w("earned") : w("left", { n: s.goal - s.count })}</p>
        {s.filled > 0 && <p className="cb-jar-filled"><PiTrophyDuotone aria-hidden="true" />{w("jars")}: <b>{s.filled}</b></p>}
      </div>
    </Stage>
  );
}
