/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./newmath.css";
import { lazy, Suspense, useMemo } from "react";
import { PiArrowRightBold, PiCheckCircleFill, PiShuffleBold, PiTrashBold } from "react-icons/pi";
import Scene from "../kit/Scene";
import useTool from "../kit/useTool";
import { BUILDS, change, code, count, decode, empty, good, goodCode, matches, options, placeOf, random, SIDE, surface, TALL, view } from "./isometric.logic";
import { flag, oneOf, settings } from "./science.logic";
import { Facts, Lab } from "./scienceParts";

const Flat = lazy(() => import("./IsometricFlat"));
const words = {
  mode: ["Çalışma", "Activity"], build: ["Yapı Kur", "Build"], find: ["Görünümü Bul", "Find The View"], match: ["Görünümden Kur", "Build From Views"],
  hand: ["Dokununca", "On A Tap"], add: ["Küp Ekle", "Add A Cube"], remove: ["Küp Çıkar", "Remove A Cube"], clear: ["Tahtayı Boşalt", "Clear The Board"], clearAsk: ["Bütün küpler kaldırılsın mı?", "Take all the cubes away?"],
  shape: ["Hazır Yapı", "Ready Building"], stairs: ["Merdiven", "Stairs"], corner: ["Köşe", "Corner"], pyramid: ["Piramit", "Pyramid"], tower: ["Kule", "Tower"], castle: ["Kale", "Castle"], chair: ["Koltuk", "Chair"], random: ["Rastgele", "Random"],
  look: ["Bakış Yönü", "Look From"], corner3: ["Köşeden", "The Corner"], front: ["Önden", "Front"], right: ["Sağdan", "Right"], left: ["Soldan", "Left"], back: ["Arkadan", "Back"], top: ["Üstten", "Top"],
  drawing: ["Çizim", "Drawing"], model: ["3B Model", "3D Model"], paper: ["İzometrik Kâğıt", "Isometric Paper"], paint: ["Yüzleri Renklendir", "Colour The Faces"], views: ["Görünümleri Göster", "Show The Views"],
  level: ["Zorluk", "Level"], easy: ["Kolay", "Easy"], hard: ["Zor", "Hard"], next: ["Yeni Soru", "New Question"], answer: ["Yanıt", "Answer"],
  cubes: ["Küp Sayısı", "Number Of Cubes"], volume: ["Hacim", "Volume"], cubic: ["{n} birimküp", "{n} cubic units"], area: ["Yüzey Alanı", "Surface Area"], squares: ["{n} birimkare", "{n} square units"], high: ["En Yüksek", "Height"], units: ["{n} birim", "{n} units"],
  ask: ["Bu yapının {side} görünümü hangisi?", "Which is the {side} view of this building?"], sfront: ["önden", "front"], sright: ["sağdan", "right"], sleft: ["soldan", "left"], sback: ["arkadan", "back"], stop: ["üstten", "top"],
  yes: ["Doğru! Modeli çevirip kontrol edin.", "Right! Turn the model to check."], no: ["Bu değil. Modele o yönden bakmayı deneyin.", "Not this one. Try to look at the model from that side."], choice: ["{n}. seçenek", "Option {n}"],
  goal: ["Üç görünüme de uyan bir yapı kurun.", "Build something that fits all three views."], done: ["Üç görünüm de tamam!", "All three views are right!"],
  board: ["Ön", "Front"], boardRight: ["Sağ", "Right"], scene: ["Birim küplerden yapı: {n} küp", "Building of {n} unit cubes"],
  hintbuild: ["Bir yüze ya da boş bir kareye dokununca küp eklenir. Modeli sürükleyerek çevirin.", "Tap a face or an empty square to add a cube. Drag to turn the model."], hintfind: ["Modeli çevirebilirsiniz; mavi yüzler öne, kırmızı yüzler sağa bakar.", "You can turn the model; blue faces look to the front, red ones to the right."], hintmatch: ["Birden çok doğru yapı olabilir: görünümler küp sayısını tek başına belirlemez.", "There may be more than one right building: the views alone do not fix the number of cubes."],
  note: ["Küpler üst üste durur, havada küp olmaz; yana eklenen küp boşlukta kalıyorsa aşağı iner. Yüzey alanına yapının tabanı da katılır. Görünümde iç çizgiler küp sınırlarıdır; derinlik farkı gösterilmez. Sağdan görünümde yapının önü solda kalır.", "Cubes stand on each other and never float: one added at the side falls if nothing is below it. The surface area includes the base. Lines inside a view are the edges of cubes; differences in depth are not shown. In the view from the right, the front of the building is on the left."],
};
const HOME = { at: [0, 0.95, 0], far: 15.6, turn: 0.72, tilt: 0.52, wide: 1.12 };
const LOOKS = { corner3: null, front: [0, 0.02], right: [Math.PI / 2, 0.02], left: [-Math.PI / 2, 0.02], back: [Math.PI, 0.02], top: [0, 1.55] };
const MODES = ["build", "find", "match"];
const fields = settings({ hand: oneOf("add", "remove"), drawing: oneOf("model", "paper"), paint: flag, views: flag, level: oneOf("easy", "hard") });
const goodView = (v) => v === null || (Array.isArray(v) && v.length === 6 && v.every((one) => Number.isFinite(one) && Math.abs(one) < 40));
const some = (s, from, to) => random((s.level === "hard" ? to : from) + Math.floor(Math.random() * 3));
function ask(s) {
  const h = some(s, 4, 9);
  const sides = s.level === "hard" ? ["front", "right", "top", "left", "back"] : ["front", "right", "top"];
  const side = sides.filter((one) => one !== s.quiz?.side)[Math.floor(Math.random() * (sides.length - (s.quiz ? 1 : 0)))] ?? "front";
  return { ...s, h, view: null, quiz: { side, options: options(h, side), wrong: [], done: false } };
}
const goalOf = (s) => { const h = some(s, 5, 9); return { ...s, h: empty(), view: null, goal: Object.fromEntries(["front", "right", "top"].map((side) => [side, code(view(h, side))])) }; };
const right = (s) => code(view(s.h, s.quiz.side));
export const def = {
  id: "isometric",
  words,
  quiet: ["view", "look"],
  initial: () => ({ mode: "build", h: BUILDS.corner, hand: "add", drawing: "model", paint: true, views: true, level: "easy", view: null, quiz: null, goal: null }),
  check: (s) => (fields.check(s) && MODES.includes(s.mode) && good(s.h) && goodView(s.view) && (s.mode === "find") === (s.quiz !== null) && (s.mode === "match") === (s.goal !== null)
    && (!s.quiz || (["front", "right", "top", "left", "back"].includes(s.quiz.side) && Array.isArray(s.quiz.options) && s.quiz.options.length >= 2 && s.quiz.options.length <= 4 && s.quiz.options.every(goodCode) && s.quiz.options.includes(right(s)) && Array.isArray(s.quiz.wrong) && s.quiz.wrong.every((n) => Number.isInteger(n) && n >= 0 && n < 4) && typeof s.quiz.done === "boolean"))
    && (!s.goal || ["front", "right", "top"].every((side) => goodCode(s.goal[side]))) ? s : null),
  reduce(s, action, value) {
    const open = s.mode !== "find";
    switch (action) {
      case "mode": {
        if (!MODES.includes(value) || value === s.mode) return s;
        const next = { ...s, mode: value, quiz: null, goal: null };
        return value === "find" ? ask(next) : value === "match" ? goalOf(next) : { ...next, h: s.mode === "match" && count(s.h) ? s.h : BUILDS.corner };
      }
      case "next": return s.mode === "find" ? ask(s) : s.mode === "match" ? goalOf(s) : s;
      case "level": { const next = fields.put(s, action, value); return next === s || open && s.mode === "build" ? next : def.reduce(next, "next"); }
      case "hand": case "drawing": case "paint": case "views": return fields.put(s, action, value);
      case "tap": { if (!open || typeof value !== "string") return s; const h = change(s.h, placeOf(value), s.hand === "remove"); return h === s.h ? s : { ...s, h }; }
      case "shape": return open && s.mode === "build" && Object.hasOwn(BUILDS, value) ? { ...s, h: BUILDS[value] } : s;
      case "random": return s.mode === "build" ? { ...s, h: some(s, 6, 11) } : s;
      case "clear": return open && count(s.h) ? { ...s, h: empty() } : s;
      case "look": return Object.hasOwn(LOOKS, value) ? { ...s, view: LOOKS[value] && [...LOOKS[value], 0.92, ...HOME.at] } : s;
      case "view": return goodView(value) ? { ...s, view: value } : s;
      case "answer": {
        if (!s.quiz || s.quiz.done || !Number.isInteger(value) || !s.quiz.options[value] || s.quiz.wrong.includes(value)) return s;
        return { ...s, quiz: s.quiz.options[value] === right(s) ? { ...s.quiz, done: true } : { ...s.quiz, wrong: [...s.quiz.wrong, value] } };
      }
      default: return s;
    }
  },
  controls(s, w) {
    const looked = Object.keys(LOOKS).find((id) => (LOOKS[id] === null ? s.view === null : s.view && Math.abs(s.view[0] - LOOKS[id][0]) < 0.02 && Math.abs(s.view[1] - LOOKS[id][1]) < 0.03)) ?? null;
    const won = s.goal && Object.values(matches(s.h, s.goal)).every(Boolean);
    return [
      { id: "mode", type: "choice", label: w("mode"), value: s.mode, options: MODES.map((id) => ({ id, label: w(id) })) },
      s.mode !== "build" && { id: "next", type: "button", label: w("next"), icon: PiArrowRightBold, main: Boolean(s.quiz?.done || won) },
      s.quiz && !s.quiz.done && { id: "answer", type: "choice", label: w("answer"), value: null, options: s.quiz.options.map((_, n) => ({ id: n, label: w("choice", { n: n + 1 }) })) },
      s.mode !== "find" && { id: "hand", type: "choice", label: w("hand"), value: s.hand, options: ["add", "remove"].map((id) => ({ id, label: w(id) })) },
      s.drawing === "model" && { id: "look", type: "choice", label: w("look"), value: looked, options: Object.keys(LOOKS).map((id) => ({ id, label: w(id) })) },
      s.mode === "build" && { id: "shape", type: "choice", label: w("shape"), value: Object.keys(BUILDS).find((id) => BUILDS[id].every((v, n) => v === s.h[n])) ?? null, options: Object.keys(BUILDS).map((id) => ({ id, label: w(id) })) },
      s.mode === "build" && { id: "random", type: "button", label: w("random"), icon: PiShuffleBold },
      s.mode !== "find" && { id: "clear", type: "button", label: w("clear"), icon: PiTrashBold, confirm: w("clearAsk"), disabled: !count(s.h) },
      ...fields.controls(s, w, ["drawing", "level", "paint", s.mode === "build" && "views"]),
    ].filter(Boolean);
  },
};

