/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { lazy, Suspense, useMemo } from "react";
import { PiBroomBold, PiTargetBold, PiTrashBold, PiXBold } from "react-icons/pi";
import Scene from "../kit/Scene";
import { stillness } from "../kit/ui";
import useTool from "../kit/useTool";
import { attached, complete, cycled, filled, formulaOf, good, HEIGHT, joined, massOf, molecules, MOST, openOf, partsOf, placed, recognise, roomOf, tasks, valences, WIDTH, without } from "./molecule.logic";
import { colours } from "./moleculeColours";
import { angleSpot, freeWays, layout } from "./moleculeShape";
import { clamp, flag, oneOf, settings } from "./science.logic";
import { Facts, Lab, useNumber } from "./scienceParts";
import { pick as said } from "../../words";

const Flat = lazy(() => import("./MoleculeFlat"));

const words = {
  choose: ["Seçin…", "Choose…"], add: ["Atom Ekle", "Add An Atom"], fill: ["Hidrojenle Tamamla", "Fill With Hydrogen"], remove: ["Seçileni Sil", "Delete Selected"], clear: ["Temizle", "Clear"], example: ["Hazır Molekül", "Ready Molecule"], view: ["Görünüm", "View"], balls: ["Top Çubuk", "Ball And Stick"], space: ["Uzay Dolgu", "Space-Filling"], letters: ["Açık Formül", "Structural Formula"], task: ["Görev Ver", "Give A Task"], endTask: ["Görevi Bitir", "End The Task"],
  build: ["Şunu yapın:", "Build this:"], done: ["Oldu! Molekülü yaptınız.", "Done! You built it."], empty: ["Aşağıdan bir atom seçerek başlayın.", "Start by choosing an atom below."], open: ["{n} bağ yeri boş: atom ekleyin ya da bağı çiftleyin.", "{n} bonds are still free: add atoms or make a double bond."], unknown: ["Bağlar tamam; bu molekül listede yok.", "All bonds are used; this molecule is not in the list."], ok: ["Bağlar tamam.", "All bonds are used."],
  full: ["{e} atomunun boş bağı yok: en çok {n} bağ yapar.", "{e} has no free bond: it makes {n} at the most."], most: ["En çok 40 atom çizilebilir.", "There is room for 40 atoms at the most."],
  formula: ["Molekül Formülü", "Molecular Formula"], mass: ["Molekül Kütlesi", "Molecular Mass"], atoms: ["Atom Sayısı", "Number Of Atoms"], scene: ["Molekül çizimi", "Drawing of a molecule"], atom: ["{e} atomu {n}", "{e} atom {n}"], bond: ["{n}. bağ: {order} katlı", "Bond {n}: order {order}"],
  names: ["Atom Harfleri", "Letters On Atoms"], angle: ["Bağ Açısı", "Bond Angle"], pairs: ["Ortaklanmamış Elektron Çiftleri", "Lone Pairs Of Electrons"], around: ["{e} Atomu Çevresinde", "Around {e}"],
  linear: ["Doğrusal", "Linear"], planar: ["Düzlem Üçgen", "Trigonal Planar"], bent: ["Kırık Doğru (Açısal)", "Bent"], tetra: ["Dörtyüzlü", "Tetrahedral"], pyramid: ["Üçgen Piramit", "Trigonal Pyramidal"], bipyramid: ["Üçgen Çift Piramit", "Trigonal Bipyramidal"], seesaw: ["Tahterevalli", "Seesaw"], octa: ["Düzgün Sekizyüzlü", "Octahedral"],
  hint: ["Modeli sürükleyerek çevirin. Bir atom seçin, sonra aşağıdan atom ekleyin. Bağa dokununca tekli, ikili, üçlü olur. Seçili atomdan başka atoma dokununca bağ kurulur.", "Drag to turn the model. Select an atom, then add one from below. Tap a bond for single, double, triple. Tap a second atom to join it."],
  flatHint: ["Atom seçin, sonra aşağıdan atom ekleyin. Bağa dokununca tekli, ikili, üçlü olur. Seçili atomdan başka atoma dokununca bağ kurulur. Atomlar sürüklenir.", "Select an atom, then add one from below. Tap a bond for single, double, triple. Tap a second atom to join it. Atoms can be dragged."],
  note: ["3B modelde açılar, elektron çiftlerinin birbirini itmesi (VSEPR) kuralıyla ve ölçülmüş değerlerle kurulur: metan 109,5°, amonyak 106,7°, su 104,5°. Listede olmayan moleküllerde açılar yaklaşıktır. Molekül gerçekte durmadan titreşir ve tekli bağların çevresinde döner. Açık formül düzlemde çizilir; oradaki açılar gerçek değildir. AXE gösteriminde A merkez atomu, X bağlı atomları, E ortaklanmamış çiftleri gösterir. Benzende bağların altısı da eşdeğerdir. Model yalnızca yüksüz atomların bağ sayısı kuralını bilir: CO, O₃, NO₂, HNO₃ gibi moleküller, iyonlar ve metaller bu kurala sığmaz. Bir molekülün çizilebilmesi onun gerçekte kararlı olduğu anlamına gelmez.", "In the 3D model the angles follow from the repulsion of electron pairs (VSEPR) and measured values: methane 109.5°, ammonia 106.7°, water 104.5°. For molecules that are not in the list they are approximate. Real molecules never stop vibrating and turn about their single bonds. The structural formula is flat; its angles are not the real ones. In AXE, A is the central atom, X the bonded atoms and E the lone pairs. In benzene all six bonds are equal. The model only knows how many bonds uncharged atoms make: CO, O₃, NO₂, HNO₃, ions and metals do not fit this rule. That a molecule can be drawn does not mean it is stable."],
};
const symbols = Object.keys(valences);
const fields = settings({ view: oneOf("balls", "space", "letters"), names: flag, angle: flag, pairs: flag });
const extras = { names: true, angle: true, pairs: false, eye: null };
const goodEye = (eye) => eye === null || (Array.isArray(eye) && eye.length === 6 && eye.every((v) => Number.isFinite(v) && Math.abs(v) < 60));
const water = molecules.find((one) => one.id === "water");
const put = (s, m, pick = null) => ({ ...s, atoms: m.atoms, bonds: m.bonds, pick, say: null });
const refuse = (s, e) => ({ ...s, say: e });
const index = (value, length) => Number.isInteger(value) && value >= 0 && value < length;
export const def = {
  id: "molecule",
  words,
  quiet: ["eye"],
  initial: () => ({ ...extras, atoms: water.atoms, bonds: water.bonds, pick: null, say: null, view: "balls", task: null }),
  check(saved) {
    const s = { ...extras, ...saved };
    return fields.check(s) && goodEye(s.eye) && good(s) && (s.pick === null || index(s.pick, s.atoms.length)) && (s.say === null || s.say === "most" || symbols.includes(s.say)) && (s.task === null || tasks.includes(s.task)) ? s : null;
  },
  reduce(s, action, value) {
    switch (action) {
      case "add": {
        if (!symbols.includes(value)) return s;
        if (s.atoms.length >= MOST) return refuse(s, "most");
        if (s.pick === null) return put(s, placed(s, value), s.atoms.length);
        if (roomOf(s, s.pick) < 1) return refuse(s, s.atoms[s.pick].e);
        // A chain goes on from the new atom, unless that can hold no more.
        return put(s, attached(s, s.pick, value), valences[value][0] > 1 ? s.atoms.length : s.pick);
      }
      case "pick": {
        if (value === null || value === s.pick) return s.pick === null && !s.say ? s : { ...s, pick: null, say: null };
        if (!index(value, s.atoms.length)) return s;
        const bound = s.pick === null || s.bonds.some(([a, b]) => (a === s.pick && b === value) || (b === s.pick && a === value));
        if (bound || roomOf(s, s.pick) < 1 || roomOf(s, value) < 1) return { ...s, pick: value, say: null };
        return put(s, joined(s, s.pick, value), value);
      }
      case "bond": return index(value, s.bonds.length) ? put(s, cycled(s, value), s.pick) : s;
      case "move": {
        if (!index(value?.n, s.atoms.length) || !Number.isFinite(value.x) || !Number.isFinite(value.y)) return s;
        const [x, y] = [Math.round(clamp(value.x, 20, WIDTH - 20)), Math.round(clamp(value.y, 20, HEIGHT - 20))];
        const old = s.atoms[value.n];
        return old.x === x && old.y === y ? s : { ...s, atoms: s.atoms.map((atom, n) => (n === value.n ? { ...atom, x, y } : atom)) };
      }
      case "fill": { const next = filled(s); return next.atoms.length === s.atoms.length ? s : put(s, next, s.pick); }
      case "remove": return s.pick === null ? s : put(s, without(s, s.pick));
      case "clear": return s.atoms.length ? put(s, { atoms: [], bonds: [] }) : s;
      case "example": { const one = molecules.find(({ id }) => id === value); return one ? { ...put(s, one), eye: null } : s; }
      case "eye": return goodEye(value) ? { ...s, eye: value } : s;
      case "task": { const rest = tasks.filter((id) => id !== s.task); return { ...put(s, { atoms: [], bonds: [] }), task: rest[Math.floor(Math.random() * rest.length)] }; }
      case "endTask": return s.task ? { ...s, task: null } : s;
      default: return fields.put(s, action, value);
    }
  },
  controls: (s, w) => [
    { id: "add", type: "choice", label: w("add"), value: "", options: symbols.map((id) => ({ id, label: id })) },
    { id: "fill", type: "button", label: w("fill"), main: true, disabled: !s.atoms.some((atom, n) => atom.e !== "H" && openOf(s, n) > 0) },
    { id: "remove", type: "button", label: w("remove"), icon: PiTrashBold, disabled: s.pick === null },
    { id: "clear", type: "button", label: w("clear"), icon: PiBroomBold, disabled: !s.atoms.length },
    { id: "task", type: "button", label: w("task"), icon: PiTargetBold },
    s.task ? { id: "endTask", type: "button", label: w("endTask"), icon: PiXBold } : null,
    s.task ? null : { id: "example", type: "choice", label: w("example"), value: recognise(s)?.id ?? "", options: [...(recognise(s) ? [] : [{ id: "", label: w("choose") }]), ...molecules].map((one) => (one.label ? one : { id: one.id, label: `${one.formula} ${said(one, w.site ?? w.lang)}` })) },
    ...fields.controls(s, w, ["view", s.view === "balls" && "angle", s.view === "balls" && "pairs", s.view !== "letters" && "names"]),
  ].filter(Boolean),
};

