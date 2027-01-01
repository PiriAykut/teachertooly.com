/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { PiArrowLeftBold, PiArrowRightBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import { elapsed, flag, goodClock, quizGood, quizNext, quizPick, quizStart, range, settings, started, stopped } from "./science.logic";
import { Arrow, Lab, QuizBar, quizControls, quizWords, runButton, runWords, Spot, T, useRedraw } from "./scienceParts";

const STAGES = ["evaporation", "transpiration", "condensation", "precipitation", "runoff", "infiltration", "collection"];
const words = {
  ...runWords, ...quizWords, start: ["Adım Adım Oynat", "Play Step By Step"],
  stage: ["Adım", "Step"], whole: ["Bütün Döngü", "Whole Cycle"], back: ["Önceki", "Back"], forward: ["Sonraki Adım", "Next Step"], sun: ["Güneşin Isısı", "Heat Of The Sun"], cold: ["Soğuk Hava (Kar)", "Cold Weather (Snow)"], labels: ["Adları Göster", "Show Names"],
  evaporation: ["Buharlaşma", "Evaporation"], transpiration: ["Terleme", "Transpiration"], condensation: ["Yoğuşma", "Condensation"], precipitation: ["Yağış", "Precipitation"], runoff: ["Yüzey Akışı", "Runoff"], infiltration: ["Yere Sızma", "Infiltration"], collection: ["Birikme", "Collection"],
  wholeText: ["Su; deniz, hava ve kara arasında durmadan dolaşır. Yeryüzündeki su miktarı neredeyse hiç değişmez.", "Water keeps moving between sea, air and land. The amount of water on Earth hardly changes."],
  evaporationText: ["Güneş suyu ısıtır; su, görünmeyen su buharına dönüşüp havaya karışır.", "The Sun warms the water, which turns into invisible water vapour and mixes with the air."],
  transpirationText: ["Bitkiler köklerinden aldıkları suyun bir bölümünü yapraklarından buhar olarak havaya verir.", "Plants take up water through their roots and give part of it to the air as vapour from their leaves."],
  condensationText: ["Yükselen buhar soğur; küçücük su damlalarına ya da buz kristallerine dönüşerek bulutları oluşturur.", "Rising vapour cools and turns into tiny droplets or ice crystals, which form clouds."],
  precipitationText: ["Damlalar birleşip ağırlaşınca yağmur, kar ya da dolu olarak yere düşer.", "When droplets join and grow heavy they fall as rain, snow or hail."],
  runoffText: ["Yağan ve eriyen su, yamaçlardan derelere ve ırmaklara akar.", "Rain and meltwater flow down the slopes into streams and rivers."],
  infiltrationText: ["Suyun bir bölümü toprağa sızar ve yeraltı suyunu besler.", "Some of the water soaks into the soil and feeds the groundwater."],
  collectionText: ["Su; denizlerde, göllerde ve yeraltında birikir; döngü yeniden başlar.", "Water gathers in seas, lakes and underground, and the cycle starts again."],
  sea: ["Deniz", "Sea"], ground: ["Yeraltı Suyu", "Groundwater"], scene: ["Su döngüsünün çizimi", "Drawing of the water cycle"], spot: ["{n} numaralı yer", "Place number {n}"],
  hint: ["Okların yanındaki numaralara dokunun.", "Tap the numbers beside the arrows."],
  note: ["Şematik çizim: olaylar gerçekte sırayla değil, aynı anda ve her yerde sürer. Oklar miktarları ölçekli göstermez. Bulut, su buharı değil; su damlaları ve buz kristalleridir.", "Schematic drawing: in nature all of this goes on at the same time and everywhere, not one after the other. Arrows do not show amounts to scale. Clouds are not vapour but droplets and ice crystals."],
};
const fields = settings({ step: range(0, STAGES.length), sun: range(1, 3), cold: flag, labels: flag });
const EACH = 6;
// While it plays, the step follows from the time: all screens show the same one.
const stepOf = (s, now) => (s.clock.since === null ? s.step : 1 + (Math.floor(elapsed(s.clock, now) / EACH) % STAGES.length));
export const def = {
  id: "watercycle",
  words,
  initial: () => ({ step: 0, sun: 2, cold: false, labels: true, clock: stopped(), quiz: null }),
  check: (s) => (fields.check(s) && Number.isInteger(s.step) && goodClock(s.clock) && s.clock.at >= 0 && quizGood(s.quiz, STAGES) ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    const at = stepOf(s, now);
    const to = (step) => ({ ...s, step, clock: stopped() });
    switch (action) {
      case "scrub": return Number.isInteger(value) && value >= 1 && value <= STAGES.length ? to(value) : s;
      case "start": return { ...s, quiz: null, clock: started(stopped(Math.max(0, (at || 1) - 1) * EACH), now) };
      case "pause": return s.clock.since === null ? s : to(at);
      case "stage": return STAGES.includes(value) || value === "whole" ? to(STAGES.indexOf(value) + 1) : s;
      case "forward": return to((at + 1) % (STAGES.length + 1));
      case "back": return to((at + STAGES.length) % (STAGES.length + 1));
      case "quiz": return { ...to(0), quiz: quizStart(STAGES) };
      case "endQuiz": return s.quiz ? { ...s, quiz: null } : s;
      case "next": return s.quiz ? { ...s, quiz: quizNext(s.quiz) } : s;
      case "pick": { const quiz = s.quiz && quizPick(s.quiz, value); return quiz && quiz !== s.quiz ? { ...s, quiz } : s; }
      case "step": return s;
      default: return fields.put(s, action, value);
    }
  },
  controls(s, w) {
    const at = stepOf(s, serverNow());
    return [
      ...(s.quiz ? [] : [
        runButton(w, s.clock.since !== null), { id: "back", type: "button", label: w("back"), icon: PiArrowLeftBold }, { id: "forward", type: "button", label: w("forward"), icon: PiArrowRightBold },
        { id: "stage", type: "choice", label: w("stage"), value: at ? STAGES[at - 1] : "whole", options: ["whole", ...STAGES].map((id) => ({ id, label: w(id) })) },
      ]),
      ...quizControls(s.quiz, w),
      ...fields.controls(s, w, ["cold", !s.quiz && "labels", "sun"]),
    ];
  },
};

const places = { evaporation: [585, 205], transpiration: [336, 196], condensation: [470, 66], precipitation: [176, 150], runoff: [392, 238], infiltration: [200, 326], collection: [650, 322] };
// Drops and wisps move by the style sheet: `n` spreads them over the time of one round.
const Moving = ({ kind, x, y, n, time, children }) => <g transform={`translate(${x} ${y})`}><g className={`lab-sc-${kind}`} style={{ animationDuration: `${time}s`, animationDelay: `${-n * time}s` }}>{children}</g></g>;
const Cloud = ({ x, y, k = 1, dark = false }) => <path transform={`translate(${x} ${y}) scale(${k})`} d="M-62 22a24 24 0 0 1 2 -46a34 34 0 0 1 62 -14a28 28 0 0 1 46 16a23 23 0 0 1 4 44z" fill={dark ? "#94a3b8" : "#f8fafc"} stroke={dark ? "#64748b" : "#cbd5e1"} strokeWidth="2" />;

function Scene({ s, step, onSpot, w }) {
  const shown = (id) => Boolean(s.quiz) || !step || STAGES[step - 1] === id;
  const on = (id) => ({ opacity: shown(id) ? 1 : 0.14, style: { transition: "opacity .5s" } });
  const wisp = <path d="M0 0c-9 -10 9 -18 0 -28" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />;
  return (
    <Canvas width={760} height={400} label={w("scene")} style={{ background: s.cold ? "#dbeafe" : "#bfe6fb" }}>
      <circle cx="690" cy="58" r={22 + s.sun * 5} fill="#fbbf24" />
      <g stroke="#fbbf24" strokeWidth="5" strokeLinecap="round">{Array.from({ length: 12 }, (_, n) => { const [c, d] = [Math.cos(n * 0.5236), Math.sin(n * 0.5236)]; const [a, b] = [32 + s.sun * 5, 38 + s.sun * 9]; return <line key={n} x1={690 + c * a} y1={58 + d * a} x2={690 + c * b} y2={58 + d * b} />; })}</g>
      <path d="M0 250L70 130L120 175L185 70L262 190L300 168L410 262L470 400H0Z" fill="#8a9a8f" /><path d="M185 70L214 116L196 110L184 126L170 108L160 112Z M70 130L86 148L70 152L60 146Z" fill="#fff" />
      {s.cold && <path d="M185 70L240 156L214 140L196 160L172 138L140 150Z M70 130L104 161L76 168L46 172Z M300 168L330 194L302 190L278 180Z" fill="#fff" />}
      <path d="M0 250Q120 214 250 236T470 282Q500 300 520 320V400H0Z" fill={s.cold ? "#e8eff2" : "#4d9a56"} />
      <path d="M0 310Q200 296 340 310T540 330V400H0Z" fill="#a47148" /><path d="M0 356Q200 344 360 356T600 372V400H0Z" fill="#5b9bd5" opacity=".85" /><path d="M0 356Q200 344 360 356T600 372V400H0Z" fill="none" stroke="#7a5230" strokeWidth="2" strokeDasharray="3 6" />
      <path d="M262 190C300 226 262 244 330 256S420 282 500 300L520 322L480 312C420 292 360 284 300 268S240 232 262 190Z" fill={s.cold ? "#7dbbe8" : "#3b9ae1"} />
      <path d="M478 304Q520 290 600 290H760V400H600Q520 372 478 304Z" fill="#2f86d3" /><path d="M500 306q16 -8 32 0t32 0t32 0t32 0t32 0t32 0t32 0t32 0" fill="none" stroke="#8cc8f2" strokeWidth="3" />
      {[[66, 262], [104, 250], [144, 262], [292, 286]].map(([x, y]) => <g key={x} transform={`translate(${x} ${y})`}><rect x="-4" y="-8" width="8" height="20" fill="#7a5230" /><path d="M0 -58L22 -6H-22Z" fill={s.cold ? "#5d8f74" : "#2f7a3e"} /></g>)}
      <g {...on("evaporation")}>{Array.from({ length: 4 + s.sun * 3 }, (_, n) => <Moving key={n} kind="rise" x={540 + ((n * 67) % 190)} y={286} n={(n * 0.37) % 1} time={7 - s.sun * 1.3}>{wisp}</Moving>)}<Arrow x1={622} y1={264} x2={606} y2={140} color="#f97316" width={7} head={20} /></g>
      <g {...on("transpiration")}>{[66, 104, 144, 292].map((x, n) => <Moving key={x} kind="rise" x={x} y={n === 3 ? 226 : 204} n={n * 0.23} time={8 - s.sun}>{wisp}</Moving>)}<Arrow x1={300} y1={222} x2={318} y2={138} color="#15803d" width={6} head={18} /></g>
      <g {...on("condensation")}><Cloud x={515} y={62} k={0.95} /><Cloud x={408} y={76} k={0.75} /><Arrow x1={470} y1={114} x2={344} y2={114} color="#64748b" width={6} head={18} /></g>
      <g {...on("precipitation")}>
        {Array.from({ length: 18 }, (_, n) => <Moving key={n} kind="fall" x={70 + ((n * 41) % 190)} y={92} n={(n * 0.29) % 1} time={s.cold ? 4.5 : 1.7}>{s.cold ? <path d="M0 -6V6M-5 -3L5 3M5 -3L-5 3" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" /> : <path d="M0 -8Q6 2 0 5Q-6 2 0 -8Z" fill="#2563eb" />}</Moving>)}
        <Cloud x={130} y={62} dark /><Cloud x={225} y={54} k={0.9} dark />
      </g>
      <g {...on("runoff")}><Arrow x1={328} y1={246} x2={462} y2={286} color="#0c4a8a" width={7} head={20} /></g>
      <g {...on("infiltration")}>{[110, 155, 245].map((x) => <Arrow key={x} x1={x} y1={300} x2={x} y2={348} color="#1e3a8a" width={5} head={15} />)}</g>
      <g {...on("collection")}><path d="M540 350q20 -10 40 0t40 0t40 0t40 0" fill="none" stroke="#dbeafe" strokeWidth="5" /><Arrow x1={330} y1={374} x2={500} y2={382} color="#1e3a8a" width={5} head={15} /></g>
      <T x="20" y="388" anchor="start" size="s" color="#fff" className="lab-sc-wide">{w("ground")}</T><T x="745" y="388" anchor="end" size="s" color="#fff" className="lab-sc-wide">{w("sea")}</T>
      {STAGES.map((id, n) => {
        const [x, y] = places[id];
        const now = s.quiz?.done && s.quiz.order[s.quiz.n] === id;
        const miss = s.quiz?.missed.includes(id);
        const strong = now || miss || step === n + 1;
        return (
          <Spot key={id} label={s.quiz ? w("spot", { n: n + 1 }) : w(id)} onPress={onSpot && (() => onSpot(id))} opacity={shown(id) ? 1 : 0.55}>
            <circle cx={x} cy={y} r={strong ? 21 : 17} fill={now ? "#16a34a" : miss ? "#dc2626" : strong ? "rgb(var(--brand-600))" : "#fff"} stroke={strong ? "#fff" : "#334155"} strokeWidth="3" />
            <circle cx={x} cy={y} r="30" fill="transparent" />
            <text x={x} y={y + 7} fontSize="20" textAnchor="middle" style={{ fontWeight: 800, fill: strong ? "#fff" : "#0f172a" }}>{n + 1}</text>
            {((s.labels && !s.quiz && shown(id)) || now) && <T x={x > 560 ? x - 26 : x + 26} y={y + 6} anchor={x > 560 ? "end" : "start"} halo className={strong ? "" : "lab-sc-wide"} size={strong ? "l" : "m"}>{w(id)}</T>}
          </Spot>
        );
      })}
    </Canvas>
  );
}

export default function Watercycle() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  useRedraw(s.clock.since !== null);
  const step = stepOf(s, serverNow());
  const id = step ? STAGES[step - 1] : "whole";
  return (
    <Lab tool={tool} drag={s.quiz ? null : { x: { label: w("stage"), value: stepOf(s, serverNow()), set: (to) => act("scrub", to), min: 1, max: STAGES.length, step: 1, wrap: true } }} without={["stage"]} more={["sun", "cold", "labels"]} hint={w("hint")} note={w("note")}>
      {s.quiz ? <QuizBar quiz={s.quiz} w={w} name={(one) => w(one)} /> : <p className="lab-sc-say" role="status"><b>{step ? `${step}. ${w(id)}` : w("whole")}</b><span>{w(`${id}Text`)}</span></p>}
      <Scene s={s} step={step} w={w} onSpot={tool.watching ? null : (one) => act(s.quiz ? "pick" : "stage", one)} />
    </Lab>
  );
}