const INKS = { front: ["#6ea8ef", "#1d5fb8"], back: ["#cbd5e1", "#64748b"], left: ["#cbd5e1", "#64748b"], right: ["#ef8a80", "#b93a30"], top: ["#fbd36b", "#b07d08"] };
// Squares of a view in the middle of a 5 × 5 field of dots.
function Squares({ rows, side, label }) {
  const many = Math.max(SIDE, TALL);
  const [w, h] = [rows[0]?.length ?? 0, rows.length];
  const [ox, oy] = [Math.floor((many - w) / 2), side === "top" ? Math.floor((many - h) / 2) : many - h];
  return (
    <svg viewBox="-4 -4 108 108" role="img" aria-label={label}>
      <rect x="-3" y="-3" width="106" height="106" rx="7" fill="#fff" />
      {Array.from({ length: many + 1 }, (_, n) => <path key={n} d={`M${n * 20} 0V100M0 ${n * 20}H100`} stroke="#e5ebf1" strokeWidth="1" />)}
      {rows.flatMap((row, y) => row.map((on, x) => on && <rect key={`${x}-${y}`} x={(ox + x) * 20} y={(oy + y) * 20} width="20" height="20" fill={INKS[side][0]} stroke={INKS[side][1]} strokeWidth="2" />))}
    </svg>
  );
}

