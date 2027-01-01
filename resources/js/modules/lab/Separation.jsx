/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { PiArrowCounterClockwiseBold, PiCheckCircleFill, PiFastForwardBold, PiMinusCircleFill, PiXCircleFill } from "react-icons/pi";
import { serverNow } from "../../pair";
import useTool from "../kit/useTool";
import { along, ease, mixed, pseudo } from "./chem.logic";
import { Beaker, Bench, Bubbles, Burner, Drops, Pic, Say, Shade } from "./chemParts";
import { elapsed, goodClock, oneOf, settings, started, stopped, within } from "./science.logic";
import { Facts, Lab, runButton, runWords, T, useNumber, useRedraw } from "./scienceParts";
import { methods, mixtures, properties, results } from "./separation.data";
import { pick } from "../../words";

const words = {
  scrub: ["Deneyin Anı", "Moment Of The Experiment"],
  ...runWords, again: ["Yeniden Yap", "Do It Again"], end: ["Sonucu Göster", "Show The Result"], mix: ["Karışım", "Mixture"], method: ["Yöntem", "Method"],
  ask: ["Bu Yöntem İşe Yarar Mı?", "Will This Method Work?"], askText: ["Tahmin edin, sonra başlatın.", "Take a guess, then start."], working: ["Deneniyor…", "Trying It…"], workingText: ["Neyin nerede toplandığını izleyin.", "Watch what collects where."],
  yes: ["Ayrıldı!", "Separated!"], partly: ["Olur, Ama…", "It Works, But…"], no: ["Ayrılmadı", "Not Separated"], uses: ["Yararlandığı Özellik", "Property It Uses"], kind: ["Karışımın Türü", "Kind Of Mixture"], solved: ["Homojen (Çözelti)", "Homogeneous (Solution)"], mixed: ["Heterojen", "Heterogeneous"], fits: ["Uygun Mu?", "Does It Suit?"], good: ["Uygun", "Suitable"], half: ["Kısmen", "Partly"], bad: ["Uygun Değil", "Not Suitable"],
  paper: ["Süzgeç Kâğıdı", "Filter Paper"], coolIn: ["Soğuk Su Girişi", "Cold Water In"], coolOut: ["Su Çıkışı", "Water Out"], condenser: ["Soğutucu", "Condenser"], oil: ["Yağ", "Oil"], water: ["su", "water"], sulphur: ["Kükürt", "Sulfur"], iron: ["Demir", "Iron"], scene: ["{method}: {mix}", "{method}: {mix}"],
  note: ["Süreler kısaltılmıştır. Alkol ile su tek damıtmada tam ayrılmaz: en çok yaklaşık %96 alkol elde edilir. Alkol buharı yanıcıdır, gerçek deneyde açık alev yerine elektrikli ısıtıcı kullanılır. Ayırma hunisi açılırken üstteki tıpa çıkarılır. Isıtmalı deneyler yalnız laboratuvarda yapılır.", "Times are shortened. One distillation does not fully part alcohol and water: at most about 96% alcohol is reached. Alcohol vapour burns, so a real experiment uses an electric heater and no open flame. The stopper of a separating funnel is taken out before the tap is opened. Experiments with heating belong in a laboratory."],
};
const TIME = 10;
const fields = settings({ mix: oneOf(...Object.keys(mixtures)), method: oneOf(...Object.keys(methods)) });
const timeOf = (s, now) => Math.min(TIME, elapsed(s.clock, now));
export const def = {
  id: "separation",
  words,
  initial: () => ({ mix: "sand", method: "filter", clock: started(stopped(0), serverNow()) }),
  check: (s) => (fields.check(s) && goodClock(s.clock) && within(s.clock.at, 0, TIME) ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    const t = timeOf(s, now);
    switch (action) {
      case "start": return { ...s, clock: started(stopped(t >= TIME ? 0 : t), now) };
      case "pause": return s.clock.since === null ? s : { ...s, clock: stopped(t) };
      case "again": return { ...s, clock: started(stopped(0), now) };
      case "scrub": return within(value, 0, TIME) ? { ...s, clock: stopped(value) } : s;
      case "end": return { ...s, clock: stopped(TIME) };
      default: { const next = fields.put(s, action, value); return next === s ? s : { ...next, clock: stopped(0) }; }
    }
  },
  controls(s, w) {
    const over = timeOf(s, serverNow()) >= TIME;
    return [
      ...fields.controls(s, w, ["mix", "method"], { mix: (id) => pick(mixtures[id], w.site ?? w.lang), method: (id) => pick(methods[id], w.site ?? w.lang) }),
      over ? { id: "again", type: "button", label: w("again"), icon: PiArrowCounterClockwiseBold, main: true } : runButton(w, s.clock.since !== null), { id: "end", type: "button", label: w("end"), icon: PiFastForwardBold, disabled: over },
    ];
  },
};
const WATER = "#c6e5f7";
const tints = { sand: WATER, salt: WATER, alcohol: "#d6e3fb", oil: WATER };
const grains = (x, y, wide, high, count, colors, size = 3.4, seed = 0) => Array.from({ length: count }, (_, n) => { const up = pseudo(n + seed, 2) ** 1.6; return <circle key={n} cx={x + (pseudo(n + seed) - 0.5) * wide * (1 - up * 0.75)} cy={y - up * high} r={size * (0.7 + pseudo(n + seed, 3) * 0.6)} fill={colors[n % colors.length]} />; });
// Grains that fill a cone from its tip at x, y.
const cone = (x, y, high, lean, count, colors, size = 3.2) => Array.from({ length: count }, (_, n) => { const up = Math.sqrt(pseudo(n, 2)) * high; return <circle key={n} cx={x + (pseudo(n) - 0.5) * 2 * Math.max(0, up * lean - 2)} cy={y - 3 - up} r={size * (0.7 + pseudo(n, 3) * 0.6)} fill={colors[n % colors.length]} />; });
const SAND = ["#d6a354", "#b98238", "#e7bf7c"];
const SALT = ["#ffffff", "#e8eef5", "#f8fafc"];
const Stand = ({ x, arm, to, low = 322 }) => <g><path d={`M${x} ${low}V24M${x} ${arm}H${to}`} stroke="#64748b" strokeWidth="9" strokeLinecap="round" /><rect x={x - 54} y={low - 5} width="108" height="11" rx="4" fill="#475569" /></g>;

