/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./space3d.css";
import { lazy, Suspense, useMemo } from "react";
import { PiArrowCounterClockwiseBold, PiArrowLeftBold, PiArrowRightBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import Scene, { has3D } from "../kit/Scene";
import useTool from "../kit/useTool";
import { bonds, gapOf, isIonic, looks, pauling, pictureOf, typeOf, valence } from "./bonding.logic";
import { chem, ease, raisedText } from "./chem.logic";
import { Pic, Pics, Say } from "./chemParts";
import { oneOf, settings, within } from "./science.logic";
import { molecules } from "./molecule.logic";
import { angleSpot, freeWays, layout } from "./moleculeShape";
import { Facts, Lab, T, useNumber, useRedraw } from "./scienceParts";

const Flat = lazy(() => import("./BondingFlat"));

const words = {
  kind: ["Madde", "Substance"], next: ["Sonraki Adım", "Next Step"], back: ["Önceki Adım", "Previous Step"], first: ["Baştan", "From The Start"],
  ionic: ["İyonik", "Ionic"], polar: ["Polar Kovalent", "Polar Covalent"], nonpolar: ["Apolar Kovalent", "Nonpolar Covalent"],
  step0: ["Ayrı Atomlar", "Separate Atoms"], step1: ["Yaklaşma", "Coming Closer"], step2i: ["Elektron Alışverişi", "Electrons Move Over"], step2c: ["Elektron Ortaklığı", "Electrons Are Shared"], step3: ["Bağ Kuruldu", "Bonded"],
  apartI: ["{m} son katmanında {a} elektron taşır, {x} son katmanında {b}.", "{m} has {a} electrons in its outer shell, {x} has {b}."], apartC: ["Noktalar son katmandaki (değerlik) elektronlardır.", "The dots are the electrons of the outer (valence) shell."],
  nearI: ["Metal elektron vermeye, ametal almaya yatkındır.", "The metal tends to give electrons and the non-metal to take them."], nearC: ["İki ametal: ikisi de elektron vermek istemez.", "Two non-metals: neither will give its electrons away."],
  giveI: ["{m} elektron verir ve {mi} olur; {x} elektron alır ve {xi} olur.", "{m} gives electrons and becomes {mi}; {x} takes them and becomes {xi}."], giveC: ["Atomlar elektronlarını ortak kullanır: her çift bir bağdır.", "The atoms share electrons: every pair is one bond."],
  step4i: ["Kristal Örgü", "Crystal Lattice"], step4c: ["Gerçek Biçimi", "Its True Shape"],
  trueI: ["Gerçek tuzda molekül yoktur: iyonlar her yönde düzenle sıralanır. Kristali sürükleyerek çevirin.", "A real salt has no molecules: the ions line up in order in every direction. Drag to turn the crystal."], trueC: ["Elektron çiftleri birbirini iter; molekül uzayda bu biçimi alır. Sarı loblar ortaklaşmamış çiftlerdir. Sürükleyerek çevirin.", "Electron pairs push each other away, and the molecule takes this shape in space. Yellow lobes are lone pairs. Drag to turn it."],
  doneI: ["Zıt yüklü iyonlar birbirini çeker; bu çekime iyonik bağ denir.", "Opposite charges attract: this is the ionic bond."], doneC: ["Her atomun son katmanı doldu (H için 2, ötekiler için 8).", "Every outer shell is full (2 for H, 8 for the others)."],
  single: ["Tekli", "Single"], double: ["İkili", "Double"], triple: ["Üçlü", "Triple"], type: ["Bağ Türü", "Kind Of Bond"], pairs: ["Ortak Çift", "Shared Pairs"], moved: ["Verilen Elektron", "Electrons Given"], gap: ["Elektronegatiflik Farkı", "Electronegativity Difference"],
  crystal: ["Kristal Örgü", "Crystal Lattice"], lowApolar: ["Apolar", "Nonpolar"], lowPolar: ["Polar", "Polar"], lowIonic: ["İyonik", "Ionic"], ownElectron: ["{e} elektronu", "{e} electron"], scene: ["{name}: {step}", "{name}: {step}"],
  NaCl: ["Sodyum Klorür (Sofra Tuzu)", "Sodium Chloride (Table Salt)"], MgO: ["Magnezyum Oksit", "Magnesium Oxide"], CaCl2: ["Kalsiyum Klorür", "Calcium Chloride"], H2: ["Hidrojen Gazı", "Hydrogen Gas"], Cl2: ["Klor Gazı", "Chlorine Gas"], O2: ["Oksijen Gazı", "Oxygen Gas"], N2: ["Azot Gazı", "Nitrogen Gas"], HCl: ["Hidrojen Klorür", "Hydrogen Chloride"], H2O: ["Su", "Water"], NH3: ["Amonyak", "Ammonia"], CH4: ["Metan", "Methane"], CO2: ["Karbondioksit", "Carbon Dioxide"],
  note: ["Yalnızca değerlik elektronları çizilir; ilk dört adımda atomlar yan yana düz durur, büyüklükler ölçekli değildir. Son adımda molekülün açıları ve kristalin düzeni gerçektir; kristalde iyonlar, içi görünsün diye küçültülmüştür ve çizgiler bağ değil komşuluktur. Elektronegatiflik farkı için 0,4 ve 1,7 sınırları yaklaşıktır. CO₂'de bağlar polardır ama molekül simetrik olduğundan bütünü apolardır.", "Only valence electrons are drawn; in the first four steps the atoms lie flat and sizes are not to scale. In the last step the angles of the molecule and the order of the crystal are real; the ions are drawn smaller so that the inside is seen, and the lines show neighbours, not bonds. The limits 0.4 and 1.7 for the electronegativity difference are approximate. The bonds of CO₂ are polar, but the symmetrical molecule as a whole is not."],
};
const fields = settings({ kind: oneOf(...Object.keys(bonds)) });
const LAST = 4;
const TIME = 1.5;
export const def = {
  id: "bonding",
  words,
  quiet: ["eye"],
  initial: () => ({ eye: null, kind: "NaCl", step: 2, since: serverNow() }),
  check(saved) {
    const s = { eye: null, ...saved };
    return fields.check(s) && goodEye(s.eye) && Number.isInteger(s.step) && within(s.step, 0, LAST) && within(s.since, 0, 1e15) ? s : null;
  },
  reduce(s, action, value) {
    const to = (step) => (step < 0 || step > LAST ? s : { ...s, step, since: serverNow(), eye: null });
    switch (action) {
      case "next": return to(s.step + 1);
      case "back": return s.step ? { ...s, step: s.step - 1, since: 0, eye: null } : s;
      case "first": return to(0);
      case "kind": { const next = fields.put(s, action, value); return next === s ? s : { ...next, step: 0, since: 0, eye: null }; }
      case "eye": return goodEye(value) ? { ...s, eye: value } : s;
      default: return s;
    }
  },
  controls: (s, w) => [
    { id: "next", type: "button", label: w("next"), icon: PiArrowRightBold, main: true, disabled: s.step === LAST },
    { id: "back", type: "button", label: w("back"), icon: PiArrowLeftBold, disabled: !s.step }, { id: "first", type: "button", label: w("first"), icon: PiArrowCounterClockwiseBold, disabled: !s.step },
    ...fields.controls(s, w, ["kind"], { kind: (id) => `${chem(id)} · ${w(id)}` }),
  ],
};
const make = async (stage, THREE) => (await import("./bonding3d")).default(stage, THREE);
make.warm = () => import("./bonding3d");
const goodEye = (eye) => eye === null || (Array.isArray(eye) && eye.length === 6 && eye.every((v) => Number.isFinite(v) && Math.abs(v) < 20));
const shapes = { H2: "hydrogen", Cl2: "chlorine", O2: "oxygen", N2: "nitrogen", HCl: "hcl", H2O: "water", NH3: "ammonia", CH4: "methane", CO2: "co2" };
const ion = (e, charge) => `${e}${raisedText(`${Math.abs(charge) > 1 ? Math.abs(charge) : ""}${charge > 0 ? "+" : "-"}`)}`;

// What the picture shows at a part of the way (0 to 1) through the step.
function stateOf(s, way) {
  const one = bonds[s.kind], ionic = isIonic(s.kind);
  const near = ionic ? (s.step < 1 ? 0 : s.step === 1 ? way * 0.4 : s.step === 2 ? 0.4 : 0.4 + way * 0.6) : s.step < 1 ? 0 : s.step === 1 ? way : 1;
  const given = s.step < 2 ? 0 : s.step === 2 ? way : 1;
  const { atoms, electrons } = pictureOf(s.kind, near, given);
  const far = ionic ? 0 : (one.mid === "H" ? 36 : 50) - 12;
  const glow = ionic ? [] : one.around.map(([, deg, many]) => ({ deg, many, at: [Math.cos((deg * Math.PI) / 180) * far + atoms[0].at[0], Math.sin((deg * Math.PI) / 180) * far + atoms[0].at[1]] }));
  return { atoms, electrons, given, glow };
}

export default function Bonding() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const live = !tool.watching;
  const passed = (serverNow() - s.since) / 1000;
  const way = ease(passed / TIME);
  useRedraw(!has3D() && (passed < TIME + 0.1 || s.step >= 3));
  // The captions follow the steps; the 3D picture reads the time itself.
  const one = bonds[s.kind];
  const ionic = isIonic(s.kind);
  const { atoms, electrons, given } = stateOf(s, way);
  const type = typeOf(s.kind);
  const charge = ionic ? valence[one.metal] : 0;
  const pairs = ionic ? 0 : one.around[0][2];
  const vars = ionic ? { m: one.metal, x: one.non, a: charge, b: valence[one.non], mi: ion(one.metal, charge), xi: ion(one.non, -charge / one.sides.length) } : {};
  const head = w(s.step % 2 || !s.step ? `step${s.step}` : `step${s.step}${ionic ? "i" : "c"}`);
  const text = w(`${["apart", "near", "give", "done", "true"][s.step]}${ionic ? "I" : "C"}`, vars);
  const diff = gapOf(s.kind);
  const label = w("scene", { name: chem(s.kind), step: head });
  const data = useMemo(() => {
    const own = bonds[s.kind], salt = isIonic(s.kind), done = s.step === LAST, moving = s.since > 0 && !done;
    const charges = salt ? { [own.metal]: ion(own.metal, valence[own.metal]), [own.non]: ion(own.non, -valence[own.metal] / own.sides.length) } : {};
    let shape = null;
    if (done && !salt) {
      const m = molecules.find(({ id }) => id === shapes[s.kind]), places = layout(m), spot = m.atoms.length > 2 ? angleSpot(m, null, places) : null;
      shape = { atoms: m.atoms.map(({ e }, n) => ({ e, at: places[n], open: 0 })), bonds: m.bonds, names: true, still: true, angle: spot && { ...spot, text: `${number(spot.angle)}°` }, lobes: m.atoms.flatMap((_, n) => freeWays(m, places, n).map((to) => ({ n, way: to }))) };
    }
    return { kind: s.kind, ionic: salt, done, charges, looks, shape, running: moving, read: () => stateOf(s, ease((serverNow() - s.since) / 1000 / TIME)) };
  }, [s.kind, s.step, s.since, tool.lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const many = ionic ? one.sides.length + 1 : one.around.length + 1;
  const home = s.step === LAST ? { at: [0, ionic ? -0.25 : -0.1, 0], far: ionic ? (many > 2 ? 11 : 12.6) : many > 2 ? 6.4 : 5.6, turn: -0.5, tilt: 0.28, wide: 1.1 } : { at: [0, -0.15, 0], far: ionic ? (many > 2 ? 12.6 : 8.8) : many === 5 ? 10.6 : many > 2 ? 9.6 : 7.4, turn: 0, tilt: 0.16, wide: 1.5 };
  return (
    <Lab tool={tool} note={w("note")}>
      <Say head={head}>{text}</Say>
      <Pics side="16rem">
        <div className="lab-3d-steps">
          <Scene make={make} data={data} home={home} view={s.eye} onView={live ? (eye) => act("eye", eye) : undefined} tall={0.66} label={label}
            flat={<Suspense fallback={null}><Flat kind={s.kind} step={s.step} w={w} way={way} given={given} ionic={ionic} charge={charge} atoms={atoms} electrons={electrons} label={label} /></Suspense>} />
          <ol aria-hidden="true">{Array.from({ length: LAST + 1 }, (_, n) => <li key={n} data-on={n === s.step || undefined} />)}</ol>
        </div>
        <div className="lab-ch-side">
          <div className="lab-ch-name"><b>{chem(s.kind)}</b><span>{w(s.kind)}</span></div>
          <Facts items={[{ label: w("type"), value: w(type) }, ionic ? { label: w("moved"), value: charge } : { label: w("pairs"), value: `${one.around.length > 1 ? `${one.around.length} × ` : ""}${pairs} · ${w(["single", "double", "triple"][pairs - 1])}` }]} />
          <Pic width={256} height={136} label={`${w("gap")}: ${number(diff, 2)}`}>
            <T x="14" y="24" anchor="start" size="s" soft>{w("gap")}</T>
            <T x="14" y="49" anchor="start" size="l">{ionic ? `${number(pauling[one.non], 2)} − ${number(pauling[one.metal], 2)} = ${number(diff, 2)}` : `${number(Math.max(pauling[one.mid], pauling[one.around[0][0]]), 2)} − ${number(Math.min(pauling[one.mid], pauling[one.around[0][0]]), 2)} = ${number(diff, 2)}`}</T>
            {[[0, 0.4, "#bbf7d0"], [0.4, 1.7, "#fde68a"], [1.7, 3, "#fecaca"]].map(([a, b, fill]) => <rect key={a} x={14 + (a / 3) * 228} y="80" width={((b - a) / 3) * 228} height="18" fill={fill} />)}
            <path d={`M${14 + (diff / 3) * 228} 77l-8 -12h16z`} fill="#0f172a" />
            <T x="14" y="120" anchor="start" size="s">{w("lowApolar")}</T><T x="106" y="120" size="s">{w("lowPolar")}</T><T x="242" y="120" anchor="end" size="s">{w("lowIonic")}</T>
          </Pic>
        </div>
      </Pics>
    </Lab>
  );
}
