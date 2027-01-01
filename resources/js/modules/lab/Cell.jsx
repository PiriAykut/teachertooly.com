/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { lazy, Suspense, useMemo } from "react";
import { PiTableBold } from "react-icons/pi";
import Scene from "../kit/Scene";
import useTool from "../kit/useTool";
import { inCell, organelles, pointed } from "./cell.data";
import { flag, oneOf, quizGood, quizNext, quizPick, quizStart, settings } from "./science.logic";
import { Lab, QuizBar, quizControls, quizWords } from "./scienceParts";

const ids = Object.keys(organelles);
const words = {
  ...quizWords, ...Object.fromEntries(ids.flatMap((id) => [[id, organelles[id].slice(0, 2)], [`${id}Text`, organelles[id].slice(2)]])),
  kind: ["Hücre", "Cell"], plant: ["Bitki Hücresi", "Plant Cell"], animal: ["Hayvan Hücresi", "Animal Cell"], part: ["Organel Ve Yapılar", "Parts Of The Cell"], labels: ["Adları Göster", "Show Names"], look: ["Görünüm", "View"], model: ["3B Model", "3D Model"], drawing: ["Çizim", "Drawing"], scene3d: ["{name}: kesilip açılmış 3B model", "{name}: 3D model, cut open"], compare: ["Karşılaştır", "Compare"],
  scene: ["{name} çizimi", "Drawing of a {name}"], spot: ["{n}. yapı", "Part {n}"], feature: ["Yapı", "Part"], shape: ["Biçim", "Shape"], angular: ["Köşeli", "Angular"], round: ["Yuvarlağımsı", "Rounded"], yes: ["Var", "Yes"], no: ["Yok", "No"], big: ["Büyük, genelde tek", "Large, usually one"], tiny: ["Küçük, çok sayıda", "Small, several"], food: ["Besin Depolama", "Food Store"], starch: ["Nişasta", "Starch"], glycogen: ["Glikojen", "Glycogen"], feeding: ["Beslenme", "Nutrition"], own: ["Fotosentezle kendi üretir", "Makes its own by photosynthesis"], ready: ["Hazır alır", "Takes in food"],
  hint: ["Bir yapıya dokunun. Modeli sürükleyerek çevirin.", "Tap a part. Drag to turn the model."],
  note: ["Model ve çizim şematiktir: renkler gerçek değildir, organeller büyük ve az sayıda gösterilir. Modelde hücrenin üst yarısı ve bazı organeller içleri görünsün diye kesilmiştir. Bazı bitki hücrelerinde (örneğin kökte) kloroplast yoktur; lizozom ve sentrozom ders kitaplarında hayvan hücresine özgü sayılır. Bakterilerde çekirdek ve zarlı organel bulunmaz.", "The model and the drawing are schematic: colours are not real, organelles are shown large and few. In the model the upper half of the cell and some organelles are cut open to show their insides. Some plant cells (in roots, for example) have no chloroplasts; schoolbooks treat lysosomes and centrosomes as features of animal cells. Bacteria have no nucleus and no organelles with membranes."],
};
const fields = settings({ kind: oneOf("plant", "animal"), part: oneOf(...ids), labels: flag, compare: flag, look: oneOf("model", "drawing") });
const extras = { look: "model", turned: null };
const goodView = (view) => view === null || (Array.isArray(view) && view.length === 6 && view.every((v) => Number.isFinite(v) && Math.abs(v) < 200));
export const def = {
  id: "cell",
  words,
  quiet: ["turned"],
  initial: () => ({ ...extras, kind: "animal", part: "nucleus", labels: true, compare: false, quiz: null }),
  check(saved) {
    const s = { ...extras, ...saved };
    return fields.check(s) && goodView(s.turned) && inCell[s.kind].includes(s.part) && quizGood(s.quiz, inCell[s.kind]) ? s : null;
  },
  reduce(s, action, value) {
    switch (action) {
      case "kind": { const next = fields.put(s, action, value); return next === s ? s : { ...next, quiz: null, part: inCell[next.kind].includes(s.part) ? s.part : "nucleus" }; }
      case "turned": return goodView(value) ? { ...s, turned: value } : s;
      case "part": return inCell[s.kind].includes(value) ? fields.put(s, action, value) : s;
      case "quiz": return { ...s, compare: false, quiz: quizStart(inCell[s.kind]) };
      case "endQuiz": return s.quiz ? { ...s, quiz: null } : s;
      case "next": return s.quiz ? { ...s, quiz: quizNext(s.quiz) } : s;
      case "pick": { const quiz = s.quiz && inCell[s.kind].includes(value) && quizPick(s.quiz, value); return quiz && quiz !== s.quiz ? { ...s, quiz, part: quiz.done ? value : s.part } : s; }
      default: return fields.put(s, action, value);
    }
  },
  controls: (s, w) => [
    ...fields.controls(s, w, ["kind"]),
    ...(s.quiz ? [] : [{ id: "part", type: "choice", label: w("part"), value: s.part, options: inCell[s.kind].map((id) => ({ id, label: w(id) })) }, { id: "compare", type: "toggle", label: w("compare"), icon: PiTableBold, value: s.compare }]),
    ...(s.quiz || s.compare ? [] : fields.controls(s, w, ["look", "labels"])),
    ...quizControls(s.quiz, w),
  ],
};

