/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { PiDropBold, PiTrashBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import Strip from "../kit/Strip";
import useTool from "../kit/useTool";
import { bandOf, characterOf, indicators, substances } from "./acidbase.data";
import { along, colourAt, ease, mixed, raisedText } from "./chem.logic";
import { Beaker, Bench, Dropper, Drops, Pic, Pics, Say, Shade, useIds } from "./chemParts";
import { flag, oneOf, range, settings, within } from "./science.logic";
import { Facts, Lab, T, useNumber, useRedraw } from "./scienceParts";
import { pick } from "../../words";

const words = {
  sub: ["Madde", "Substance"], ownSub: ["Kendi Çözeltim", "My Own Solution"], own: ["Çözeltimin pH Değeri", "pH Of My Solution"], ind: ["Ayıraç", "Indicator"], drop: ["Ayıraç Damlat", "Add The Indicator"], meter: ["pH Metre", "pH Meter"], wipe: ["Ölçekteki Maddeleri Sil", "Clear The Scale"],
  universal: ["Evrensel", "Universal"], litmus: ["Turnusol", "Litmus"], phenol: ["Fenolftalein", "Phenolphthalein"], methyl: ["Metil Oranj", "Methyl Orange"], bromo: ["Bromtimol Mavisi", "Bromothymol Blue"], cabbage: ["Kırmızı Lahana", "Red Cabbage"],
  guess: ["Asit Mi, Baz Mı?", "Acid Or Base?"], guessText: ["Tahmin edin, sonra ayıracı damlatın.", "Take a guess, then add the indicator."],
  acid: ["Asidik", "Acidic"], base: ["Bazik", "Basic"], neutral: ["Nötr", "Neutral"], colourSays: ["{ind}: {colour}. pH {from} ile {to} arasında.", "{ind}: {colour}. The pH is between {from} and {to}."], aboutSays: ["Renk, pH değerinin yaklaşık {ph} olduğunu gösteriyor.", "The colour shows a pH of about {ph}."],
  unsure: ["Kesin Değil", "Not Certain"], character: ["Özellik", "Character"], colour: ["Ayıracın Rengi", "Colour Of The Indicator"], hydrogen: ["[H⁺] (mol/L)", "[H⁺] (mol/L)"],
  moreAcid: ["Asit", "Acid"], moreBase: ["Baz", "Base"], scene: ["{name} dolu beher ve damlalık", "A beaker of {name} and a dropper"], scale: ["pH Ölçeği", "pH Scale"],
  note: ["pH değerleri 25 °C için tipik değerlerdir; gerçek örneklerde biraz değişir. pH 1 azalırsa H⁺ derişimi 10 katına çıkar. Saf su havadaki karbondioksiti çözünce pH değeri 5,6 dolayına iner. Fenolftalein çok kuvvetli bazda (pH 13 üstü) zamanla renksizleşir. Lavabo açıcı ve güçlü temizleyiciler yakıcıdır: dokunulmaz, birbirine karıştırılmaz. Hiçbir madde tadılmaz.", "The pH values are typical ones at 25 °C; real samples vary a little. One pH step down means ten times more H⁺. Pure water drops to about pH 5.6 as it takes up carbon dioxide from the air. In very strong bases (above pH 13) phenolphthalein slowly loses its colour. Drain cleaner and strong cleaners burn: never touch or mix them. Never taste anything."],
};
const ids = Object.keys(substances);
const fields = settings({ sub: oneOf(...ids, "ownSub"), ind: oneOf(...Object.keys(indicators)), own: range(0, 14, 0.1), meter: flag });
const phOf = (s) => (s.sub === "ownSub" ? s.own : substances[s.sub][0]);
export const def = {
  id: "acidbase",
  words,
  initial: () => ({ sub: "lemon", ind: "universal", own: 7, meter: false, at: serverNow(), seen: ["lemon", "soap", "water"] }),
  check: (s) => (fields.check(s) && (s.at === null || within(s.at, 0, 1e15)) && Array.isArray(s.seen) && s.seen.length <= ids.length && new Set(s.seen).size === s.seen.length && s.seen.every((id) => ids.includes(id)) ? s : null),
  reduce(s, action, value) {
    switch (action) {
      case "drop": return { ...s, at: serverNow(), seen: s.sub === "ownSub" || s.seen.includes(s.sub) ? s.seen : [...s.seen, s.sub] };
      case "wipe": return s.seen.length ? { ...s, seen: [] } : s;
      case "sub": case "ind": { const next = fields.put(s, action, value); return next === s ? s : { ...next, at: null }; }
      default: return fields.put(s, action, value);
    }
  },
  controls: (s, w) => [
    { id: "drop", type: "button", label: w("drop"), icon: PiDropBold, main: true }, ...fields.controls(s, w, ["meter"]), { id: "wipe", type: "button", label: w("wipe"), icon: PiTrashBold, disabled: !s.seen.length },
    ...fields.controls(s, w, ["ind", "sub", s.sub === "ownSub" && "own"], { sub: (id) => (id === "ownSub" ? w(id) : pick(substances[id].slice(2), w.site ?? w.lang)) }),
  ],
};

export default function Acidbase() {
  const tool = useTool(def);
  const { state: s, act, w, lang } = tool;
  const number = useNumber(tool);
  const id = useIds();
  const t = s.at === null ? 0 : (serverNow() - s.at) / 1000;
  useRedraw(s.at !== null && t < 4);
  const nameOf = (one) => (one === "ownSub" ? w(one) : pick(substances[one].slice(2), lang));
  const ph = phOf(s);
  const { stops } = indicators[s.ind];
  const plain = s.sub === "ownSub" ? "#e6f4fb" : substances[s.sub][1];
  const target = colourAt(stops, ph);
  const way = s.at === null ? 0 : ease(along(t, 0.5, 2.6));
  const known = s.at !== null && t > 2.2;
  const band = bandOf(s.ind, ph);
  const sure = !band || characterOf(ph) === characterOf((band.from + band.to) / 2) && (band.to <= 7 || band.from >= 7);
  const character = known || s.meter ? (s.meter || sure ? characterOf(ph) : "unsure") : null;
  const colour = band ? pick(band.name, lang) : "";
  const Y = (value) => 24 + value * 20.6;
  // Names stand at their pH, pushed apart where they would touch.
  const shown = [...s.seen].filter((one) => one !== s.sub || known).sort((a, b) => substances[a][0] - substances[b][0]);
  const places = shown.map((one) => Y(substances[one][0]));
  for (let n = 1; n < places.length; n += 1) places[n] = Math.max(places[n], places[n - 1] + 21);
  for (let n = places.length - 1, most = 320; n >= 0; n -= 1, most = places[n + 1] - 21) places[n] = Math.min(places[n], most);
  return (
    <Lab tool={tool} drag={{ parts: { scale: { y: { id: "own", span: -18 } } } }} more={["wipe"]} note={w("note")} without={["sub"]}
      top={<Strip current={s.sub} className="lab-sc-list lab-ch-list" role="group" aria-label={w("sub")}>{[...ids, "ownSub"].map((one) => <button key={one} type="button" aria-pressed={one === s.sub} onClick={() => act("sub", one)}>{s.seen.includes(one) && <i style={{ background: colourAt(indicators.universal.stops, substances[one][0]) }} />}{nameOf(one)}</button>)}</Strip>}>
      {known ? <Say head={`${nameOf(s.sub)}: ${w(character)}`}>{band ? w("colourSays", { ind: w(s.ind), colour, from: number(band.from), to: number(band.to) }) : w("aboutSays", { ph: number(ph, 0) })}</Say> : <Say head={w("guess")}>{w("guessText")}</Say>}
      <Pics>
        <div className="lab-ch-side">
          <Pic width={390} height={274} label={w("scene", { name: nameOf(s.sub) })}>
            <Bench width={390} height={274} top={226} />
            <Beaker x={158} y={252} w={150} h={150} level={88} fill={mixed(plain, target, way * 0.93)} opacity={0.92}>
              {way > 0 && way < 1 && [0, 1, 2, 3, 4, 5].map((n) => <ellipse key={n} cx={158 + Math.sin(n * 2.1 + t) * 32 * way} cy={176 + n * 9 * way + 4} rx={10 + way * 34} ry={6 + way * 16} fill={target} opacity={(1 - way) * 0.65} />)}
            </Beaker>
            {s.at !== null && t < 3 && <><Dropper x={158} y={99} fill={mixed(target, "#7c3aed", 0.25)} />{t > 0.2 && t < 2.3 && <Drops x={158} y={101} to={164} t={t} rate={1.8} color={mixed(target, "#7c3aed", 0.15)} />}</>}
            {s.meter && <><path d="M205 64V218" stroke="#94a3b8" strokeWidth="9" strokeLinecap="round" /><circle cx="205" cy="219" r="6" fill="#cbd5e1" stroke="#64748b" strokeWidth="2" /><path d="M205 64Q205 30 250 30H286Q318 30 318 84" fill="none" stroke="#475569" strokeWidth="3" /><Shade x={318} y={252} rx={56} /><rect x="268" y="84" width="100" height="166" rx="14" fill="#334155" /><rect x="278" y="96" width="80" height="58" rx="7" fill="#d9f2dc" /><T x="318" y="136" color="#14532d" style={{ fontSize: 30, fontWeight: 800 }}>{number(ph)}</T><T x="318" y="180" color="#fff">pH</T>{[298, 318, 338].map((x, n) => <circle key={x} cx={x} cy="212" r="7" fill={["#22c55e", "#94a3b8", "#ef4444"][n]} />)}</>}
            <T x="158" y="267" halo size="s">{nameOf(s.sub)}</T>
          </Pic>
          <Facts items={[{ label: w("character"), value: character ? w(character) : "?" }, { label: "pH", value: s.meter ? number(ph) : known ? (band ? `${number(band.from)} – ${number(band.to)}` : `≈ ${number(ph, 0)}`) : "?", color: known || s.meter ? colourAt(indicators.universal.stops, ph) : "#cbd5e1" }, { label: w("hydrogen"), value: s.meter || (known && !band) ? `10${raisedText(String(-Math.round(ph))).replace("⁻0", "⁰")}` : "?" }]} />
        </div>
        <Pic width={390} height={348} label={w("scale")} data-pull="scale">
          <defs><linearGradient id={id("u")} x1="0" x2="0" y1="0" y2="1">{Array.from({ length: 29 }, (_, n) => <stop key={n} offset={n / 28} stopColor={colourAt(indicators.universal.stops, n / 2)} />)}</linearGradient><linearGradient id={id("i")} x1="0" x2="0" y1="0" y2="1">{Array.from({ length: 57 }, (_, n) => <stop key={n} offset={n / 56} stopColor={colourAt(stops, n / 4)} />)}</linearGradient></defs>
          <rect x="62" y={Y(0) - 11} width="46" height={Y(14) - Y(0) + 22} rx="10" fill={`url(#${id("u")})`} /><rect x="116" y={Y(0) - 11} width="46" height={Y(14) - Y(0) + 22} rx="10" fill={`url(#${id("i")})`} stroke="#cbd5e1" />
          {Array.from({ length: 15 }, (_, n) => <T key={n} x="85" y={Y(n) + 5} color={n > 4 && n < 7 ? "#3b2f05" : "#fff"}>{n}</T>)}
          <T x="139" y="341" size="s">{w(s.ind)}</T>
          <T x="32" y="76" size="s">{w("moreAcid")}</T><path d="M32 86V46M24 56L32 44L40 56" transform="translate(0 -32)" fill="none" stroke="#d7263d" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <T x="32" y="173" size="s" anchor="middle">{w("neutral")}</T><path d="M56 168.200H166" stroke="#0f172a" strokeWidth="1.5" strokeDasharray="4 4" />
          <T x="32" y="272" size="s">{w("moreBase")}</T><path d="M32 284V318M24 308L32 320L40 308" fill="none" stroke="#5b2d91" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          {shown.map((one, n) => { const at = Y(substances[one][0]); const live = one === s.sub; return <g key={one}><path d={`M164 ${at}L186 ${places[n]}`} stroke={live ? "#0f172a" : "#94a3b8"} strokeWidth={live ? 2.5 : 1.5} /><circle cx="190" cy={places[n]} r={live ? 6 : 4.5} fill={colourAt(indicators.universal.stops, substances[one][0])} stroke="#fff" strokeWidth="1.5" /><T x="201" y={places[n] + 5} anchor="start" size={live ? "m" : "s"} style={live ? { fontWeight: 800 } : { fontWeight: 500 }}>{`${nameOf(one)} · ${number(substances[one][0])}`}</T></g>; })}
          {s.sub === "ownSub" && (known || s.meter) && <><path d={`M164 ${Y(ph)}l14 -8v16z`} fill="#0f172a" /><T x="184" y={Y(ph) + 5} anchor="start" halo>{`pH ${number(ph)}`}</T></>}
        </Pic>
      </Pics>
    </Lab>
  );
}
