/* eslint-disable react-refresh/only-export-components */
import { PiArrowDownBold, PiHandGrabbingBold } from "react-icons/pi";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import { float, liquids, solids } from "./density.logic";
import { flag, oneOf, range, settings } from "./science.logic";
import { Arrow, Facts, Lab, Spot, T, useNumber } from "./scienceParts";

const words = {
  thing: ["Cisim", "Object"], cork: ["Mantar", "Cork"], pine: ["Çam Tahtası", "Pine Wood"], ice: ["Buz", "Ice"], plastic: ["Plastik (PE)", "Plastic (PE)"], rubber: ["Lastik", "Rubber"], stone: ["Taş (Granit)", "Stone (Granite)"], aluminium: ["Alüminyum", "Aluminium"], iron: ["Demir", "Iron"], gold: ["Altın", "Gold"], own: ["Kendi Cismim", "My Own Object"],
  liquid: ["Sıvı", "Liquid"], alcohol: ["Alkol", "Alcohol"], oil: ["Zeytinyağı", "Olive Oil"], water: ["Su", "Water"], sea: ["Deniz Suyu", "Sea Water"], honey: ["Bal", "Honey"], mercury: ["Cıva", "Mercury"],
  volume: ["Hacim (cm³)", "Volume (cm³)"], mass: ["Kütle (g)", "Mass (g)"], drop: ["Sıvıya Bırak", "Drop It In"], lift: ["Dışarı Al", "Take It Out"], arrows: ["Kuvvetleri Göster", "Show Forces"],
  objectDensity: ["Cismin Yoğunluğu", "Density Of The Object"], liquidDensity: ["Sıvının Yoğunluğu", "Density Of The Liquid"], displaced: ["Yer Değiştiren Sıvı", "Liquid Displaced"], weight: ["Ağırlık", "Weight"], buoyancy: ["Kaldırma Kuvveti", "Buoyant Force"], under: ["Sıvının İçindeki Bölüm", "Part Below The Surface"],
  floats: ["Yüzer", "It Floats"], floatsText: ["Cismin yoğunluğu sıvınınkinden küçük; kaldırma kuvveti ağırlığa eşit olur.", "The object is less dense than the liquid; the buoyant force equals its weight."], sinks: ["Batar", "It Sinks"], sinksText: ["Cismin yoğunluğu sıvınınkinden büyük; kaldırma kuvveti ağırlığı karşılayamaz.", "The object is denser than the liquid; the buoyant force cannot carry its weight."], hovers: ["Askıda Kalır", "It Hovers"], hoversText: ["Yoğunluklar eşit: cisim sıvının içinde olduğu yerde durur.", "The densities are equal: the object stays where it is in the liquid."],
  guess: ["Tahmin Edin: Yüzer Mi, Batar Mı?", "Guess: Will It Float Or Sink?"], guessText: ["Yoğunluk = kütle ÷ hacim", "Density = mass ÷ volume"], scene: ["{name} ve içinde sıvı olan kap", "{name} and a tank of liquid"],
  hint: ["Cisme dokununca sıvıya bırakılır.", "Tap the object to drop it into the liquid."], note: ["Oda sıcaklığındaki yaklaşık değerler kullanılır; ahşap, taş ve plastiğin yoğunluğu türüne göre değişir. Cisimler içi dolu küp kabul edilir; suyu çekmez ve erimezler. Çelik gemiler, içleri hava dolu olduğu için yüzer.", "Approximate values at room temperature; wood, stone and plastic vary by kind. Objects are solid cubes that soak up nothing and do not melt. Steel ships float because they are filled with air."],
};
const fields = settings({ thing: oneOf(...Object.keys(solids), "own"), liquid: oneOf(...Object.keys(liquids)), volume: range(50, 1000, 50), mass: range(50, 3000, 50), dropped: flag, arrows: flag });
const massOf = (s) => (s.thing === "own" ? s.mass : solids[s.thing] * s.volume);
export const def = {
  id: "density",
  words,
  initial: () => ({ thing: "pine", liquid: "water", volume: 500, mass: 400, dropped: true, arrows: true }),
  check: (s) => (fields.check(s) ? s : null),
  reduce(s, action, value) {
    if (action === "drop") return s.dropped ? s : { ...s, dropped: true };
    if (action === "lift") return s.dropped ? { ...s, dropped: false } : s;
    const next = fields.put(s, action, value);
    // Another object is a new question: it waits above the liquid.
    return next !== s && action === "thing" ? { ...next, dropped: false } : next;
  },
  controls: (s, w) => [
    s.dropped ? { id: "lift", type: "button", label: w("lift"), icon: PiHandGrabbingBold, main: true } : { id: "drop", type: "button", label: w("drop"), icon: PiArrowDownBold, main: true },
    ...fields.controls(s, w, ["thing", "liquid", "volume", s.thing === "own" && "mass", "arrows"]),
  ],
};

const looks = { cork: ["#d2a679", "#8a5a2b"], pine: ["#e0b878", "#96692e"], ice: ["#e0f5ff", "#7cc4e6"], plastic: ["#86efac", "#15803d"], rubber: ["#475569", "#1e293b"], stone: ["#a8a29e", "#57534e"], aluminium: ["#dbe2ea", "#7b8794"], iron: ["#7c8796", "#3c4655"], gold: ["#fcd34d", "#b7791f"], own: ["#c4b5fd", "#6d28d9"] };
const tints = { alcohol: "#d8ecff", oil: "#f3e08a", water: "#8ecdf5", sea: "#5cb3e8", honey: "#f0ab3c", mercury: "#b6c0cc" };
const CM = 13; // units of the drawing for a centimetre
const AREA = 250; // cm²: the floor of the tank
const LIQUID = 3000; // cm³ in it

