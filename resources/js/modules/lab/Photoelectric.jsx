/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./newscience.css";
import { lazy, useMemo } from "react";
import { PiHandPalmBold } from "react-icons/pi";
import Scene from "../kit/Scene";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import { Graph, line, Say } from "./chemParts";
import { colourOf, current, fastest, frequency, kindOf, limitOf, metals, MOST, photon, PLANCK } from "./photoelectric.logic";
import { oneOf, range, settings } from "./science.logic";
import { Facts, Lab, T, useNumber } from "./scienceParts";

const Flat = lazy(() => import("./photoelectricFlat"));
const words = {
  metal: ["Katodun Metali", "Metal Of The Cathode"], Cs: ["Sezyum", "Caesium"], K: ["Potasyum", "Potassium"], Na: ["Sodyum", "Sodium"], Ca: ["Kalsiyum", "Calcium"], Mg: ["Magnezyum", "Magnesium"], Zn: ["Çinko", "Zinc"], Cu: ["Bakır", "Copper"], Pt: ["Platin", "Platinum"],
  nm: ["Dalga Boyu (nm)", "Wavelength (nm)"], bright: ["Işık Şiddeti (%)", "Light Intensity (%)"], volts: ["Gerilim (V)", "Voltage (V)"], chart: ["Grafik", "Graph"], iv: ["Akım – Gerilim", "Current – Voltage"], kf: ["Enerji – Frekans", "Energy – Frequency"], halt: ["Akımı Durdur", "Stop The Current"],
  uv: ["Morötesi", "Ultraviolet"], violet: ["Mor", "Violet"], blue: ["Mavi", "Blue"], green: ["Yeşil", "Green"], yellow: ["Sarı", "Yellow"], orange: ["Turuncu", "Orange"], red: ["Kırmızı", "Red"], ir: ["Kızılötesi", "Infrared"],
  cathode: ["Katot: {name}", "Cathode: {name}"], anode: ["Anot", "Anode"], light: ["Işık: {name}", "Light: {name}"], supply: ["Gerilim", "Voltage"], ammeter: ["Ampermetre", "Ammeter"],
  none: ["Elektron Kopmaz", "No Electrons"], noneText: ["Fotonun enerjisi ({e} eV) eşik enerjisinden ({w} eV) küçük. Işığı ne kadar artırırsanız artırın elektron kopmaz.", "The energy of a photon ({e} eV) is below the work function ({w} eV). However bright the light, no electron comes out."],
  dark: ["Işık Yok", "No Light"], darkText: ["Işık şiddetini artırın.", "Turn the light up."],
  flows: ["Akım Var", "A Current Flows"], flowsText: ["Her foton bir elektrona enerjisini verir; eşik enerjisinden artan, elektronun hareket enerjisi olur.", "Each photon gives its energy to one electron; what is left after the work function becomes motion."],
  halted: ["Akım Durdu", "The Current Has Stopped"], haltedText: ["Ters gerilim en hızlı elektronları bile geri çevirir: bu, durdurma gerilimidir.", "The reverse voltage turns even the fastest electrons back: this is the stopping voltage."],
  photon: ["Fotonun Enerjisi", "Energy Of A Photon"], work: ["Eşik Enerjisi (Φ)", "Work Function (Φ)"], kinetic: ["En Büyük Kinetik Enerji", "Greatest Kinetic Energy"], stopping: ["Durdurma Gerilimi", "Stopping Voltage"], limit: ["Eşik Dalga Boyu", "Threshold Wavelength"], amps: ["Fotoelektrik Akım", "Photocurrent"],
  energy: ["Foton enerjisinin paylaşımı", "How the energy of the photon is shared"], voltAxis: ["Gerilim (V)", "Voltage (V)"], ampAxis: ["Akım (µA)", "Current (µA)"], freqAxis: ["Frekans (10¹⁴ Hz)", "Frequency (10¹⁴ Hz)"], energyAxis: ["Kinetik Enerji (eV)", "Kinetic Energy (eV)"], slope: ["Eğim = h (bütün metallerde aynı)", "Slope = h (the same for every metal)"],
  scene: ["Havası alınmış cam tüpte ışık alan katot ve karşısında anot", "A cathode lit in an empty glass tube, and an anode facing it"],
  hint: ["Önce kırmızı ışığı en parlak hâle getirin, sonra dalga boyunu kısaltın. Elektronları koparan parlaklık mı, renk mi?", "First make red light as bright as it gets, then shorten the wavelength. Is it brightness or colour that frees electrons?"],
  note: ["E = h·f, h = 6,626·10⁻³⁴ J·s = 4,136·10⁻¹⁵ eV·s; hf = Φ + Ek. Eşik enerjileri yaklaşık değerlerdir, yüzeyin temizliğine göre değişir. Işık şiddeti burada saniyedeki foton sayısını anlatır; gerçekte her foton elektron koparmaz. Akım değerleri ve akım eğrisinin biçimi temsilîdir; elektronlar gerçekte çok daha hızlıdır. Morötesi ışık gözle görülmez, mor çizilir. Metallerin temas gerilimi yok sayılır. Kısa dalga boylu morötesi ışık göze ve deriye zararlıdır; bu bir benzetimdir.", "E = h·f with h = 6.626·10⁻³⁴ J·s = 4.136·10⁻¹⁵ eV·s; hf = Φ + Ek. Work functions are approximate and depend on how clean the surface is. Intensity here means photons per second; in reality not every photon frees an electron. The size of the current and the shape of its curve are schematic; real electrons are far faster. Ultraviolet cannot be seen and is drawn violet. The contact voltage between the metals is ignored. Short ultraviolet harms eyes and skin; this is a simulation."],
};
const fields = settings({ metal: oneOf(...Object.keys(metals)), nm: range(150, 750, 5), bright: range(0, 100, 5), volts: range(-7, 7, 0.1), chart: oneOf("iv", "kf") });
export const def = {
  id: "photoelectric",
  words,
  initial: () => ({ metal: "Na", nm: 380, bright: 60, volts: 1, chart: "iv" }),
  check: (s) => (fields.check(s) ? s : null),
  reduce(s, action, value) {
    if (action === "halt") return fields.put(s, "volts", -Math.ceil(fastest(s.metal, s.nm) * 10 - 1e-9) / 10 || 0);
    return fields.put(s, action, value);
  },
  controls: (s, w) => [
    ...fields.controls(s, w, ["metal", "nm", "bright", "volts"]),
    { id: "halt", type: "button", label: w("halt"), icon: PiHandPalmBold, disabled: current(s) === 0 },
    ...fields.controls(s, w, ["chart"]),
  ],
};

