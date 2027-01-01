/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useMemo } from "react";
import { PiArrowCounterClockwiseBold, PiArrowLineRightBold, PiDropBold, PiDropHalfBold, PiFlaskBold, PiStopBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import useTool from "../kit/useTool";
import { indicators } from "./acidbase.data";
import { colourAt, mixed } from "./chem.logic";
import { Bench, Drops, Flask, Graph, line, Pic, Pics, Say, Shade } from "./chemParts";
import { elapsed, flag, goodClock, oneOf, range, settings, stopped, within } from "./science.logic";
import { Facts, Lab, T, useNumber, useRedraw } from "./scienceParts";
import { DROP, equivalence, kinds, MAX, phAt } from "./titration.logic";

const words = {
  kind: ["Erlendeki Çözelti", "Solution In The Flask"], strong: ["HCl (Kuvvetli Asit)", "HCl (Strong Acid)"], weak: ["CH₃COOH (Zayıf Asit)", "CH₃COOH (Weak Acid)"], ammonia: ["NH₃ (Zayıf Baz)", "NH₃ (Weak Base)"],
  ind: ["Ayıraç", "Indicator"], phenol: ["Fenolftalein", "Phenolphthalein"], bromo: ["Bromtimol Mavisi", "Bromothymol Blue"], methyl: ["Metil Oranj", "Methyl Orange"],
  open: ["Musluğu Aç", "Open The Tap"], close: ["Musluğu Kapat", "Close The Tap"], slow: ["Yavaş Damlat", "Drip Slowly"], one: ["Tek Damla", "One Drop"], toEnd: ["Dönüm Noktasına Git", "Go To The End Point"], restart: ["Baştan", "From The Start"], sample: ["Yeni Örnek", "New Sample"],
  cb: ["Büretteki Derişim (mol/L)", "Burette Concentration (mol/L)"], va: ["Örnek Hacmi (mL)", "Sample Volume (mL)"], full: ["Tüm Eğriyi Göster", "Show The Whole Curve"],
  added: ["Eklenen {name}", "{name} Added"], unknown: ["Örneğin Derişimi", "Concentration Of The Sample"], volume: ["Eklenen Hacim (mL)", "Volume Added (mL)"],
  before: ["Ekleyin", "Keep Adding"], beforeText: ["Renk kalıcı olarak değişene kadar büretten ekleyin; yaklaşınca damla damla.", "Add from the burette until the colour changes for good; near the end, drop by drop."], near: ["Yaklaştınız!", "Close!"], nearText: ["Artık tek tek damlatın.", "Now add single drops."],
  end: ["Eşdeğerlik Noktası", "Equivalence Point"], endText: ["Asit ile bazın mol sayıları eşit.", "The moles of acid and base are equal."], past: ["Fazla Eklendi", "Too Much Added"], pastText: ["Eşdeğerlik noktası {v} mL idi.", "The equivalence point was at {v} mL."],
  scene: ["Büret, erlen ve manyetik karıştırıcı", "Burette, flask and magnetic stirrer"], chart: ["pH Eğrisi", "pH Curve"], range: ["Ayıracın Dönüm Aralığı", "Range Of The Indicator"],
  badInd: ["Bu ayıraç bu titrasyona uygun değil: rengi eşdeğerlik noktasında dönmez.", "This indicator does not suit this titration: it does not change at the equivalence point."],
  note: ["Titrasyonda derişimi bilinen çözelti büretten damlatılır ve bilinmeyen hesaplanır: c₁·V₁ = c₂·V₂ (bire bir tepkimeler). Ayıracın rengi döndüğünde dönüm noktasına, mol sayıları eşitlendiğinde eşdeğerlik noktasına gelinir; iyi seçilmiş ayıraçta ikisi neredeyse aynıdır. pH 25 °C için hesaplanır, derişimler aktiflik düzeltmesi olmadan alınır. Bir damla 0,05 mL sayılır. Asit ve bazla gerçek çalışmada gözlük ve eldiven takılır.", "In a titration a solution of known concentration is added from the burette to find the unknown one: c₁·V₁ = c₂·V₂ (for one-to-one reactions). The end point is where the indicator changes, the equivalence point is where the moles are equal; with a well-chosen indicator they nearly coincide. pH is worked out for 25 °C, without activity corrections. One drop is taken as 0.05 mL. Wear goggles and gloves when working with real acids and bases."],
};
const fields = settings({ kind: oneOf(...Object.keys(kinds)), ind: oneOf("phenol", "bromo", "methyl"), ca: range(0.04, 0.2, 0.005), cb: range(0.05, 0.2, 0.05), va: range(10, 25, 5), full: flag });
// The tap: mL a second. `stop`: where it is closed by itself.
const at = (s, now) => Math.min(s.stop ?? MAX, elapsed(s.clock, now, s.rate));
const limit = (s) => s.stop ?? MAX;
const shut = (s, v) => ({ ...s, rate: 0, stop: null, clock: stopped(Math.min(MAX, Math.max(0, Number(v.toFixed(4))))) });
const empty = (s) => shut(s, 0);
export const def = {
  id: "titration",
  words,
  initial: () => ({ kind: "strong", ind: "phenol", ca: 0.11, cb: 0.1, va: 20, full: false, rate: 1.5, stop: 21.9, clock: { at: 12, since: serverNow() } }),
  check: (s) => (fields.check(s) && equivalence(s) < MAX + 31 && within(s.rate, 0, 20) && (s.stop === null || within(s.stop, 0, MAX)) && goodClock(s.clock) && within(s.clock.at, 0, MAX) ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    const v = at(s, now);
    const run = (rate, stop = null) => (v >= (stop ?? MAX) ? s : { ...s, rate, stop, clock: { at: v, since: now } });
    switch (action) {
      case "open": return run(1.6);
      case "slow": return run(0.25);
      case "close": return s.clock.since === null ? s : shut(s, v);
      case "volume": return within(value, 0, MAX) ? shut(s, value) : s;
      case "one": return v >= MAX ? s : shut(s, v + DROP);
      case "toEnd": { const end = Math.min(MAX, equivalence(s)); return v >= end - 1e-6 ? shut(s, end) : run(Math.max(1, (end - v) / 3), end); }
      case "restart": return empty(s);
      case "sample": { let ca = s.ca; while (ca === s.ca) ca = Number((0.04 + Math.floor(Math.random() * 25) * 0.005).toFixed(3)); return empty({ ...s, ca }); }
      case "kind": case "cb": case "va": { const next = fields.put(s, action, value); return next === s ? s : empty(next); }
      case "ind": case "full": return fields.put(s, action, value);
      default: return s;
    }
  },
  controls(s, w) {
    const v = at(s, serverNow());
    const going = s.clock.since !== null && v < limit(s);
    return [
      going ? { id: "close", type: "button", label: w("close"), icon: PiStopBold, main: true } : { id: "open", type: "button", label: w("open"), icon: PiDropHalfBold, main: true, disabled: v >= MAX },
      { id: "slow", type: "button", label: w("slow"), icon: PiDropBold, disabled: v >= MAX }, { id: "one", type: "button", label: w("one"), icon: PiDropBold, disabled: v >= MAX },
      { id: "toEnd", type: "button", label: w("toEnd"), icon: PiArrowLineRightBold }, { id: "restart", type: "button", label: w("restart"), icon: PiArrowCounterClockwiseBold }, { id: "sample", type: "button", label: w("sample"), icon: PiFlaskBold },
      ...fields.controls(s, w, ["kind", "ind", "full", "cb", "va"]),
    ];
  },
};

export default function Titration() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const now = serverNow();
  const v = at(s, now);
  const going = s.clock.since !== null && v < limit(s);
  useRedraw(going);
  const t = (now / 1000) % 10000;
  const acid = kinds[s.kind].acid;
  const ph = phAt(s, v);
  const end = equivalence(s);
  const { stops } = indicators[s.ind];
  const colour = mixed(colourAt(stops, ph), "#eef7fc", 0.12);
  const curve = useMemo(() => Array.from({ length: 401 }, (_, n) => (n * MAX) / 400).concat([-0.1, -0.05, -0.02, 0, 0.02, 0.05, 0.1].map((by) => end + by)).filter((x) => x >= 0 && x <= MAX).sort((a, b) => a - b).map((x) => [x, phAt({ kind: s.kind, ca: s.ca, cb: s.cb, va: s.va }, x)]), [s.kind, s.ca, s.cb, s.va, end]);
  const state = Math.abs(v - end) <= DROP * 0.8 ? "end" : v > end ? "past" : v > end - 1 ? "near" : "before";
  const fits = (() => { const [from, to] = [stops[0][0], stops.at(-1)[0]]; const [a, b] = [phAt(s, end - 0.15), phAt(s, end + 0.15)].sort((x, y) => x - y); return b > from && a < to; })();
  const titrant = acid ? "NaOH" : "HCl";
  const sample = { strong: "HCl", weak: "CH₃COOH", ammonia: "NH₃" }[s.kind];
  const fill = (v / MAX) * 156;
  const spin = going || v > 0 ? t * 9 : 0;
  return (
    <Lab tool={tool} drag={{ x: { label: w("volume"), value: v, set: (ml) => act("volume", ml), min: 0, max: MAX, span: MAX * 1.16 }, parts: { tube: { y: { label: w("volume"), value: v, set: (ml) => act("volume", ml), min: 0, max: MAX, span: -MAX * 2.3 } } } }} more={["full", "cb", "va", "sample"]} note={w("note")}>
      <Say head={w(state)} tone={state === "end" ? "good" : state === "past" ? "bad" : undefined}>{w(`${state}Text`, { v: number(end, 2) })}{!fits && ` ${w("badInd")}`}</Say>
      <Pics>
        <Pic width={390} height={366} label={w("scene")} data-pull="tube">
          <Bench width={390} height={366} top={316} />
          <path d="M330 334V16M330 127H196" stroke="#64748b" strokeWidth="8" strokeLinecap="round" /><rect x="268" y="328" width="110" height="10" rx="4" fill="#475569" /><rect x="162" y="117" width="44" height="20" rx="5" fill="#475569" />
          <rect x="170" y={18 + fill} width="28" height={166 - fill} fill="#cfe8f7" /><ellipse cx="184" cy={18 + fill} rx="14" ry="3" fill="#eef8fd" />
          <path d="M168 6V180L180 196V214H188V196L200 180V6" fill="none" stroke="#7b93ad" strokeWidth="3" strokeLinejoin="round" /><path d="M175 22V172" stroke="#fff" strokeWidth="4" opacity=".7" strokeLinecap="round" />
          {Array.from({ length: 11 }, (_, n) => <g key={n}><path d={`M200 ${18 + n * 15.6}h-${n % 2 ? 7 : 11}`} stroke="#475569" strokeWidth="1.6" />{n % 2 === 0 && <T x="207" y={22.500 + n * 15.6} anchor="start" size="s" halo>{n * 5}</T>}</g>)}
          <g transform={`rotate(${going ? 90 : 0} 184 199)`}><rect x="166" y="195" width="36" height="8" rx="4" fill="#0f766e" /></g><circle cx="184" cy="199" r="6" fill="#134e4a" />
          {going && s.rate > 1 && <path d={`M184 214V${312 - 52}`} stroke="#9ccbe8" strokeWidth="3.5" strokeLinecap="round" />}{going && s.rate <= 1 && <Drops x={184} y={216} to={262} t={t} rate={1.6} color="#7cb9de" />}
          <Shade x={184} y={342} rx={92} /><rect x="106" y="314" width="156" height="28" rx="8" fill="#334155" /><circle cx="238" cy="328" r="6" fill={going ? "#22c55e" : "#94a3b8"} /><rect x="106" y="310" width="156" height="7" rx="3.500" fill="#94a3b8" />
          <Flask x={184} y={310} w={132} h={112} neck={40} level={30 + (s.va + v) * 0.5} fill={colour} opacity={0.93}><ellipse cx="184" cy="302" rx={Math.abs(Math.cos(spin)) * 17 + 4} ry="4" fill="#fff" stroke="#94a3b8" strokeWidth="1.5" /></Flask>
          <T x="160" y="24" anchor="end" halo>{titrant}</T><T x="160" y="42" anchor="end" size="s" soft halo>{`${number(s.cb, 3)} mol/L`}</T>
          <T x="104" y="262" anchor="end" halo>{sample}</T><T x="104" y="280" anchor="end" size="s" soft halo>{`${s.va} mL`}</T>
        </Pic>
        <div className="lab-ch-side">
          <Pic width={390} height={252} label={w("chart")}>
            <Graph x={38} y={30} w={336} h={178} x1={MAX} y1={14} stepX={10} stepY={2} nameX={w("volume")} nameY="pH" number={(value) => number(value)}>
              {(X, Y) => (
                <>
                  <rect x={X(0)} width={X(MAX) - X(0)} y={Y(Math.min(14, stops.at(-1)[0]))} height={Y(stops[0][0]) - Y(stops.at(-1)[0])} fill={colourAt(stops, s.ind === "phenol" ? 10 : (stops[0][0] + stops.at(-1)[0]) / 2)} opacity=".22" /><T x={X(MAX) - 4} y={Y(stops.at(-1)[0]) + 14} anchor="end" size="s" soft>{w("range")}</T>
                  {s.full && <polyline points={line(curve.map(([a, b]) => [X(a), Y(b)]))} fill="none" stroke="#94a3b8" strokeWidth="2" strokeDasharray="4 5" />}
                  <polyline points={line([...curve.filter(([a]) => a < v), [v, ph]].map(([a, b]) => [X(a), Y(b)]))} fill="none" stroke="rgb(var(--brand-600))" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
                  {v >= end - DROP && end <= MAX && <><path d={`M${X(end)} ${Y(0)}V${Y(phAt(s, end))}`} stroke="#15803d" strokeWidth="2" strokeDasharray="5 4" /><circle cx={X(end)} cy={Y(phAt(s, end))} r="6" fill="#fff" stroke="#15803d" strokeWidth="3" /></>}
                  <circle cx={X(v)} cy={Y(ph)} r="8" fill="#dc2626" stroke="#fff" strokeWidth="2.500" />
                </>
              )}
            </Graph>
          </Pic>
          <Facts className="lab-ch-last" items={[{ label: w("added", { name: titrant }), value: `${number(v, 2)} mL` }, { label: "pH", value: number(ph, 2), color: colourAt(indicators.universal.stops, ph) }, { label: `${w("unknown")} (${sample})`, value: v >= end - DROP ? `${number(s.cb, 3)} × ${number(end, 2)} ÷ ${s.va} = ${number(s.ca, 3)} mol/L` : "?" }]} />
        </div>
      </Pics>
    </Lab>
  );
}