function Filter({ mix, p, t, going, w }) {
  const dry = mix === "iron";
  const poured = Math.min(1, p * 1.25);
  const kept = mix === "sand" ? poured : 0;
  const through = Math.max(0, p - 0.06) / 0.94;
  const hold = (1 - p) * Math.min(1, p * 8) * 46;
  const layer = mix === "oil";
  return (
    <g transform="translate(-44 0)">
      <Stand x={470} arm={150} to={360} /><Beaker x={320} y={326} w={120} h={110} level={through * 66} fill={tints[mix] ?? WATER}>{layer && through > 0.1 && <rect x="261" y={326 - through * 66} width="118" height={through * 22} fill="#f0cf4b" opacity=".85" />}</Beaker>
      <path d="M262 90H378L332 166V206H308V166Z" fill="#fff" fillOpacity=".55" stroke="#7b93ad" strokeWidth="3" strokeLinejoin="round" />
      <path d="M268 84L320 162L372 84Z" fill="#fdfaf0" stroke="#d6cfb8" strokeWidth="2" />
      {hold > 2 && !dry && <path d={`M${320 - hold * 0.72 - 6} ${150 - hold}H${320 + hold * 0.72 + 6}L320 158Z`} fill={mix === "sand" ? mixed(WATER, "#c9a35f", 0.45) : mix === "oil" ? "#dcd68a" : tints[mix]} opacity=".9" />}
      {kept > 0 && cone(320, 158, 12 + 32 * kept, 0.64, Math.round(110 * kept), SAND)}
      {dry && cone(320, 158, 54, 0.64, 150, ["#475569", "#eab308", "#facc15", "#64748b"])}
      {going && p > 0.05 && p < 0.99 && <Drops x={320} y={212} to={326 - through * 66} t={t} rate={2.2} color="#7cb9de" />}
      {poured < 1 && !dry && <g transform={`translate(${282} ${66}) rotate(${52 + poured * 36}) scale(.66)`}><path d={`M-34 ${-6 - 40 * (1 - poured)}H34V${38}q0 10 -10 10H-24q-10 0 -10 -10Z`} transform="translate(-34 -46)" fill={mix === "sand" ? mixed(WATER, "#c9a35f", 0.4) : mix === "oil" ? "#dcd68a" : tints[mix]} opacity=".8" /><path d="M-34 -50V38q0 10 10 10H24q10 0 10 -10V-50" transform="translate(-34 -46)" fill="none" stroke="#7b93ad" strokeWidth="3" /></g>}
      {poured < 1 && going && !dry && <path d="M286 62q16 8 24 40" fill="none" stroke={mix === "sand" ? "#c9b07e" : mix === "oil" ? "#dcd68a" : "#9ccbe8"} strokeWidth="6" strokeLinecap="round" />}
      <T x="262" y="124" anchor="end" size="s" halo>{w("paper")}</T>
    </g>
  );
}
function Evaporate({ mix, p, t, going }) {
  const level = 30 * (1 - p);
  const rest = mix === "salt" ? along(p, 0.45, 1) : mix === "sand" ? 1 : 0;
  const wide = (up) => 96 - ((30 - up) / 30) * 42;
  const dry = mix === "iron";
  return (
    <>
      <path d="M176 322V214H384V322M176 222H384" fill="none" stroke="#64748b" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" /><path d="M196 208H364" stroke="#94a3b8" strokeWidth="5" strokeDasharray="5 3" />
      <Burner x={280} y={324} size={going ? 74 : 0} t={t} on={going} />
      {!dry && level > 1 && <path d={`M${280 - wide(level)} ${200 - level}H${280 + wide(level)}Q${280 + 50} 201 280 201T${280 - wide(level)} ${200 - level}Z`} fill={tints[mix] ?? WATER} opacity=".9" />}
      {mix === "oil" && <path d={`M${280 - wide(level) - 2} ${200 - level}H${280 + wide(level) + 2}L${280 + wide(level) - 12} ${200 - level + 9}H${280 - wide(level) + 12}Z`} fill="#f0cf4b" opacity=".95" />}
      {rest > 0 && grains(280, 199, mix === "salt" ? 120 : 110, 10 * rest + 3, Math.round(110 * rest), mix === "salt" ? SALT : SAND, 4)}
      {mix === "salt" && rest > 0 && <path d={`M${280 - 62 * rest} 198q${62 * rest} -${14 * rest} ${124 * rest} 0`} fill="none" stroke="#94a3b8" strokeWidth="1.5" />}
      {dry && grains(280, 198, 120, 26, 150, ["#475569", "#eab308", "#facc15", "#64748b"])}
      <path d="M178 164Q196 204 262 205H298Q364 204 382 164" fill="none" stroke="#7b93ad" strokeWidth="4" strokeLinecap="round" /><ellipse cx="280" cy="164" rx="102" ry="9" fill="none" stroke="#7b93ad" strokeWidth="3" />
      {going && p < 0.99 && !dry && [0, 1, 2, 3, 4, 5].map((n) => { const way = (t * 0.32 + n / 6) % 1; return <path key={n} d={`M${222 + n * 23} ${152 - way * 96}q9 -11 0 -22t0 -22`} fill="none" stroke="#94b4cc" strokeWidth="6" strokeLinecap="round" opacity={Math.sin(way * Math.PI) * 0.7} />; })}
      {going && p < 0.95 && !dry && <Bubbles x={280} half={56} low={196} high={200 - level} count={10} t={t} r={4} color="#8fb4d1" />}
    </>
  );
}
function Distil({ mix, p, t, going, w, number }) {
  const done = mix === "alcohol" ? p * 0.5 : p * 0.9;
  const level = 74 - done * 58;
  const [x, y] = [122, 196];
  const half = (up) => Math.sqrt(Math.max(0, 54 * 54 - (54 - up) ** 2));
  const surface = y + 54 - level;
  const dry = mix === "iron";
  const boil = mix === "alcohol" ? 78 : 100;
  const temp = dry ? 20 : p > 0 ? 20 + (boil - 20) * Math.min(1, p * 6) : 20;
  return (
    <>
      <Burner x={x} y={324} size={going ? 66 : 0} t={t} on={going} /><Stand x={36} arm={112} to={108} low={320} />
      {!dry ? <path d={`M${x - half(level)} ${surface}A54 54 0 ${level > 54 ? 1 : 0} 0 ${x + half(level)} ${surface}Z`} fill={tints[mix]} opacity=".9" /> : grains(x, y + 50, 76, 30, 120, ["#475569", "#eab308", "#facc15", "#64748b"])}
      {mix === "oil" && <path d={`M${x - half(level)} ${surface}H${x + half(level)}L${x + half(level - 12)} ${surface + 12}H${x - half(level - 12)}Z`} fill="#f0cf4b" />}
      {mix === "sand" && grains(x, y + 51, 66, 13, 80, SAND)}{mix === "salt" && p > 0.6 && grains(x, y + 51, 56 * p, 9, Math.round(70 * (p - 0.5)), SALT)}
      {going && p > 0.1 && p < 1 && !dry && <Bubbles x={x} half={34} low={y + 46} high={surface} count={14} t={t} r={5} color="#8fb4d1" />}
      <path d={`M${x - 13} ${y - 52}V72M${x + 13} ${y - 52}V104`} stroke="#7b93ad" strokeWidth="3.500" /><circle cx={x} cy={y} r="56" fill="#fff" fillOpacity=".12" stroke="#7b93ad" strokeWidth="3.500" /><path d={`M${x - 11.500} ${y - 54}h23`} stroke="#eaf2fa" strokeWidth="6" />
      <path d={`M${x + 13} 86L420 208M${x + 13} 104L414 226V246`} fill="none" stroke="#7b93ad" strokeWidth="3.500" strokeLinecap="round" /><path d="M420 208q8 4 8 14V246" fill="none" stroke="#7b93ad" strokeWidth="3.500" />
      <path d="M186 90L372 166L360 200L172 124Z" fill="#bfe3fb" fillOpacity=".65" stroke="#5f9cc5" strokeWidth="3" strokeLinejoin="round" /><path d="M186 116L366 190" stroke="#fff" strokeWidth="13" opacity=".8" />
      <path d="M346 198l-8 30M200 94l9 -28" stroke="#5f9cc5" strokeWidth="9" strokeLinecap="round" /><T x="334" y="248" size="s" halo>{w("coolIn")}</T><T x="214" y="54" size="s" halo anchor="start">{w("coolOut")}</T><T x="322" y="112" size="s" halo anchor="start">{w("condenser")}</T>
      {going && p > 0.1 && p < 1 && !dry && Array.from({ length: 10 }, (_, n) => { const way = (t * 0.35 + n / 10) % 1; const [a, b] = way < 0.3 ? [x + Math.sin(n) * 5, surface - 10 - (way / 0.3) * (surface - 100)] : [x + 12 + ((way - 0.3) / 0.7) * 276, 96 + ((way - 0.3) / 0.7) * 120]; return <circle key={n} cx={a} cy={b} r={way > 0.65 ? 3.6 : 6} fill={way > 0.65 ? "#4a9fd4" : "#dce9f4"} stroke={way > 0.65 ? "none" : "#9db8cf"} />; })}
      <Beaker x={421} y={326} w={92} h={74} level={Math.max(0, p - 0.14) * 56} fill={mix === "alcohol" ? "#d5dcfb" : "#d3edfb"} />
      {going && p > 0.14 && p < 0.99 && !dry && <Drops x={421} y={252} to={318} t={t} rate={2} color="#4a9fd4" />}
      <path d={`M${x} 160V40`} stroke="#fff" strokeWidth="9" strokeLinecap="round" /><path d={`M${x} 160V40`} stroke="#94a3b8" strokeWidth="1.500" /><path d={`M${x} 112V${112 - (temp / 110) * 66}`} stroke="#dc2626" strokeWidth="4" strokeLinecap="round" /><circle cx={x} cy="116" r="6" fill="#dc2626" /><rect x={x - 14} y="66" width="28" height="12" rx="3" fill="#c08552" /><T x={x + 14} y="42" anchor="start" size="l" halo>{`${number(temp, 0)} °C`}</T>
    </>
  );
}
function Separating({ mix, p, going, w }) {
  const two = mix === "oil";
  const out = two ? p : 0;
  const water = 64 * (1 - out);
  const half = (up) => Math.max(5, Math.min(56, 8 + up * 0.62));
  const shape = (from, to) => { const points = Array.from({ length: 9 }, (_, n) => from + ((to - from) * n) / 8); return `M${points.map((up) => `${300 - half(up)} ${212 - up}`).join("L")}L${points.reverse().map((up) => `${300 + half(up)} ${212 - up}`).join("L")}Z`; };
  const dry = mix === "iron";
  const shaken = two ? 1 - Math.min(1, p * 9) : 0;
  return (
    <>
      <Stand x={450} arm={112} to={352} /><path d="M352 112q-52 20 -104 0" fill="none" stroke="#64748b" strokeWidth="7" />
      {!dry && <><path d={shape(0, two ? water : 104)} fill={tints[mix]} opacity=".92" />{two && <path d={shape(water, water + 44)} fill="#f0cf4b" opacity=".92" />}</>}
      {mix === "sand" && cone(300, 214, 40, 0.66, 90, SAND)}{dry && cone(300, 214, 74, 0.64, 190, ["#475569", "#eab308", "#facc15", "#64748b"])}
      {shaken > 0 && Array.from({ length: 26 }, (_, n) => <circle key={n} cx={300 + (pseudo(n) - 0.5) * 60} cy={204 - 30 - pseudo(n, 2) * 60} r={3 + pseudo(n, 3) * 4} fill={n % 2 ? "#f0cf4b" : WATER} opacity={shaken} />)}
      <path d="M292 212C262 168 240 140 244 112C248 84 278 74 290 68V48M308 212C338 168 360 140 356 112C352 84 322 74 310 68V48M292 212V250M308 212V250" fill="none" stroke="#7b93ad" strokeWidth="3.500" strokeLinecap="round" /><path d="M286 48h28l-4 -16h-20z" fill="#c08552" stroke="#8a5a2b" strokeWidth="2" />
      <g transform={`rotate(${going && two && p < 0.97 ? 90 : 0} 300 226)`}><rect x="276" y="221" width="48" height="10" rx="5" fill="#0f766e" /></g><circle cx="300" cy="226" r="8" fill="#134e4a" />
      {going && two && p < 0.97 && <path d={`M300 250V${322 - p * 40}`} stroke="#8ec6e6" strokeWidth="6" strokeLinecap="round" />}
      <Beaker x={300} y={326} w={120} h={70} level={out * 42} fill={WATER} />
      {two && shaken < 0.5 && <><T x="368" y={212 - water - 20} anchor="start" halo>{w("oil")}</T>{water > 16 && <T x="346" y={212 - water / 2 + 6} anchor="start" halo>{w("water")}</T>}</>}{two && out > 0.4 && <T x="300" y="312" halo>{w("water")}</T>}
    </>
  );
}
function Magnet({ mix, p, t, w }) {
  const iron = mix === "iron";
  const x = p <= 0 ? 110 : p < 0.72 ? 170 + Math.sin(ease(p / 0.72) * Math.PI * 1.5) * 50 + ease(p / 0.72) * 130 : 350 + ease((p - 0.72) / 0.28) * 90;
  const y = p <= 0 ? 130 : p < 0.72 ? 130 + Math.min(1, p * 8) * 68 : 198 - ease((p - 0.72) / 0.28) * 90;
  return (
    <>
      <Shade x={270} y={324} rx={176} />
      {iron ? <>{Array.from({ length: 210 }, (_, n) => { const isIron = n % 2; const [hx, hy] = [270 + (pseudo(n) - 0.5) * 230 * (1 - pseudo(n, 2) * 0.55), 304 - pseudo(n, 2) * 30]; const when = ((hx - 155) / 230) * 0.55 + 0.1 + pseudo(n, 4) * 0.1; const way = isIron ? ease(along(p, when, when + 0.09)) : 0; const [mx, my] = [x + (pseudo(n, 5) > 0.5 ? 27 : -27) + (pseudo(n, 6) - 0.5) * 26, y + 38 + pseudo(n, 7) * 17]; return isIron ? <path key={n} d="M-4 1L4 -1" transform={`translate(${hx + (mx - hx) * way} ${hy + (my - hy) * way - Math.sin(way * Math.PI) * 18}) rotate(${way > 0.9 ? 80 : pseudo(n, 8) * 180})`} stroke="#334155" strokeWidth="3.6" strokeLinecap="round" /> : <circle key={n} cx={hx} cy={hy} r="4.600" fill={n % 4 ? "#facc15" : "#eab308"} />; })}</>
        : <><path d="M112 282H428Q414 314 372 314H168Q126 314 112 282Z" fill={tints[mix]} opacity=".9" />{mix === "sand" && grains(270, 311, 190, 14, 120, SAND)}{mix === "oil" && <path d="M112 282H428L421 292H119Z" fill="#f0cf4b" />}</>}
      <path d="M96 270Q112 320 168 320H372Q428 320 444 270" fill="#fff" fillOpacity=".25" stroke="#7b93ad" strokeWidth="4" strokeLinecap="round" />
      <g transform={`translate(${x} ${y + Math.sin(t * 4) * (p > 0 && p < 1 ? 2 : 0)})`}><path d="M-40 38V-6A40 40 0 0 1 40 -6V38H15V-6A15 15 0 0 0 -15 -6V38Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="2" strokeLinejoin="round" /><path d="M-40 38V16H-15V38ZM40 38V16H15V38Z" fill="#e2e8f0" stroke="#475569" strokeWidth="2" /><T x="-27" y="33" size="s">N</T><T x="27" y="33" size="s">S</T></g>
      {iron && p >= 1 && <><T x="250" y="262" halo>{w("sulphur")}</T><T x={x} y={y - 56} halo>{w("iron")}</T></>}
    </>
  );
}
const scenes = { filter: Filter, evaporate: Evaporate, distil: Distil, funnel: Separating, magnet: Magnet };

