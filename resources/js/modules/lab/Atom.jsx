/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./space3d.css";
import { lazy, Suspense, useMemo } from "react";
import { PiTargetBold, PiXBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import Scene, { has3D } from "../kit/Scene";
import { Controls } from "../kit/ui";
import useTool from "../kit/useTool";
import { chargeText, configText, filledOf, fitted, goalOf, isStable, MOST, orbitals, reached, shellsOf, TINT } from "./atom.logic";
import { Pics, Say } from "./chemParts";
import { elements } from "./periodic.data";
import { flag, oneOf, range, settings, within } from "./science.logic";
import { Facts, Lab, useRedraw } from "./scienceParts";
import { pick } from "../../words";

const Flat = lazy(() => import("./AtomFlat"));

const words = {
  p: ["Proton", "Protons"], n: ["Nötron", "Neutrons"], e: ["Elektron", "Electrons"], spin: ["Elektronlar Dönsün", "Moving Electrons"], ready: ["Örnek", "Example"], own: ["Kendi Atomum", "My Own Atom"],
  task: ["Görev Ver", "Give A Task"], nextTask: ["Yeni Görev", "New Task"], noTask: ["Görevi Kapat", "Close The Task"], build: ["Kurun: {name}, kütle numarası {mass}", "Build: {name}, mass number {mass}"], done: ["Doğru! {name} hazır.", "Right! {name} is ready."],
  none: ["Çekirdek Boş", "Empty Nucleus"], noneText: ["Element olması için en az bir proton gerekir.", "An element needs at least one proton."],
  neutral: ["nötr atom", "neutral atom"], cation: ["katyon: elektron vermiş, pozitif yüklü", "cation: it lost electrons and is positive"], anion: ["anyon: elektron almış, negatif yüklü", "anion: it gained electrons and is negative"],
  stable: ["Kararlı çekirdek", "Stable nucleus"], unstable: ["Kararsız çekirdek: bozunur ya da doğada bulunmaz", "Unstable nucleus: it decays or is not found in nature"],
  z: ["Atom Numarası", "Atomic Number"], a: ["Kütle Numarası", "Mass Number"], q: ["Yük", "Charge"], shells: ["Katmanlar", "Shells"], outer: ["Son Katmanda", "In The Outer Shell"],
  ident: ["Proton sayısı elementi, nötron sayısı izotopu, elektron sayısı yükü belirler.", "Protons decide the element, neutrons the isotope, electrons the charge."], ion: ["{name} İyonu", "{name} Ion"],
  scene: ["{name} atomunun katman modeli", "Shell model of {name}"],
  model: ["Model", "Model"], bohr: ["Katman (Bohr)", "Shells (Bohr)"], cloud: ["Elektron Bulutu", "Electron Cloud"], orbital: ["Orbital", "Orbital"], all: ["Tümü", "All"], config: ["Elektron Dizilimi", "Electron Configuration"],
  note: ["Katman (Bohr) modeli: elektronlar gerçekte belirli yörüngelerde dönmez, orbital denen bölgelerde bulunur. Çekirdek gerçekte atomdan yaklaşık 100 000 kat küçüktür; burada büyütülmüştür. İlk 20 elementin ilk iki değerlik kuralı (2, 8, 8, 2) kullanılır. Elektron bulutunda her nokta, elektronun bulunabileceği bir yerdir; noktaların sık olduğu yerde bulunma olasılığı yüksektir. Bulutların biçimi hidrojen benzeri orbitallerden hesaplanır, birbirine göre büyüklükleri ölçekli değildir.", "Shell (Bohr) model: real electrons do not run on fixed orbits but are found in regions called orbitals. A real nucleus is about 100,000 times smaller than the atom; it is enlarged here. The first 20 elements fill their shells as 2, 8, 8, 2. In the electron cloud every dot is a place where an electron could be met; where dots are dense the chance is high. The shapes are worked out from hydrogen-like orbitals; their sizes are not to scale with each other."],
};
const fields = settings({ p: range(0, MOST.p), n: range(0, MOST.n), e: range(0, MOST.e), spin: flag, model: oneOf("bohr", "cloud"), orbital: oneOf("all", ...orbitals) });
const extras = { model: "bohr", orbital: "all", eye: null };
const examples = { "H-1": [1, 0, 1], "He-4": [2, 2, 2], "C-12": [6, 6, 6], "C-14": [6, 8, 6], "O-16": [8, 8, 8], "Na⁺": [11, 12, 10], "Cl⁻": [17, 18, 18], "Ca²⁺": [20, 20, 18] };
const whole = (s) => [s.p, s.n, s.e].every(Number.isInteger);
export const def = {
  id: "atom",
  words,
  quiet: ["eye"],
  initial: () => ({ ...extras, p: 6, n: 6, e: 6, spin: true, goal: null }),
  check(saved) {
    const s = { ...extras, ...saved };
    return fields.check(s) && goodEye(s.eye) && whole(s) && s.e <= s.p + 3 && (s.goal === null || (whole(s.goal) && within(s.goal.p, 1, MOST.p) && within(s.goal.n, 0, MOST.n) && within(s.goal.e, 0, MOST.e))) ? s : null;
  },
  reduce(s, action, value) {
    switch (action) {
      case "p": case "n": case "e": { const next = fields.put(s, action, Math.round(value)); return next === s ? s : fitted(next); }
      case "eye": return goodEye(value) ? { ...s, eye: value } : s;
      case "model": { const next = fields.put(s, action, value); return next === s ? s : { ...next, eye: null }; }
      case "orbital": case "spin": return fields.put(s, action, value);
      case "ready": { if (!Object.hasOwn(examples, value)) return s; const [p, n, e] = examples[value]; return { ...s, p, n, e }; }
      case "task": { let goal = goalOf(); while (s.goal && goal.p === s.goal.p) goal = goalOf(); return { ...s, goal }; }
      case "noTask": return s.goal ? { ...s, goal: null } : s;
      default: return s;
    }
  },
  controls: (s, w) => [
    { id: "p", type: "step", label: w("p"), value: s.p, min: 0, max: MOST.p, step: 1 }, { id: "n", type: "step", label: w("n"), value: s.n, min: 0, max: MOST.n, step: 1 }, { id: "e", type: "step", label: w("e"), value: s.e, min: 0, max: Math.min(MOST.e, s.p + 3), step: 1 },
    { id: "task", type: "button", label: w(s.goal ? "nextTask" : "task"), icon: PiTargetBold, main: true }, s.goal && { id: "noTask", type: "button", label: w("noTask"), icon: PiXBold },
    { id: "ready", type: "choice", label: w("ready"), value: Object.keys(examples).find((id) => examples[id].join() === [s.p, s.n, s.e].join()) ?? "own", options: [{ id: "own", label: w("own") }, ...Object.keys(examples).map((id) => ({ id, label: id }))] },
    ...fields.controls(s, w, ["model"]),
    s.model === "cloud" && { id: "orbital", type: "choice", label: w("orbital"), value: filledOf(s.e)[s.orbital] ? s.orbital : "all", options: ["all", ...orbitals.filter((id) => filledOf(s.e)[id])].map((id) => ({ id, label: id === "all" ? w(id) : id })) },
    ...fields.controls(s, w, s.model === "bohr" ? ["spin"] : []),
  ].filter(Boolean),
};
const paints = { alkali: "#fecaca", alkaline: "#fed7aa", nonmetal: "#bbf7d0", halogen: "#a5f3fc", noble: "#ddd6fe", metalloid: "#d9f99d", post: "#cbd5e1" };
const make = async (stage, THREE) => (await import("./atom3d")).default(stage, THREE);
make.warm = () => import("./atom3d");
const goodEye = (eye) => eye === null || (Array.isArray(eye) && eye.length === 6 && eye.every((v) => Number.isFinite(v) && Math.abs(v) < 20));

export default function Atom() {
  const tool = useTool(def);
  const { state: s, act, w, lang } = tool;
  const live = !tool.watching;
  useRedraw(s.spin && !has3D());
  const t = s.spin ? (serverNow() / 1000) % 100000 : 0;
  const element = (p) => elements[p - 1];
  const nameOf = ({ p, e }) => { const own = pick(element(p), lang); return p === e ? own : w("ion", { name: own }); };
  const one = s.p ? element(s.p) : null;
  const charge = s.p - s.e;
  const shells = s.e ? shellsOf(s.e) : [];
  const filled = filledOf(s.e), cloud = s.model === "cloud";
  const data = useMemo(() => ({ p: s.p, n: s.n, shells: s.e ? shellsOf(s.e) : [], filled: filledOf(s.e), cloud: s.model === "cloud", only: filledOf(s.e)[s.orbital] ? s.orbital : "all", running: s.spin, read: () => (s.spin ? (serverNow() / 1000) % 100000 : 0) }), [s.p, s.n, s.e, s.model, s.orbital, s.spin]);
  const far = (shells.length < 3 ? 1.25 : 1) * [1.55, 1.55, 2.2, 2.85, 3.5][shells.length];
  const home = { at: [0, -0.1, 0], far: Math.round((far + 0.35) * 47) / 10, turn: 0, tilt: cloud ? 0.35 : 0.95, wide: 1.05 };
  const label = w("scene", { name: one ? nameOf(s) : "?" });
  const good = reached(s);
  const sign = (q) => `${one ? one.symbol : "?"}${q ? chargeText(q).replace(/\d/, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]).replace("+", "⁺").replace("−", "⁻") : ""}`;
  return (
    <Lab tool={tool} without={["p", "n", "e"]} more={["spin"]} note={w("note")} top={<div className="lab-ch-steppers"><Controls tool={tool} only={["p", "n", "e"]} /></div>}>
      {one ? <Say head={`${nameOf({ p: s.p, e: s.p })}-${s.p + s.n}`}>{w("ident")}</Say> : <Say head={w("none")} tone="bad">{w("noneText")}</Say>}
      <Pics side="0.72fr">
        <div className="lab-3d-atom">
          <Scene make={make} data={data} home={home} view={s.eye} onView={live ? (eye) => act("eye", eye) : undefined} tall={0.8} label={label} flat={<Suspense fallback={null}><Flat s={s} w={w} t={t} shells={shells} label={label} /></Suspense>}>
            <ul className="lab-3d-key">{s.model === "bohr" ? [["#e0322c", "p", s.p], ["#8796ab", "n", s.n], ["#2f6df0", "e", s.e]].map(([color, key, count]) => <li key={key} style={{ "--ink": color }}>{`${count} ${w(key)}`}</li>) : orbitals.filter((id) => filled[id]).map((id) => <li key={id} style={{ "--ink": TINT[id] }} data-off={!["all", id].includes(s.orbital) || undefined}>{`${id}: ${filled[id]}`}</li>)}</ul>
          </Scene>
        </div>
        <div className="lab-ch-side">
          {s.goal && <p className="lab-ch-task" role="status" data-good={good || undefined}>{w(good ? "done" : "build", { name: `${nameOf(s.goal)} (${element(s.goal.p).symbol}${s.goal.p === s.goal.e ? "" : ` ${chargeText(s.goal.p - s.goal.e)}`})`, mass: s.goal.p + s.goal.n })}</p>}
          {one && (
            <div className="lab-ch-tile" style={{ "--paint": paints[one.kind] ?? "#e2e8f0" }}>
              <span dir="ltr"><i>{s.p + s.n}</i><i>{s.p}</i><i>{chargeText(charge)}</i><b>{one.symbol}</b></span>
              <div><h3>{nameOf(s)}</h3><p>{`${sign(charge)}: ${w(charge > 0 ? "cation" : charge < 0 ? "anion" : "neutral")}`}</p><p>{w(isStable(s.p, s.n) ? "stable" : "unstable")}</p></div>
            </div>
          )}
          <Facts items={[{ label: w("z"), value: s.p, color: "#dc2626" }, { label: w("a"), value: `${s.p} + ${s.n} = ${s.p + s.n}` }, { label: w("q"), value: `${s.p} − ${s.e} = ${charge > 0 ? "+" : ""}${String(charge).replace("-", "−")}` }, { label: w("shells"), value: shells.join(" · ") || "—", color: "#1d4ed8" }, { label: w("outer"), value: shells.at(-1) ?? "—" }, cloud && { label: w("config"), value: configText(s.e) || "—" }].filter(Boolean)} />
        </div>
      </Pics>
    </Lab>
  );
}