const make = async (stage, THREE) => (await import("./molecule3d")).default(stage, THREE);
make.warm = () => import("./molecule3d");
const below = (n) => (n > 1 ? String(n).replace(/\d/g, (d) => "₀₁₂₃₄₅₆₇₈₉"[d]) : "");

export default function Molecule() {

  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const live = !tool.watching;
  const parts = useMemo(() => partsOf({ atoms: s.atoms, bonds: s.bonds }).map((m) => ({ m, done: complete(m), known: complete(m) ? recognise(m) : null })), [s.atoms, s.bonds]);
  const nameOf = (one) => said(one, tool.lang);
  const open = s.atoms.reduce((sum, _, n) => sum + openOf(s, n), 0);
  const task = s.task && molecules.find((one) => one.id === s.task);
  const won = task && parts.some((part) => part.known?.id === s.task);
  const names = parts.filter((part) => part.done).map((part) => (part.known ? nameOf(part.known) : formulaOf(part.m)));
  const title = s.atoms.length && !open ? names.join(" + ") : null;
  const text = s.say ? (s.say === "most" ? w("most") : w("full", { e: s.say, n: valences[s.say].at(-1) })) : !s.atoms.length ? w("empty") : open ? w("open", { n: open }) : parts.every((part) => part.known) ? w("ok") : w("unknown");
  // Where the atoms stand does not change with where they are drawn.
  const key = JSON.stringify([s.atoms.map(({ e }) => e), s.bonds]);
  const places = useMemo(() => layout({ atoms: s.atoms, bonds: s.bonds }), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const spot = useMemo(() => angleSpot(s, s.pick, places), [key, s.pick, places]); // eslint-disable-line react-hooks/exhaustive-deps
  const data = useMemo(() => ({
    atoms: s.atoms.map(({ e }, n) => ({ e, at: places[n], open: openOf(s, n), chosen: n === s.pick })), bonds: s.bonds, space: s.view === "space", names: s.names, free: live, still: stillness(),
    angle: spot && s.angle ? { ...spot, text: `${number(spot.angle)}°` } : null,
    lobes: s.pairs ? s.atoms.flatMap((_, n) => freeWays(s, places, n).map((way) => ({ n, way }))) : [],
  }), [key, places, spot, s.pick, s.view, s.names, s.angle, s.pairs, live]); // eslint-disable-line react-hooks/exhaustive-deps
  const [wide, tall] = [0, 1].map((axis) => Math.max(1, ...places.map((at) => Math.hypot(at[axis], axis ? at[2] * 0.3 : at[2] * 0.4))));
  const edge = s.view === "space" ? 3.6 : 1.4;
  const home = { at: [0, 0, 0], far: Math.round(Math.max((wide * 2 + edge) * 0.55, tall * 2 + edge, 3.2) * 21) / 10, turn: -0.35, tilt: 0.22 };
  const pick = (id) => act(id[0] === "a" ? "pick" : "bond", Number(id.slice(1)));
  const flat = <Suspense fallback={null}><Flat s={s} act={act} w={w} live={live} /></Suspense>;
  return (
    <Lab tool={tool} without={["add"]} more={["names", "pairs"]} hint={w(s.view === "letters" ? "flatHint" : "hint")} note={w("note")}>
      {task && <div className="lab-sc-quiz" role="status" data-good={won || undefined}><span>{w("build")}</span><b>{nameOf(task)}</b><span>{task.formula}</span>{won && <em data-good>{w("done")}</em>}</div>}
      <p className="lab-sc-say" role="status" data-tone={s.say ? "bad" : undefined}>{title && <b>{title}</b>}<span>{text}</span></p>
      {s.view === "letters" ? flat : <Scene make={make} data={data} home={home} view={s.eye} onView={live ? (eye) => act("eye", eye) : undefined} onPick={live ? pick : undefined} tall={0.5} label={w("scene")} flat={flat} />}
      {live && <div className="lab-sc-atoms" role="group" aria-label={w("add")}>{symbols.map((e) => <button key={e} type="button" aria-label={`${w("add")}: ${e}`} style={{ background: colours[e][0], color: colours[e][1] }} onClick={() => act("add", e)}>{e}</button>)}</div>}
      {s.atoms.length > 0 && <Facts items={[{ label: w("formula"), value: parts.length < 4 ? parts.map(({ m, known }) => known?.formula ?? formulaOf(m)).join(" + ") : "…" }, { label: w("mass"), value: parts.length < 4 ? parts.map(({ m }) => `${number(massOf(m), 2)} u`).join(" + ") : "…" }, { label: w("atoms"), value: s.atoms.length }, spot?.name && { label: w("around", { e: s.atoms[spot.n].e }), value: `${w(spot.name)} · AX${below(spot.bound)}${spot.free ? `E${below(spot.free)}` : ""}` }]} />}
    </Lab>
  );
}
