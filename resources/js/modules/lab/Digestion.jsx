/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { lazy, Suspense, useEffect, useMemo } from "react";
import { PiArrowCounterClockwiseBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import Scene from "../kit/Scene";
import { bodyFile } from "./bodyFiles";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import { ease } from "./biology.logic";
import { Word } from "./biologyParts";
import { absorbed, broken, foods, middle, minutesAt, organAt, organs } from "./digestion.logic";
import { Food } from "./digestionParts";
import { clamp, elapsed, flag, goodClock, oneOf, settings, started, stopped } from "./science.logic";
import { Facts, Lab, runButton, runWords, useNumber, useRedraw } from "./scienceParts";

const words = {
  ...runWords,
  food: ["Besin", "Food"], bread: ["Ekmek", "Bread"], chicken: ["Tavuk", "Chicken"], cheese: ["Peynir", "Cheese"], beans: ["Kuru Fasulye", "Beans"], apple: ["Elma", "Apple"],
  again: ["Baştan Ye", "Eat Again"], organ: ["Organa Git", "Go To Organ"], at: ["Yolculuk (%)", "Journey (%)"], names: ["Adları Göster", "Show Names"], look: ["Görünüm", "View"], model: ["3B Model", "3D Model"], drawing: ["Çizim", "Drawing"], close: ["Lokmayı Yakından İzle", "Follow The Bite Closely"],
  mouth: ["Ağız", "Mouth"], gullet: ["Yemek Borusu", "Gullet"], stomach: ["Mide", "Stomach"], small: ["İnce Bağırsak", "Small Intestine"], large: ["Kalın Bağırsak", "Large Intestine"], liver: ["Karaciğer", "Liver"], gall: ["Safra Kesesi", "Gallbladder"], pancreas: ["Pankreas", "Pancreas"],
  mouthText: ["Dişler besini parçalar (mekanik sindirim), tükürük nişastayı parçalamaya başlar.", "Teeth crush the food (mechanical digestion) and saliva starts breaking down starch."],
  gulletText: ["Kaslar sırayla kasılıp lokmayı mideye iter. Burada sindirim olmaz.", "Muscles squeeze in turn and push the bite into the stomach. Nothing is digested here."],
  stomachText: ["Mide besini çalkalayıp bulamaç hâline getirir; mide öz suyu proteinleri parçalamaya başlar.", "The stomach churns the food into a pulp; gastric juice starts breaking down proteins."],
  smallText: ["Safra yağları küçük damlalara ayırır, enzimler sindirimi bitirir. Besinler villuslardan emilir.", "Bile splits fats into small drops and enzymes finish digestion. Nutrients are absorbed through the villi."],
  largeText: ["Su ve mineraller emilir. Posa ve sindirilemeyen lifler dışkı olarak atılır.", "Water and minerals are absorbed. Waste and undigested fibre leave the body as stool."],
  starch: ["Karbonhidrat", "Carbohydrate"], protein: ["Protein", "Protein"], fat: ["Yağ", "Fat"], starchEnd: ["Glikoz", "Glucose"], proteinEnd: ["Amino Asit", "Amino Acids"], fatEnd: ["Yağ Asidi, Gliserol", "Fatty Acids, Glycerol"],
  none: ["Bu besinde yok denecek kadar az", "Hardly any in this food"], done: ["Sindirilen", "Digested"], time: ["Geçen Süre (Yaklaşık)", "Time Passed (About)"], ph: ["Ortamın pH’ı", "pH Here"], helper: ["Etkili Olan", "What Works Here"], place: ["Neredeyiz", "Where We Are"],
  mouthHelp: ["Amilaz (Tükürük)", "Amylase (Saliva)"], gulletHelp: ["Kas Hareketi", "Muscle Movement"], stomachHelp: ["Pepsin, Mide Asidi", "Pepsin, Stomach Acid"], smallHelp: ["Safra, Lipaz, Tripsin", "Bile, Lipase, Trypsin"], largeHelp: ["Yararlı Bakteriler", "Helpful Bacteria"],
  acid: ["Asidik", "Acidic"], neutral: ["Nötre Yakın", "Near Neutral"], basic: ["Hafif Bazik", "Slightly Basic"], min: ["dk", "min"], hour: ["saat", "h"], scene: ["Sindirim sistemi; besin şimdi şurada: {name}", "The digestive system; the food is now in: {name}"],
  hint: ["Bir organa dokunun: lokma oraya gider.", "Tap an organ and the bite goes there."],
  note: ["3B model gerçek vücut taramalarından yapılmıştır (BodyParts3D, © The Database Center for Life Science, CC BY 4.0); besin ve salgılar büyütülerek gösterilir. Çizim basitleştirilmiştir: ince bağırsak gerçekte yaklaşık 6 metredir ve karaciğer midenin bir bölümünü örter. Süreler kişiye ve besine göre çok değişir; kalın bağırsakta bir gün ya da daha uzun sürebilir. Besin karaciğer, safra kesesi ve pankreasın içinden geçmez; bu organlar salgılarıyla yardım eder. Midede az miktarda yağ da sindirilir. Elmadaki karbonhidratın çoğu zaten basit şekerdir. Yüzdeler öğretim içindir. Tıbbi bilgi yerine geçmez.", "The 3D model is made from real body scans (BodyParts3D, © The Database Center for Life Science, CC BY 4.0); food and juices are shown enlarged. The drawing is simplified: the small intestine is really about 6 metres long and the liver covers part of the stomach. Times vary a lot with the person and the food; the large intestine can take a day or more. Food does not pass through the liver, gallbladder or pancreas; these help with their juices. A little fat is digested in the stomach too. Most of the carbohydrate in an apple is simple sugar already. The percentages are for teaching. This is not medical advice."],
};
const RATE = 2.2; // parts of the hundred in one second
const fields = settings({ food: oneOf(...Object.keys(foods)), names: flag, look: oneOf("model", "drawing"), close: flag });
const extras = { look: "model", close: true, turned: null };
const goodView = (view) => view === null || (Array.isArray(view) && view.length === 6 && view.every((v) => Number.isFinite(v) && Math.abs(v) < 200));
const atOf = (s, now) => clamp(elapsed(s.clock, now, RATE), 0, 100);
export const def = {
  id: "digestion",
  words,
  quiet: ["turned"],
  initial: () => ({ ...extras, food: "bread", names: true, clock: started(stopped(20), serverNow()) }),
  check(saved) {
    const s = { ...extras, ...saved };
    return fields.check(s) && goodView(s.turned) && goodClock(s.clock) && s.clock.at >= 0 && s.clock.at <= 100 ? s : null;
  },
  reduce(s, action, value) {
    const now = serverNow();
    const at = atOf(s, now);
    switch (action) {
      case "start": return s.clock.since === null ? { ...s, clock: started(stopped(at >= 100 ? 0 : at), now) } : s;
      case "pause": return s.clock.since === null ? s : { ...s, clock: stopped(at) };
      case "turned": return goodView(value) ? { ...s, turned: value } : s;
      case "close": case "look": { const next = fields.put(s, action, value); return next === s ? s : { ...next, turned: null }; }
      case "again": return { ...s, clock: started(stopped(0), now) };
      case "at": return Number.isFinite(value) ? { ...s, clock: stopped(clamp(value, 0, 100)) } : s;
      case "organ": return Object.hasOwn(organs, value) ? { ...s, clock: stopped(middle(value)) } : s;
      case "food": { const next = fields.put(s, action, value); return next === s ? s : { ...next, clock: started(stopped(0), now) }; }
      default: return fields.put(s, action, value);
    }
  },
  controls(s, w) {
    const at = atOf(s, serverNow());
    return [
      runButton(w, s.clock.since !== null && at < 100),
      { id: "again", type: "button", label: w("again"), icon: PiArrowCounterClockwiseBold },
      ...fields.controls(s, w, ["food"]),
      { id: "organ", type: "choice", label: w("organ"), value: organAt(at), options: Object.keys(organs).map((id) => ({ id, label: w(id) })) },
      { id: "at", type: "step", label: w("at"), value: Math.round(at), min: 0, max: 100, step: 1 },
      ...fields.controls(s, w, ["look", s.look === "model" && "close", "names"]),
    ];
  },
};

const dots = { starch: "#f59e0b", protein: "#8b5cf6", fat: "#eab308" };

// What happens to the molecules: a chain that is cut, and its pieces that are taken up.
function Chain({ y, w, id, amount, cut, gone, format }) {
  const has = amount > 1;
  const links = 9;
  const pieces = id === "fat" ? 3 : links;
  const color = dots[id];
  const dark = { starch: "#b45309", protein: "#5b21b6", fat: "#a16207" }[id];
  const open = (n) => ease(cut * pieces, n * 0.9, n * 0.9 + 0.9);
  return (
    <g transform={`translate(0 ${y})`}>
      <Word x="12" y="0" anchor="start" size={15} style={{ fontWeight: 700 }}>{w(id)}</Word><Word x="238" y="0" anchor="end" size={15} color={dark} style={{ fontWeight: 700 }}>{has ? format(cut) : ""}</Word>
      {!has && <Word x="12" y="30" anchor="start" size={13} soft>{w("none")}</Word>}
      {has && id !== "fat" && Array.from({ length: links }, (_, n) => {
        const k = open(n);
        const [x, top] = [24 + n * 25, 34 + (n % 2 ? 9 : -5) * k - gone * 6];
        return (
          <g key={n} opacity={1 - gone * 0.75}>
            {n < links - 1 && <path d={`M${x + 8} 34h9`} stroke={dark} strokeWidth="4" opacity={1 - open(n)} />}
            {id === "starch" ? <path d="M-11 0L-5.5 -9.5H5.5L11 0L5.5 9.5H-5.5Z" transform={`translate(${x} ${top}) rotate(${k * 30})`} fill={color} stroke={dark} strokeWidth="2" /> : <circle cx={x} cy={top} r="10" fill={["#8b5cf6", "#ec4899", "#14b8a6", "#6366f1"][(n * 3) % 4]} stroke={dark} strokeWidth="2" />}
          </g>
        );
      })}
      {has && id === "fat" && <g opacity={1 - gone * 0.75}><rect x="20" y="12" width="16" height="50" rx="7" fill="#fb923c" stroke="#9a3412" strokeWidth="2" />{[0, 1, 2].map((n) => <path key={n} d="M0 0q9 -9 18 0t18 0t18 0t18 0t18 0t18 0" transform={`translate(${37 + open(n) * 24} ${20 + n * 17}) scale(1.35 1)`} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" />)}</g>}
      {has && <><rect x="12" y={id === "fat" ? 72 : 56} width="226" height="7" rx="3.5" fill="#e2e8f0" /><rect x="12" y={id === "fat" ? 72 : 56} width={226 * cut} height="7" rx="3.5" fill={color} /><Word x="12" y={id === "fat" ? 95 : 79} anchor="start" size={13} soft>{`→ ${w(`${id}End`)}`}</Word></>}
    </g>
  );
}
const Flat = lazy(() => import("./digestionFlat"));
const make = async (stage, THREE) => (await import("./digestion3d")).default(stage, THREE);
make.warm = () => Promise.all([bodyFile("digestion"), import("./digestion3d")]);
const scan = ([x, y, z]) => [x * 10, (y - 1.19) * 10, (z - 0.02) * 10]; // as in ./digestion3d.js
const whole = { at: [0, 0.1, 0], far: 16, turn: 0.22, tilt: 0.06, wide: 1 };
const close = {
  mouth: { at: scan([0, 1.525, 0.05]), far: 5.2, turn: 0.85, tilt: 0.12, wide: 1 }, gullet: { at: scan([0, 1.35, 0]), far: 8.4, turn: 0.5, tilt: 0.05, wide: 1 }, stomach: { at: scan([0.02, 1.165, 0.04]), far: 5.4, turn: 0.15, tilt: 0.1, wide: 1 },
  small: { at: scan([0.005, 1.03, 0.04]), far: 6.6, turn: 0.1, tilt: 0.1, wide: 1 }, large: { at: scan([0, 0.995, 0.02]), far: 8, turn: 0.2, tilt: 0.1, wide: 1 },
};
const places = Object.fromEntries(Object.entries({ mouth: [0.01, 1.53, 0.08], gullet: [0.001, 1.38, -0.02], liver: [-0.07, 1.2, 0.08], gall: [-0.042, 1.14, 0.06], stomach: [0.07, 1.18, 0.085], pancreas: [0.03, 1.13, 0.045], small: [0.01, 1, 0.075], large: [0.085, 1.045, 0.03] }).map(([id, p]) => [id, scan(p)]));

export default function Digestion() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const now = serverNow();
  const at = atOf(s, now);
  const running = s.clock.since !== null && at < 100;
  useRedraw(running);
  const over = s.clock.since !== null && at >= 100 && !tool.watching;
  useEffect(() => { if (over) act("pause"); }, [over, act]);
  const here = organAt(at);
  const cut = broken(at);
  const data = useMemo(() => ({ read: () => { const done = atOf(s, serverNow()); return { at: done, here: organAt(done) }; }, food: s.food, running }), [s, running]);
  const press = tool.watching ? null : (id) => Object.hasOwn(organs, id) && act("organ", id);
  const names = s.names ? Object.entries(places).map(([id, place]) => ({ id, text: w(id), at: place, strong: id === here })) : [];
  const flat = <Suspense fallback={null}><Flat s={s} w={w} act={tool.watching ? null : act} at={at} here={here} running={running} clock={now} /></Suspense>;
  const percent = new Intl.NumberFormat(tool.locale, { style: "percent", maximumFractionDigits: 0 });
  const minutes = minutesAt(at);
  const ph = organs[here].ph;
  return (
    <Lab tool={tool} drag={{ x: "at" }} more={["names"]} without={["organ"]} hint={w("hint")} note={w("note")}>
      <p className="lab-sc-say" role="status" style={{ minHeight: "3.2rem" }}><b>{w(here)}</b><span>{w(`${here}Text`)}</span></p>
      <div className="lab-sc-split" style={{ "--side": "15rem" }}>
        {s.look === "model" ? <Scene make={make} data={data} home={s.close ? close[here] : whole} view={s.turned} onView={tool.watching ? undefined : (view) => act("turned", view)} names={names} onPick={press} tall={1} label={w("scene", { name: w(here) })} flat={flat} /> : flat}
        <Canvas width={250} height={420} label={`${w("starch")}, ${w("protein")}, ${w("fat")}`}>
          <circle cx="44" cy="40" r="32" fill="#fff7ed" /><g transform="translate(44 40)"><Food kind={s.food} /></g>
          <Word x="88" y="36" anchor="start" size={18} style={{ fontWeight: 700 }}>{w(s.food)}</Word><Word x="88" y="58" anchor="start" size={13} soft>{w("done")}</Word>
          {["starch", "protein", "fat"].map((id, n) => <Chain key={id} id={id} y={104 + n * 107} w={w} amount={foods[s.food][id]} cut={cut[id]} gone={absorbed(at)} format={(value) => percent.format(value)} />)}
        </Canvas>
      </div>
      <Facts items={[{ label: w("time"), value: minutes < 90 ? `${number(minutes, minutes < 2 ? 1 : 0)} ${w("min")}` : `${number(minutes / 60, 0)} ${w("hour")}` }, { label: w("helper"), value: w(`${here}Help`) }, { label: w("ph"), value: `${number(ph)} · ${w(ph < 5 ? "acid" : ph > 7.2 ? "basic" : "neutral")}` }]} />
    </Lab>
  );
}