export default function Density() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const mass = massOf(s);
  const dense = liquids[s.liquid];
  const at = float({ mass, volume: s.volume, liquid: dense });
  const edge = Math.cbrt(s.volume) * CM;
  const floor = 352;
  const high = ((LIQUID + (s.dropped ? at.displaced : 0)) / AREA) * CM;
  const surface = floor - high;
  // The middle of the cube.
  const y = !s.dropped ? 60 : at.state === "sinks" ? floor - edge / 2 : at.state === "hovers" ? surface + high / 2 : surface - edge / 2 + edge * at.part;
  const long = (newton) => 22 + Math.min(74, newton * 9);
  const [face, line] = looks[s.thing];
  const percent = new Intl.NumberFormat(tool.locale, { style: "percent", maximumFractionDigits: 0 });
  const slow = { transition: "all .9s cubic-bezier(.35,.05,.3,1)" };
  const shownLift = s.dropped ? at.lift : 0;
  return (
    <Lab tool={tool} drag={{ x: "volume", parts: { body: { x: "volume", y: { label: w(s.dropped ? "lift" : "drop"), value: s.dropped ? 0 : 1, min: 0, max: 1, step: 1, span: 3, set: (up) => act(up ? "lift" : "drop") } } } }} more={["arrows"]} hint={w("hint")} note={w("note")}>
      <p className="lab-sc-say" role="status">{s.dropped ? <><b>{w(at.state)}</b><span>{w(`${at.state}Text`)}</span></> : <><b>{w("guess")}</b><span>{w("guessText")}</span></>}</p>
      <Canvas width={720} height={370} label={w("scene", { name: w(s.thing) })}>
        <rect x="40" width="380" y={surface} height={high} fill={tints[s.liquid]} style={slow} />
        <line x1="40" x2="420" y1={surface} y2={surface} stroke="#fff" strokeWidth="3" opacity=".8" style={{ ...slow, transform: "none" }} />
        <path d={`M40 116V${floor}H420V116`} fill="none" stroke="#475569" strokeWidth="6" strokeLinejoin="round" />
        {[1, 2, 3, 4].map((litre) => { const at2 = floor - ((litre * 1000) / AREA) * CM; return <g key={litre}><line x1="40" x2="62" y1={at2} y2={at2} stroke="#475569" strokeWidth="2.5" /><T x="68" y={at2 + 5} anchor="start" size="s">{`${litre} L`}</T></g>; })}
        <g data-pull="body" style={{ ...slow, transform: `translate(250px, ${y}px)` }}>
          <Spot label={w(s.thing)} onPress={tool.watching ? null : () => act(s.dropped ? "lift" : "drop")}>
            <rect x={-edge / 2} y={-edge / 2} width={edge} height={edge} rx="7" fill={face} stroke={line} strokeWidth="3" opacity={s.thing === "ice" ? 0.9 : 1} />
            {s.thing === "pine" && [-0.25, 0, 0.25].map((n) => <path key={n} d={`M${-edge / 2 + 4} ${edge * n}q${edge / 4} -8 ${edge / 2} 0t${edge / 2 - 8} 0`} fill="none" stroke={line} strokeWidth="1.5" opacity=".6" />)}
            {(s.thing === "stone" || s.thing === "cork") && [[-0.2, -0.2], [0.22, 0.1], [-0.1, 0.25], [0.1, -0.3]].map(([a, b]) => <circle key={a} cx={edge * a} cy={edge * b} r={edge * 0.045} fill={line} opacity=".5" />)}
          </Spot>
          {s.arrows && <><Arrow x1={-8} y1={0} x2={-8} y2={Math.min(366 - y, long(at.weight))} color="#dc2626" width={7} head={17} />{shownLift > 0 && <Arrow x1={8} y1={0} x2={8} y2={-long(shownLift)} color="#15803d" width={7} head={17} />}</>}
        </g>
        <g transform="translate(470 0)">
          {[["objectDensity", at.density, face, line], ["liquidDensity", dense, tints[s.liquid], "#334155"]].map(([key, value, fill, edgeColor], n) => { const top = 74 + n * 112; const width = 12 + Math.min(1, Math.log10(1 + value) / Math.log10(20.3)) * 205; return <g key={key}><T x="0" y={top - 10} anchor="start" size="s">{w(key)}</T><rect y={top} width={width} height="26" rx="6" fill={fill} stroke={edgeColor} strokeWidth="2" /><T x="0" y={top + 48} anchor="start" color="#0f172a" style={{ fontWeight: 800 }} className="lab-sc-wide">{`${number(value, 2)} g/cm³`}</T></g>; })}
        </g>
      </Canvas>
      <Facts items={[{ label: w("mass").replace(" (g)", ""), value: `${number(mass, 0)} g` }, { label: w("weight"), value: `${number(at.weight, 2)} N`, color: "#dc2626" }, { label: w("buoyancy"), value: s.dropped ? `${number(at.lift, 2)} N` : "—", color: "#15803d" }, { label: w("displaced"), value: s.dropped ? `${number(at.displaced, 0)} cm³` : "—" }, { label: w("under"), value: s.dropped ? percent.format(at.part) : "—" }]} />
    </Lab>
  );
}
