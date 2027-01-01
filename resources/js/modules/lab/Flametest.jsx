/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { PiFireBold, PiHandPalmBold, PiQuestionBold, PiXBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import Strip from "../kit/Strip";
import useTool from "../kit/useTool";
import { chem, ease, mixed, pseudo } from "./chem.logic";
import { Flame, Pic, Pics, Say, useIds } from "./chemParts";
import { lightOf, salts } from "./flametest.data";
import { flag, oneOf, settings, within } from "./science.logic";
import { Arrow, Lab, T, useRedraw } from "./scienceParts";
import { pick } from "../../words";

const words = {
  salt: ["Tuz", "Salt"], burn: ["Aleve Tut", "Hold In The Flame"], out: ["Alevden Çek", "Take It Out"], glass: ["Kobalt Camı", "Cobalt Glass"], secret: ["Gizli Tuz", "Mystery Salt"], nextSecret: ["Yeni Gizli Tuz", "New Mystery Salt"], stop: ["Bulmacayı Kapat", "Close The Puzzle"],
  ready: ["Hangi Renk Çıkacak?", "Which Colour Will It Be?"], readyText: ["Teldeki {name} tuzunu aleve tutun.", "Hold the {name} salt on the wire in the flame."], flameOf: ["{name}: {colour} Alev", "{name}: {colour} Flame"], guess: ["Bu Hangi Element?", "Which Element Is This?"], guessText: ["Alevin rengine ve çizgilere bakın, aşağıdan elementi seçin.", "Look at the flame and the lines and choose the element below."],
  wrong: ["{name} Değil", "Not {name}"], wrongText: ["Çizgilerin yerini karşılaştırıp yeniden deneyin.", "Compare where the lines are and try again."], right: ["Doğru: {name}!", "Right: {name}!"],
  spectrum: ["Işığın Tayfı", "Spectrum Of The Light"], why: ["Isınan atomların elektronları üst katmana çıkar, geri inerken belirli renkte ışık yayar. Her elementin çizgileri kendine özgüdür.", "Heat lifts electrons to a higher level; falling back, they give off light of certain colours. Every element has lines of its own."], energy: ["Düşük Enerji", "Low Energy"], up: ["Isı", "Heat"], down: ["Işık", "Light"], nm: ["Dalga Boyu (nm)", "Wavelength (nm)"],
  scene: ["Bek alevine tutulan tel: {colour}", "A wire held in a burner flame: {colour}"], plain: ["Mavi Alev", "Blue Flame"], hidden: ["Gizli Tuz", "Mystery Salt"],
  sim: ["Bu bir benzetimdir; evde denemeyin.", "This is a simulation; do not try it at home."],
  note: ["Yalnızca en güçlü çizgiler yaklaşık yerlerinde gösterilir; kalsiyum, stronsiyum, baryum, bakır ve borda bunların bir bölümü geniş bantlardır. Tel her denemeden önce hidroklorik aside batırılıp alevde temizlenir. Ekranın renkleri gerçek alevi tam veremez. Potasyumun 767 nm çizgisi gözün görebileceği sınırdadır. Alev ve tuzlarla gerçek deney yalnız laboratuvarda, gözlükle yapılır.", "Only the strongest lines are shown, at their approximate places; for calcium, strontium, barium, copper and boron some of them are really broad bands. Before each test the wire is dipped in hydrochloric acid and cleaned in the flame. A screen cannot show the true colour of a flame. The 767 nm line of potassium is at the limit of what the eye sees. Real experiments with flames and salts belong in a laboratory, with goggles."],
};
const ids = Object.keys(salts);
const fields = settings({ salt: oneOf(...ids), lit: flag, glass: flag });
export const def = {
  id: "flametest",
  words,
  initial: () => ({ salt: "sr", lit: true, glass: false, at: serverNow(), quiz: null }),
  check: (s) => (fields.check(s) && within(s.at, 0, 1e15) && (s.quiz === null || (s.quiz && Array.isArray(s.quiz.wrong) && s.quiz.wrong.length <= ids.length && s.quiz.wrong.every((id) => ids.includes(id)) && typeof s.quiz.done === "boolean")) ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    switch (action) {
      case "burn": return s.lit ? s : { ...s, lit: true, at: now };
      case "out": return s.lit ? { ...s, lit: false, at: now } : s;
      case "secret": { const others = ids.filter((id) => id !== s.salt); return { ...s, salt: others[Math.floor(Math.random() * others.length)], lit: true, at: now, glass: false, quiz: { wrong: [], done: false } }; }
      case "stop": return s.quiz ? { ...s, quiz: null } : s;
      case "salt": {
        if (!ids.includes(value)) return s;
        if (!s.quiz || s.quiz.done) return value === s.salt && !s.quiz ? s : { ...s, salt: value, quiz: null, at: now };
        if (value === s.salt) return { ...s, quiz: { ...s.quiz, done: true } };
        return s.quiz.wrong.includes(value) ? s : { ...s, quiz: { ...s.quiz, wrong: [...s.quiz.wrong, value] } };
      }
      default: return fields.put(s, action, value);
    }
  },
  controls(s, w) {
    const hidden = s.quiz && !s.quiz.done;
    return [
      s.lit ? { id: "out", type: "button", label: w("out"), icon: PiHandPalmBold, main: !hidden } : { id: "burn", type: "button", label: w("burn"), icon: PiFireBold, main: true },
      { id: "secret", type: "button", label: w(s.quiz ? "nextSecret" : "secret"), icon: PiQuestionBold }, s.quiz && { id: "stop", type: "button", label: w("stop"), icon: PiXBold }, ...fields.controls(s, w, ["glass"]),
      { id: "salt", type: "choice", label: w("salt"), value: hidden ? "hidden" : s.salt, options: [...(hidden ? [{ id: "hidden", label: w("hidden") }] : []), ...ids.map((id) => ({ id, label: `${pick(salts[id].names, w.site ?? w.lang)} (${chem(salts[id].formula)})` }))] },
    ].filter(Boolean);
  },
};
const BLUE = ["#2563eb", "#60a5fa", "#dbeafe"];
const X = (nm) => 20 + ((nm - 390) / 400) * 340;

export default function Flametest() {
  const tool = useTool(def);
  const { state: s, act, w, lang } = tool;
  const id = useIds();
  useRedraw(true);
  const now = serverNow();
  const t = (now / 1000) % 10000;
  const passed = (now - s.at) / 1000;
  const way = s.lit ? ease(passed / 0.9) : 1 - ease(passed / 0.7);
  const glow = s.lit ? ease((passed - 0.5) / 1) : 1 - ease(passed / 0.5);
  const one = salts[s.salt];
  const hidden = s.quiz && !s.quiz.done;
  const last = s.quiz?.wrong.at(-1);
  // Cobalt glass takes the yellow away: of sodium almost nothing is left, of potassium a pink.
  const seen = s.glass ? { na: ["#23346f", "#34509a", "#5b78c9"], k: ["#c026a3", "#e05ac8", "#f6c6ee"] }[s.salt] ?? one.flame.map((color) => mixed(color, "#4338ca", 0.55)) : one.flame;
  const colours = BLUE.map((color, n) => mixed(s.glass ? mixed(color, "#1e3a8a", 0.4) : color, seen[n], glow));
  const passes = (nm) => !s.glass || nm < 480 || nm > 690;
  const loop = 200 + (1 - way) * 110;
  const head = hidden ? (last ? w("wrong", { name: pick(salts[last].names, lang) }) : w("guess")) : s.quiz ? w("right", { name: pick(one.names, lang) }) : glow > 0.5 ? w("flameOf", { name: pick(one.names, lang), colour: pick(one.colour, lang) }) : w("ready");
  const text = hidden ? w(last ? "wrongText" : "guessText") : glow > 0.5 || s.quiz ? pick(one.use, lang) : w("readyText", { name: pick(one.names, lang) });
  return (
    <Lab tool={tool} drag={{ x: { label: w(s.lit ? "out" : "burn"), value: s.lit ? 1 : 0, min: 0, max: 1, step: 1, span: -3, set: (lit) => act(lit ? "burn" : "out") } }} without={["salt"]} note={`${w("sim")} ${w("note")}`}
      top={<Strip current={s.salt} className="lab-sc-list lab-ch-list" role="group" aria-label={w("salt")}>{ids.map((salt) => <button key={salt} type="button" disabled={Boolean(hidden && s.quiz.wrong.includes(salt))} className="lab-ch-salt" aria-pressed={!hidden && salt === s.salt} onClick={() => act("salt", salt)}>{!hidden && <i style={{ background: salts[salt].flame[0] }} />}{`${pick(salts[salt].names, lang)} · ${chem(salts[salt].formula)}`}</button>)}</Strip>}>
      <Say head={head} tone={hidden && last ? "bad" : s.quiz?.done ? "good" : undefined}>{text}</Say>
      <Pics side=".92fr">
        <Pic width={360} height={368} label={w("scene", { colour: hidden ? w("hidden") : glow > 0.5 ? pick(one.colour, lang) : w("plain") })}>
          <defs><radialGradient id={id("r")}><stop offset="0" stopColor={colours[0]} stopOpacity=".6" /><stop offset=".5" stopColor={colours[0]} stopOpacity=".2" /><stop offset="1" stopColor={colours[0]} stopOpacity="0" /></radialGradient><linearGradient id={id("n")} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#0b1020" /><stop offset="1" stopColor="#1c2440" /></linearGradient><linearGradient id={id("m")}><stop offset="0" stopColor="#64748b" /><stop offset=".35" stopColor="#e2e8f0" /><stop offset="1" stopColor="#475569" /></linearGradient><filter id={id("s")} x="-40%" y="-20%" width="180%" height="140%"><feGaussianBlur stdDeviation="5" /></filter></defs>
          <rect width="360" height="368" rx="14" fill={`url(#${id("n")})`} /><path d="M0 322H360V354a14 14 0 0 1 -14 14H14a14 14 0 0 1 -14 -14Z" fill="#2b3350" />
          <circle cx="160" cy="150" r={170 + Math.sin(t * 7) * 5} fill={`url(#${id("r")})`} /><ellipse cx="160" cy="330" rx="130" ry="16" fill={colours[0]} opacity=".14" />
          <g filter={`url(#${id("s")})`}><Flame x={160} y={236} size={206} t={t} colors={[colours[0]]} opacity={0.75} /></g>
          <Flame x={160} y={236} size={186} t={t} colors={[colours[0], colours[1], colours[2]]} opacity={0.82} /><Flame x={160} y={236} size={66} t={t} colors={["#2563eb", "#7cc0ff"]} opacity={0.9} />
          {glow > 0.3 && Array.from({ length: 12 }, (_, n) => { const up = (t * 0.7 + pseudo(n)) % 1; return <circle key={n} cx={160 + (pseudo(n, 2) - 0.5) * 50 * (1 - up) + Math.sin(t * 4 + n) * 4} cy={186 - up * 130} r={2.4 * (1 - up) + 0.6} fill={colours[2]} opacity={glow * (1 - up)} />; })}
          <path d={`M${loop - 28} 178H${loop + 180}`} stroke="#e2e8f0" strokeWidth="3" strokeLinecap="round" /><rect x={loop + 92} y="171" width="120" height="14" rx="7" fill="#b45309" /><circle cx={loop - 38} cy="178" r="10" fill={glow > 0.3 ? colours[2] : "#f8fafc"} stroke="#e2e8f0" strokeWidth="3" />
          <rect x="147" y="232" width="26" height="84" rx="3" fill={`url(#${id("m")})`} /><rect x="143" y="278" width="34" height="16" rx="4" fill="#64748b" /><path d="M110 338q4 -22 30 -22h40q26 0 30 22Z" fill="#475569" /><path d="M110 330H40q-22 0 -22 -24V290" fill="none" stroke="#d97706" strokeWidth="9" strokeLinecap="round" />
          {s.glass && <><rect x="62" y="22" width="196" height="196" rx="14" fill="#1d3fae" opacity=".3" stroke="#93b4ff" strokeWidth="4" /><path d="M80 48L126 34" stroke="#fff" strokeWidth="5" opacity=".5" strokeLinecap="round" /></>}
          <T x="342" y="350" anchor="end" size="l" color="#fff">{hidden ? "?" : chem(one.formula)}</T>
        </Pic>
        <div className="lab-ch-side">
          <Pic width={380} height={158} label={`${w("spectrum")}: ${hidden ? w("hidden") : one.lines.map(([nm]) => `${nm} nm`).join(", ")}`}>
            <T x="20" y="24" anchor="start">{w("spectrum")}</T><rect x="14" y="36" width="352" height="66" rx="8" fill="#0b1020" />
            {Array.from({ length: 80 }, (_, n) => 392 + n * 4.95).map((nm) => <rect key={nm} x={X(nm)} y="92" width="4.700" height="6" fill={lightOf(nm)} />)}
            {one.lines.map(([nm, strong]) => passes(nm) && <g key={nm} opacity={glow}><rect x={X(nm) - 6} y="40" width="12" height="49" fill={lightOf(nm)} opacity={0.28 * strong} /><rect x={X(nm) - 1.6} y="40" width="3.400" height="49" fill={lightOf(nm)} opacity={0.45 + strong * 0.55} /></g>)}
            {[400, 500, 600, 700].map((nm) => <g key={nm}><path d={`M${X(nm)} 102v6`} stroke="#64748b" strokeWidth="2" /><T x={X(nm)} y="122" size="s" soft>{nm}</T></g>)}<T x="366" y="146" anchor="end" size="s">{w("nm")}</T>
          </Pic>
          <Pic width={380} height={244} label={w("why")}><g transform="translate(18 2) scale(1.18)">
            <circle cx="62" cy="63" r="13" fill="#475569" /><T x="62" y="68" size="s" color="#fff">{hidden ? "?" : one.symbol}</T>
            {[34, 52].map((r) => <circle key={r} cx="62" cy="63" r={r} fill="none" stroke="#94a3b8" strokeWidth="1.800" strokeDasharray="4 4" />)}
            {(() => { const go = (t * 0.55) % 1; const r = 34 + 18 * (go < 0.3 ? ease(go / 0.3) : go < 0.5 ? 1 : 1 - ease((go - 0.5) / 0.12)); const shine = go > 0.56 ? (go - 0.56) / 0.44 : -1; const color = one.flame[0]; return <><circle cx={62 + r * 0.8} cy={63 - r * 0.6} r="7" fill="#1d4ed8" stroke="#fff" strokeWidth="1.5" />{go < 0.5 && <><Arrow x1={176} y1={62} x2={124} y2={42} color="#ea580c" width={4} /><T x="184" y="70" anchor="start" size="s" color="#c2410c">{w("up")}</T></>}{shine >= 0 && glow > 0.3 && <g transform={`translate(${116 + shine * 34} 40)`} opacity={1 - shine * 0.8}><path d="M0 0q5 -9 10 0t10 0t10 0t10 0" fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" /><T x="48" y="5" anchor="start" size="s">{w("down")}</T></g>}</>; })()}
            </g><foreignObject x="18" y="156" width="346" height="84"><p className="lab-ch-why">{w("why")}</p></foreignObject>
          </Pic>
        </div>
      </Pics>
    </Lab>
  );
}