const make = async (stage, THREE) => (await import("./isometric3d")).default(stage, THREE);
make.warm = () => import("./isometric3d");

export default function Isometric() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const data = useMemo(() => ({ h: s.h, paint: s.paint }), [s.h, s.paint]);
  const cubes = count(s.h);
  const fits = s.goal && matches(s.h, s.goal);
  const won = fits && Object.values(fits).every(Boolean);
  const tap = tool.watching || s.mode === "find" ? undefined : (id) => act("tap", id);
  const label = w("scene", { n: cubes });
  const flat = <Suspense fallback={null}><Flat h={s.h} paint={s.paint} label={label} names={{ front: w("board"), right: w("boardRight") }} onTap={tap} /></Suspense>;
  const names = [{ id: "n:front", text: w("board"), at: [0, 0, 2.95] }, { id: "n:right", text: w("boardRight"), at: [2.95, 0, 0] }];
  const side = s.mode === "match" || (s.mode === "build" && s.views);
  return (
    <Lab tool={tool} without={["answer"]} more={["shape", "drawing", "level", "paint", "views", "clear"]} hint={w(`hint${s.mode}`)} note={w("note")}>
      {s.quiz && <p className="lab-sc-say" role="status" data-tone={s.quiz.done ? "good" : s.quiz.wrong.length ? "bad" : undefined}><b>{w("ask", { side: w(`s${s.quiz.side}`) })}</b>{(s.quiz.done || s.quiz.wrong.length > 0) && <span>{w(s.quiz.done ? "yes" : "no")}</span>}</p>}
      {s.goal && <p className="lab-sc-say" role="status" data-tone={won ? "good" : undefined}><b>{w(won ? "done" : "goal")}</b></p>}
      <div className={side ? "lab-nm-iso" : undefined}>
        {s.drawing === "paper" ? flat : <Scene make={make} data={data} home={HOME} view={s.view} onView={tool.watching ? undefined : (v) => act("view", v)} names={names} onPick={tap && ((id) => !id.startsWith("n:") && tap(id))} tall={side ? 0.76 : 0.54} label={label} flat={flat} />}
        {side && (
          <div className="lab-nm-views">
            {["front", "right", "top"].map((one) => (
              <div key={one} className="lab-nm-view" data-good={fits?.[one] || undefined}>
                <h4 style={{ "--dot": INKS[one][0] }}><i />{w(one)}{fits?.[one] && <PiCheckCircleFill aria-hidden="true" />}</h4>
                <Squares rows={s.goal ? decode(s.goal[one]) : view(s.h, one)} side={one} label={w(one)} />
              </div>
            ))}
          </div>
        )}
      </div>
      {s.quiz && (
        <div className="lab-nm-options">
          {s.quiz.options.map((text, n) => <button key={text} type="button" aria-label={w("choice", { n: n + 1 })} disabled={tool.watching || s.quiz.done || s.quiz.wrong.includes(n)} data-good={(s.quiz.done && text === right(s)) || undefined} data-bad={s.quiz.wrong.includes(n) || undefined} onClick={() => act("answer", n)}><Squares rows={decode(text)} side={s.quiz.side} label={w("choice", { n: n + 1 })} /></button>)}
        </div>
      )}
      {s.mode !== "find" && <Facts items={[{ label: w("volume"), value: w("cubic", { n: cubes }) }, { label: w("area"), value: w("squares", { n: surface(s.h) }) }, { label: w("high"), value: w("units", { n: Math.max(...s.h) }) }]} />}
    </Lab>
  );
}