const Flat = lazy(() => import("./cellFlat"));
const make = async (stage, THREE) => (await import("./cell3d")).default(stage, THREE);
make.warm = () => import("./cell3d");
const homes = { animal: { at: [0, -0.25, 0.05], far: 11.6, turn: 0.12, tilt: 0.86, wide: 1.25 }, plant: { at: [0, -0.4, 0.05], far: 13.2, turn: 0.1, tilt: 0.9, wide: 1.25 } };
const short = (text) => text.replace(/Endoplazmik Retikulum|Endoplasmic Reticulum/, "ER");

function Compare({ w }) {
  const has = (id) => ["plant", "animal"].map((kind) => w(inCell[kind].includes(id) ? "yes" : "no"));
  const rows = [["shape", w("angular"), w("round")], ...["wall", "chloroplast"].map((id) => [id, ...has(id)]), ["vacuole", w("big"), w("tiny")], ...["lysosome", "centrosome", "nucleus", "mitochondrion", "membrane"].map((id) => [id, ...has(id)]), ["food", w("starch"), w("glycogen")], ["feeding", w("own"), w("ready")]];
  return (
    <table className="lab-sc-table">
      <thead><tr><th>{w("feature")}</th><th>{w("plant")}</th><th>{w("animal")}</th></tr></thead>
      <tbody>{rows.map(([id, a, b]) => <tr key={id} data-same={a === b || undefined}><th scope="row">{w(id)}</th><td>{a}</td><td>{b}</td></tr>)}</tbody>
    </table>
  );
}

export default function Cell() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const target = s.quiz?.done ? s.quiz.order[s.quiz.n] : null;
  const chosen = s.quiz ? target : s.part;
  const data = useMemo(() => ({ kind: s.kind, chosen, good: Boolean(target), bad: s.quiz?.missed ?? [] }), [s.kind, chosen, target, s.quiz]);
  const names = inCell[s.kind].filter((id) => id === chosen || (s.labels && !s.quiz)).map((id) => ({ id, text: short(w(id)), at: pointed[s.kind][id], strong: id === chosen }));
  const onSpot = tool.watching ? null : (id) => act(s.quiz ? "pick" : "part", id);
  const flat = <Suspense fallback={null}><Flat s={s} w={w} onSpot={onSpot} /></Suspense>;
  return (
    <Lab tool={tool} without={["part"]} hint={w("hint")} note={w("note")}>
      {s.quiz && <QuizBar quiz={s.quiz} w={w} name={(id) => w(id)} />}
      {s.compare && !s.quiz ? <Compare w={w} /> : (
        <>
          {s.look === "model" ? <Scene make={make} data={data} home={homes[s.kind]} view={s.turned} onView={tool.watching ? undefined : (view) => act("turned", view)} names={names} onPick={onSpot} tall={0.64} label={w("scene3d", { name: w(s.kind) })} flat={flat} /> : flat}
          {!s.quiz && <div className="lab-sc-card" role="status"><h3>{w(s.part)}</h3><p>{w(`${s.part}Text`)}</p></div>}
        </>
      )}
    </Lab>
  );
}
