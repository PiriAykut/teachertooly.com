/* eslint-disable react-refresh/only-export-components */
import "./studioarts.css";
import { useEffect, useRef, useState } from "react";
import { PiArrowRightBold, PiCheckCircleFill, PiGraduationCapBold, PiPlayBold, PiSpeakerHighBold, PiXCircleFill } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas, Handle } from "../kit/ui";
import useTool from "../kit/useTool";
import { playNote, useCue, useSpeaker } from "./artsSound";
import { hzOf, letterOf, midiOf, namesOf, placeOf } from "./music.logic";
import { colorOf, Keyboard, Note, Staff, staffY } from "./musicParts";
import { clamp, flag, oneOf, settings, within } from "./science.logic";
import { Facts, Lab, useNumber } from "./scienceParts";

const words = {
  mode: ["Çalışma", "Activity"], learn: ["Notaları Tanı", "Meet The Notes"], test: ["Kendini Dene", "Test Yourself"], clef: ["Anahtar", "Clef"], treble: ["Sol Anahtarı", "Treble Clef"], bass: ["Fa Anahtarı", "Bass Clef"], names: ["Nota Adları", "Note Names"],
  hear: ["Notayı Dinle", "Hear The Note"], scale: ["Hepsini Çal", "Play Them All"], next: ["Sonraki Nota", "Next Note"], again: ["Yeni Test", "New Test"], answer: ["Bu Hangi Nota?", "Which Note Is It?"],
  line: ["{n}. Çizgide", "On Line {n}"], space: ["{n}. Aralıkta", "In Space {n}"], below1: ["Alt {n}. Ek Çizgide", "On Ledger Line {n} Below"], below0: ["Alt {n}. Ek Çizginin Üstündeki Boşlukta", "In The Space Above Ledger Line {n} Below"], under: ["1. Çizginin Altında", "Just Below Line 1"], over: ["5. Çizginin Üstünde", "Just Above Line 5"], above1: ["Üst {n}. Ek Çizgide", "On Ledger Line {n} Above"], above0: ["Üst {n}. Ek Çizginin Altındaki Boşlukta", "In The Space Below Ledger Line {n} Above"],
  place: ["Yeri", "Where"], pitch: ["Frekansı", "Frequency"], lines: ["Çizgi Notaları", "On The Lines"], spaces: ["Aralık Notaları", "In The Spaces"],
  learnText: ["Nota yukarı çıktıkça ses incelir, aşağı indikçe kalınlaşır.", "The higher a note stands, the higher it sounds."], ask: ["Bu hangi nota?", "Which note is it?"], askText: ["Çizgileri alttan saymaya başlayın.", "Count the lines from the bottom."], right: ["Doğru: {name}", "Right: {name}"], wrong: ["Bu, {name} değil. Tekrar deneyin.", "It is not {name}. Try again."], done: ["Test bitti!", "The test is over!"], score: ["İlk denemede doğru: {n} / {all}", "Right at the first try: {n} / {all}"],
  scene: ["Porte üzerinde {name} notası", "The note {name} on the staff"], grip: ["{name} notası", "Note {name}"], hintLearn: ["Porteye dokunun veya notayı sürükleyin; her notanın sesini duyarsınız.", "Tap the staff or drag the note; you hear every note."],
  note: ["Porte beş çizgi ve dört aralıktan oluşur; çizgiler alttan üste sayılır. Sol anahtarı 2. çizgideki sol notasını, fa anahtarı 4. çizgideki fa notasını gösterir. Porteye sığmayan notalar ek çizgilerle yazılır. Diyez ve bemoller burada yoktur.", "The staff has five lines and four spaces, counted from the bottom. The treble clef marks the G on line 2, the bass clef the F on line 4. Notes off the staff get ledger lines. Sharps and flats are left out."],
};
const RANGE = { treble: [28, 40], bass: [16, 28] };
const COUNT = 10;
const fields = settings({ mode: oneOf("learn", "test"), clef: oneOf("treble", "bass"), names: flag });
const makeTest = (clef) => {
  const [low, high] = RANGE[clef];
  const order = [];
  while (order.length < COUNT) { const step = low + Math.floor(Math.random() * (high - low + 1)); if (step !== order.at(-1)) order.push(step); }
  return { order, n: 0, missed: [], done: false, score: 0 };
};
const inRange = (step, clef) => Number.isInteger(step) && within(step, ...RANGE[clef]);
const goodTest = (test, clef) => Array.isArray(test.order) && test.order.length === COUNT && test.order.every((step) => inRange(step, clef)) && Number.isInteger(test.n) && within(test.n, 0, COUNT) && Array.isArray(test.missed) && test.missed.length <= 7 && test.missed.every((n) => Number.isInteger(n) && within(n, 0, 6)) && typeof test.done === "boolean" && within(test.score, 0, COUNT);
export const def = {
  id: "notereading",
  words,
  quiet: ["hear", "scale"],
  initial: () => ({ mode: "learn", clef: "treble", names: true, step: 32, test: makeTest("treble"), sound: 0, what: "note" }),
  check: (s) => (fields.check(s) && inRange(s.step, s.clef) && goodTest(s.test, s.clef) && within(s.sound, 0, 1e15) && ["note", "scale"].includes(s.what) ? s : null),
  reduce(s, action, value) {
    const { test } = s;
    const sound = serverNow();
    switch (action) {
      case "step": { const step = Math.round(value); return Number.isFinite(step) && inRange(step, s.clef) && (step !== s.step) ? { ...s, step, sound, what: "note" } : s; }
      case "hear": return { ...s, sound, what: "note" };
      case "scale": return { ...s, sound, what: "scale" };
      case "answer": {
        if (s.mode !== "test" || test.n >= COUNT || test.done || !Number.isInteger(value) || value < 0 || value > 6 || test.missed.includes(value)) return s;
        if (test.order[test.n] % 7 !== value) return { ...s, test: { ...test, missed: [...test.missed, value] } };
        return { ...s, sound, what: "note", test: { ...test, done: true, score: test.score + (test.missed.length ? 0 : 1) } };
      }
      case "next": return test.n < COUNT && test.done ? { ...s, test: { ...test, n: test.n + 1, missed: [], done: false } } : s;
      case "again": return { ...s, test: makeTest(s.clef) };
      case "clef": { const next = fields.put(s, action, value); return next === s ? s : { ...next, step: value === "treble" ? 32 : 24, test: makeTest(value), sound: 0 }; }
      default: return fields.put(s, action, value);
    }
  },
  controls(s, w) {
    const over = s.test.n >= COUNT;
    const names = namesOf(w.lang === "tr" ? "tr" : "en");
    return [
      s.mode === "test" && (over ? { id: "again", type: "button", label: w("again"), icon: PiGraduationCapBold, main: true } : { id: "next", type: "button", label: w("next"), icon: PiArrowRightBold, main: true, disabled: !s.test.done }),
      (s.mode === "learn" || !over) && { id: "hear", type: "button", label: w("hear"), icon: PiSpeakerHighBold, main: s.mode === "learn" },
      s.mode === "learn" && { id: "scale", type: "button", label: w("scale"), icon: PiPlayBold },
      ...fields.controls(s, w, ["mode", "clef", s.mode === "learn" && "names"]),
      s.mode === "learn" && { id: "step", type: "choice", label: w("grip", { name: "" }).trim(), value: s.step, options: Array.from({ length: 13 }, (_, n) => { const step = RANGE[s.clef][0] + n; return { id: step, label: `${names[step % 7]} ${Math.floor(step / 7)}` }; }) },
      s.mode === "test" && !over && { id: "answer", type: "choice", label: w("answer"), value: s.test.done ? s.test.order[s.test.n] % 7 : "", options: names.map((label, id) => ({ id, label })) },
    ];
  },
};
const [W, GAP, BOTTOM] = [710, 24, 190];
const EACH = 0.42;
const placeWord = ({ kind, n, line }, w) => (kind === "line" || kind === "space" ? w(kind, { n }) : !line && n === 1 ? w(kind === "below" ? "under" : "over") : w(`${kind}${line ? 1 : 0}`, { n: line ? n : n - 1 }));