export default function Separation() {
  const tool = useTool(def);
  const { state: s, act, w, lang } = tool;
  const number = useNumber(tool);
  const t = timeOf(s, serverNow());
  const going = s.clock.since !== null && t < TIME;
  useRedraw(going);
  const result = results[s.mix][s.method];
  const over = t >= TIME || (!result.run && t > 1.6);
  const p = result.run ? t / TIME : 0;
  const Scene = scenes[s.method];
  const Mark = { yes: PiCheckCircleFill, partly: PiMinusCircleFill, no: PiXCircleFill }[result.good];
  return (
    <Lab tool={tool} drag={{ x: { label: w("scrub"), value: t, set: (at) => act("scrub", at), min: 0, max: TIME } }} note={w("note")}>
      {over ? <Say head={w(result.good)} tone={{ yes: "good", no: "bad" }[result.good]}>{pick(result.text, lang)}</Say> : <Say head={w(t ? "working" : "ask")}>{w(t ? "workingText" : "askText")}</Say>}
      <Pic width={560} height={350} className="lab-ch-one" label={w("scene", { method: pick(methods[s.method], lang), mix: pick(mixtures[s.mix], lang) })}>
        <Bench width={560} height={350} top={302} />
        <Scene mix={s.mix} p={p} t={t} going={going && result.run} w={w} number={number} />
      </Pic>
      <Facts items={[{ label: w("kind"), value: w(s.mix === "salt" || s.mix === "alcohol" ? "solved" : "mixed") }, { label: w("uses"), value: pick(properties[s.method], lang) }, { label: w("fits"), value: over ? <span className="lab-ch-mark" data-good={result.good}><Mark aria-hidden="true" />{w({ yes: "good", partly: "half", no: "bad" }[result.good])}</span> : "?" }]} />
    </Lab>
  );
}