const make = async (stage, THREE) => (await import("./photoelectric3d")).default(stage, THREE);
make.warm = () => import("./photoelectric3d");
const home = { at: [0, -0.17, 0], far: 12.3, turn: 0.24, tilt: 0.16, wide: 1.3 };

export default function Photoelectric() {
  const tool = useTool(def);
  const { state: s, w } = tool;
  const number = useNumber(tool);
  const K = fastest(s.metal, s.nm), E = photon(s.nm), { work, face } = metals[s.metal];
  const amps = current(s), colour = colourOf(s.nm);
  const minus = (text) => text.replace("-", "−");
  const voltText = `${minus(number(s.volts))} V`, ampText = `${number(amps, 2)} µA`;
  const { metal, nm, bright, volts } = s;
  const [voltName, ampName] = [w("supply"), w("ammeter")];
  const data = useMemo(() => ({ metal, nm, bright, volts, K, face, colour, voltText, ampText, voltName, ampName }), [metal, nm, bright, volts, K, face, colour, voltText, ampText, voltName, ampName]);
  const names = [{ id: "cathode", text: w("cathode", { name: w(s.metal) }), at: [-1.5, 0.72, 0] }, { id: "anode", text: w("anode"), at: [1.5, 0.6, 0] }, { id: "light", text: w("light", { name: w(kindOf(s.nm)) }), at: [0.6, 2.3, 1.5] }];
  const head = !bright ? "dark" : K <= 0 ? "none" : amps > 0 ? "flows" : "halted";
  const scale = 250 / 8.5;
  const volt = Array.from({ length: 141 }, (_, n) => -7 + n / 10);
  return (
    <Lab tool={tool} drag={{ x: "nm", y: "bright" }} hint={w("hint")} note={w("note")}>
      <Say head={w(head)} tone={head === "flows" ? "good" : head === "none" ? "bad" : undefined}>{w(`${head}Text`, { e: number(E, 2), w: number(work, 2) })}</Say>
      <div className="lab-ns-two" style={{ "--side": "17.5rem" }}>
        <div className="lab-ns-3d"><Scene make={make} data={data} home={home} names={names} tall={0.82} label={w("scene")} flat={<Flat data={data} names={names} label={w("scene")} />} /></div>
        <div className="lab-ns-side">
          <Canvas width={280} height={104} label={w("energy")} className="lab-ns-own">
            <T x="14" y="20" anchor="start" size="s">{`hf = ${number(E, 2)} eV`}</T>
            <rect x="14" y="27" width={E * scale} height="20" rx="5" fill={colour} stroke="#0f172a" strokeOpacity=".25" />
            <rect x="14" y="53" width={work * scale} height="20" rx="5" fill="#94a3b8" />
            {K > 0 && <rect x={14 + work * scale} y="53" width={K * scale} height="20" rx="5" fill="#16a34a" />}
            <T x="14" y="93" anchor="start" size="s" color="#475569">{`Φ = ${number(work, 2)} eV`}</T>
            <T x="266" y="93" anchor="end" size="s" color={K > 0 ? "#15803d" : "#b91c1c"}>{K > 0 ? `Ek = ${number(K, 2)} eV` : "hf < Φ"}</T>
          </Canvas>
          <Canvas width={280} height={212} label={w(s.chart)} className="lab-ns-own">
            {s.chart === "iv" ? (
              <Graph x={34} y={32} w={232} h={130} x0={-7} x1={7} y1={10} stepX={3.5} stepY={2} nameX={w("voltAxis")} nameY={w("ampAxis")} number={(v) => minus(number(v))}>
                {(X, Y) => (
                  <>
                    <path d={`M${X(0)} ${Y(0)}V${Y(MOST)}`} stroke="#94a3b8" strokeDasharray="4 4" />
                    <polyline points={line(volt.map((v) => [X(v), Y(current({ ...s, volts: v }))]))} fill="none" stroke="rgb(var(--brand-600))" strokeWidth="3" />
                    {K > 0 && K <= 7 && <><circle cx={X(-K)} cy={Y(0)} r="4.5" fill="#fff" stroke="#b91c1c" strokeWidth="2.5" /><T x={Math.max(X(-K) - 7, 82)} y={Y(0) - 8} anchor="end" size="s" color="#b91c1c" halo>{`−${number(K, 2)} V`}</T></>}
                    <circle cx={X(volts)} cy={Y(amps)} r="7" fill="#dc2626" stroke="#fff" strokeWidth="2.5" />
                  </>
                )}
              </Graph>
            ) : (
              <Graph x={34} y={32} w={232} h={130} x0={0} x1={20} y1={6.5} stepX={5} stepY={1} nameX={w("freqAxis")} nameY={w("energyAxis")} number={(v) => number(v)}>
                {(X, Y) => {
                  const own = (id) => { const f0 = metals[id].work / PLANCK / 1e14; return [[X(f0), Y(0)], [X(20), Y(Math.min(6.5, PLANCK * 20e14 - metals[id].work))]]; };
                  return (
                    <>
                      {Object.keys(metals).map((id) => <polyline key={id} points={line(own(id))} fill="none" stroke={id === s.metal ? "rgb(var(--brand-600))" : "#cbd5e1"} strokeWidth={id === s.metal ? 3.5 : 1.5} />)}
                      <T x={X(0) + 6} y={Y(6.5) + 12} anchor="start" size="s" soft>{w("slope")}</T>
                      <circle cx={X(frequency(nm))} cy={Y(K)} r="7" fill="#dc2626" stroke="#fff" strokeWidth="2.5" />
                    </>
                  );
                }}
              </Graph>
            )}
          </Canvas>
        </div>
      </div>
      <Facts items={[{ label: w("amps"), value: ampText }, { label: w("kinetic"), value: `${number(K, 2)} eV`, color: "#16a34a" }, { label: w("stopping"), value: `${number(K, 2)} V` }, { label: w("limit"), value: `${number(limitOf(s.metal), 0)} nm` }]} />
    </Lab>
  );
}