export default function Notereading() {
  const tool = useTool(def);
  const { state: s, act, w, watching } = tool;
  const lang = tool.lang === "tr" ? "tr" : "en";
  const number = useNumber(tool);
  const speaker = useSpeaker();
  const [low] = RANGE[s.clef];
  const { test } = s;
  const testing = s.mode === "test";
  const over = testing && test.n >= COUNT;
  const asked = testing && !over ? test.order[test.n] : null;
  const [passing, setPassing] = useState(null);
  useCue(s.sound, () => {
    speaker.hush();
    const sound = speaker.open();
    if (sound) (s.what === "scale" ? Array.from({ length: 13 }, (_, n) => low + n) : [asked ?? s.step]).forEach((step, n) => playNote(sound, hzOf(midiOf(step)), sound.ctx.currentTime + 0.01 + n * EACH, 0.6));
  }, speaker.hush);
  // While the scale is heard the note walks with it.
  useEffect(() => {
    if (s.what !== "scale") { setPassing(null); return undefined; }
    const tick = () => { const n = Math.floor((serverNow() - s.sound) / 1000 / EACH); setPassing(n >= 0 && n < 13 ? low + n : null); return n < 13; };
    if (!tick()) return undefined;
    const timer = setInterval(() => { if (!tick()) clearInterval(timer); }, 60);
    return () => clearInterval(timer);
  }, [s.sound, s.what, low]);
  const X = (step) => 124 + (step - low) * 46;
  const held = useRef(false);
  const drag = (kind, p) => {
    if (testing) return false;
    if (kind === "down") held.current = Math.abs(p.x - X(s.step)) < 26 && Math.abs(p.y - staffY(s.step, s.clef, BOTTOM, GAP)) < 44;
    // The note itself is moved up and down; a tap elsewhere chooses the nearest note across.
    if (kind !== "up") act("step", clamp(held.current ? Math.round(low + 12 - (p.y - staffY(low + 12, s.clef, BOTTOM, GAP)) / (GAP / 2)) : Math.round((p.x - 124) / 46) + low, low, low + 12));
    return undefined;
  };
  const shown = passing ?? s.step;
  const name = letterOf(asked ?? shown, lang);
  const last = test.missed.at(-1);
  const reveal = !testing || test.done;
  const lines = [0, 2, 4, 6, 8].map((n) => letterOf((s.clef === "treble" ? 30 : 18) + n, lang)).join(" ");
  const spaces = [1, 3, 5, 7].map((n) => letterOf((s.clef === "treble" ? 30 : 18) + n, lang)).join(" ");
  const tone = !testing ? undefined : over || test.done ? "good" : last !== undefined ? "bad" : undefined;
  return (
    <Lab tool={tool} without={["step", "answer"]} hint={testing ? null : w("hintLearn")} note={w("note")}>
      <p className="lab-sc-say" role="status" data-tone={tone}>{!testing ? <><b style={{ color: colorOf(shown) }}>{name}</b><span>{w("learnText")}</span></> : over ? <><b>{w("done")}</b><span>{w("score", { n: test.score, all: COUNT })}</span></> : <><b>{test.done ? <><PiCheckCircleFill aria-hidden="true" className="lab-ar-tick" />{w("right", { name })}</> : last !== undefined ? <><PiXCircleFill aria-hidden="true" className="lab-ar-tick" />{w("wrong", { name: namesOf(lang)[last] })}</> : w("ask")}</b><span>{last === undefined && !test.done ? w("askText") : ""} {test.n + 1} / {COUNT}</span></>}</p>
      <Canvas width={W} height={286} label={reveal ? w("scene", { name }) : w("ask")} onPoint={watching || testing ? undefined : drag}>
        <Staff x={18} bottom={BOTTOM} width={W - 36} gap={GAP} clef={s.clef} />
        {!testing && Array.from({ length: 13 }, (_, n) => low + n).map((step) => <g key={step} opacity={step === shown ? 1 : 0.34}><Note x={X(step)} step={step} clef={s.clef} bottom={BOTTOM} gap={GAP} beats={step === shown ? 1 : 4} color={step === shown ? colorOf(step) : "#475569"} /></g>)}
        {!testing && s.names && Array.from({ length: 13 }, (_, n) => low + n).map((step) => <text key={step} x={X(step)} y="276" textAnchor="middle" className="lab-ar-name" data-on={step === shown || undefined} style={{ fill: step === shown ? colorOf(step) : "#64748b" }}>{letterOf(step, lang)}</text>)}
        {!testing && !watching && passing === null && <Handle x={X(s.step)} y={staffY(s.step, s.clef, BOTTOM, GAP)} label={w("grip", { name })} onKey={(dx, dy) => act("step", s.step + dx - dy)}><circle r="26" fill={colorOf(s.step)} fillOpacity=".14" /></Handle>}
        {asked !== null && <Note x={W / 2 + 20} step={asked} clef={s.clef} bottom={BOTTOM} gap={GAP} color={test.done ? "#16a34a" : "#1e293b"} label={test.done ? name : null} labelY={276} size={28} />}
        {over && <text x={W / 2 + 30} y={BOTTOM - 28} textAnchor="middle" style={{ fontSize: 74, fontWeight: 800, fill: "#16a34a", paintOrder: "stroke", stroke: "#fff", strokeWidth: 14 }}>{test.score} / {COUNT}</text>}
      </Canvas>
      {testing ? !over && <div className="lab-ar-answers">{namesOf(lang).map((one, n) => <button key={one} type="button" disabled={watching || test.done || test.missed.includes(n)} data-state={test.done && n === asked % 7 ? "good" : test.missed.includes(n) ? "bad" : undefined} onClick={() => act("answer", n)}>{one}</button>)}</div>
        : <>
          <svg viewBox="-6 -9 722 102" className="lab-ar-keys" aria-hidden="true"><Keyboard from={low} count={13} width={710} height={86} lang={lang} names={false} lit={(midi) => (midi === midiOf(shown) ? colorOf(shown) : null)} /></svg>
          <Facts items={[{ label: w("place"), value: placeWord(placeOf(shown, s.clef), w) }, { label: w("pitch"), value: `${number(hzOf(midiOf(shown)), 0)} Hz` }, { label: w("lines"), value: lines }, { label: w("spaces"), value: spaces }]} />
        </>}
    </Lab>
  );
}
