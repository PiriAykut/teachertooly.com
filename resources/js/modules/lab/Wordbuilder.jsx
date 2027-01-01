/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./studioarts.css";
import { PiArrowCounterClockwiseBold, PiArrowRightBold, PiBackspaceBold, PiShuffleBold } from "react-icons/pi";
import { Canvas, Stage } from "../kit/ui";
import useTool from "../kit/useTool";
import { T } from "./scienceParts";
import { allowed, build, enAffixes, nextOf, ownText, randomChain, rootsOf, trAffixes } from "./wordbuilder.logic";

const words = {
  root: ["Kök", "Root"], add: ["Ek Tak", "Add An Affix"], none: ["Ek Seçin", "Choose An Affix"], drop: ["Son Eki Çıkar", "Take The Last One Off"], clear: ["Yalnızca Kök", "Root Only"], random: ["Rastgele Kelime", "Random Word"], next: ["Sonraki Kök", "Next Root"], lang: ["Kelimelerin Dili", "Language Of The Words"], tr: ["Türkçe", "Turkish"], en: ["İngilizce", "English"],
  make: ["Yapım Eki", "Makes A New Word"], bend: ["Çekim Eki", "Changes The Form"], neg: ["Olumsuzluk Eki", "Makes It Negative"],
  g_make: ["Yapım Ekleri", "New Words"], g_neg: ["Olumsuzluk", "Negative"], g_plural: ["Çoğul", "Plural"], g_own: ["İyelik", "Possessive"], g_case: ["Hâl Ve İlgi", "Case"], g_tense: ["Zaman", "Tense"], g_person: ["Kişi", "Person"], g_front: ["Ön Ekler", "Prefixes"], g_back: ["Son Ekler", "Suffixes"],
  plural: ["birden çok", "more than one"], own: ["{who} (iyelik)", "{who} (possessive)"], acc: ["neyi, kimi: belirtme hâli", "the object: accusative"], dat: ["nereye, kime: yönelme hâli", "to: dative"], loc: ["nerede, kimde: bulunma hâli", "in, at: locative"], abl: ["nereden, kimden: ayrılma hâli", "from: ablative"], gen: ["kimin, neyin: ilgi eki", "of: genitive"],
  negText: ["iş yapılmıyor", "the action is not done"], past: ["görülen geçmiş zaman", "definite past"], told: ["duyulan geçmiş zaman", "reported past"], now: ["şimdiki zaman", "present continuous"], will: ["gelecek zaman", "future"], wide: ["geniş zaman", "simple present"], p1: ["işi yapan: ben", "doer: I"], p2: ["işi yapan: sen", "doer: you"], p4: ["işi yapan: biz", "doer: we"], p5: ["işi yapan: siz", "doer: you (plural)"], p6: ["işi yapan: onlar", "doer: they"],
  buffer: ["Kaynaştırma harfi: iki ünlü arasına veya eke “{letter}” girdi.", "Buffer letter: “{letter}” comes in."], soften: ["Ünsüz yumuşaması: {from} → {to}", "The consonant softens: {from} → {to}"], harden: ["Ünsüz benzeşmesi: {from} → {to}", "The consonant hardens: {from} → {to}"], fall: ["Ünlü düşmesi: {from} → {to}", "A vowel drops out: {from} → {to}"], narrow: ["Ünlü daralması: {from} → {to}", "The vowel narrows: {from} → {to}"], front: ["Ünlü uyumuna uymaz: “saat” ince ünlülü ek alır.", "An exception to vowel harmony: “saat” takes front vowels."],
  yToI: ["Ünsüzden sonraki y, i olur: y → i", "A y after a consonant becomes i: y → i"], dropE: ["Okunmayan e, ünlüyle başlayan ekten önce düşer.", "A silent e is dropped before a vowel."], double: ["Son ünsüz ikizleşir: {letter} → {letter}{letter}", "The last consonant is doubled: {letter} → {letter}{letter}"], smooth: ["Ek, ünlü uyumuna göre biçim değiştirir: -lık, -lik, -luk, -lük.", "The affix is joined without a change in spelling."],
  rootOnly: ["Kök, kelimenin anlamlı en küçük parçasıdır. Ona bir ek takın.", "The root is the smallest part with a meaning. Add an affix to it."], full: ["Bu kelimeye buradaki eklerden başkası gelmez.", "No other affix from here fits this word."], scene: ["{word}: {list}", "{word}: {list}"],
  hint: ["Yapım eki yeni bir kelime türetir, çekim eki kelimenin görevini değiştirir. Çekim ekinden sonra yapım eki gelmez.", "Some affixes make a new word (help, helper), others only change its form (help, helped)."],
};
const startOf = (lang) => (lang === "tr" ? { lang, root: "göz", chain: ["lik", "ci"] } : { lang: "en", root: "help", chain: ["ful", "un"] });
export const def = {
  id: "wordbuilder",
  words,
  initial: startOf,
  check: (s) => (["tr", "en"].includes(s.lang) && allowed(s.lang, s.root, s.chain) ? s : null),
  reduce(s, action, value) {
    const roots = rootsOf(s.lang);
    switch (action) {
      case "add": return nextOf(s.lang, s.root, s.chain).includes(value) ? { ...s, chain: [...s.chain, value] } : s;
      case "drop": return s.chain.length ? { ...s, chain: s.chain.slice(0, -1) } : s;
      case "clear": return s.chain.length ? { ...s, chain: [] } : s;
      case "root": return roots.includes(value) && value !== s.root ? { ...s, root: value, chain: [] } : s;
      case "next": return { ...s, root: roots[(roots.indexOf(s.root) + 1) % roots.length], chain: [] };
      case "random": { const root = roots[Math.floor(Math.random() * roots.length)]; return { ...s, root, chain: randomChain(s.lang, root) }; }
      case "lang": return ["tr", "en"].includes(value) && value !== s.lang ? startOf(value) : s;
      default: return s;
    }
  },
  controls: (s, w) => {
    const next = nextOf(s.lang, s.root, s.chain);
    return [
      { id: "random", type: "button", label: w("random"), icon: PiShuffleBold, main: true },
      { id: "next", type: "button", label: w("next"), icon: PiArrowRightBold },
      { id: "drop", type: "button", label: w("drop"), icon: PiBackspaceBold, disabled: !s.chain.length },
      { id: "clear", type: "button", label: w("clear"), icon: PiArrowCounterClockwiseBold, disabled: !s.chain.length },
      { id: "root", type: "choice", label: w("root"), value: s.root, options: rootsOf(s.lang).map((id) => ({ id, label: id })) },
      next.length > 0 && { id: "add", type: "choice", label: w("add"), value: "", options: [{ id: "", label: w("none") }, ...next.map((id) => ({ id, label: (s.lang === "tr" ? trAffixes : enAffixes)[id][0] }))] },
      { id: "lang", type: "choice", label: w("lang"), value: s.lang, options: ["tr", "en"].map((id) => ({ id, label: w(id) })) },
    ];
  },
};
const paints = { root: ["#2563eb", "#1e40af"], make: ["#9333ea", "#6b21a8"], bend: ["#ea580c", "#9a3412"], neg: ["#dc2626", "#991b1b"] };
// A puzzle piece of a width: a knob on the right, unless it is the last, and a hole on the left.
const piece = (wide, first, final) => `M10 0H${wide - 10}Q${wide} 0 ${wide} 10V30${final ? "" : "c0 9 4 6 10 4c12 -3 12 23 0 20c-6 -2 -10 -5 -10 4"}V78Q${wide} 88 ${wide - 10} 88H10Q0 88 0 78V${first ? "10" : "58c0 -9 4 -6 10 -4c12 3 12 -23 0 -20c-6 2 -10 5 -10 -4V10"}Q0 0 10 0Z`;
const letterWidth = (letter) => ("iıIlfjrt'".includes(letter) ? 15 : "mw".includes(letter) ? 36 : 25);

function roleOf(id, lang, w) {
  if (lang === "en") return null;
  const group = trAffixes[id][4];
  return group === "plural" ? w("plural") : group === "own" ? w("own", { who: ownText[id] }) : id === "neg" ? w("negText") : group ? w(id) : null;
}
export default function Wordbuilder() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const made = build(s.lang, s.root, s.chain);
  const next = nextOf(s.lang, s.root, s.chain);
  const affixes = s.lang === "tr" ? trAffixes : enAffixes;
  const groupOf = (id) => (s.lang === "tr" ? affixes[id][4] ?? affixes[id][3] : affixes[id][2] ? "front" : "back");
  const groups = [...new Set(next.map(groupOf))];
  const wide = made.pieces.map(({ text }) => Math.max(66, 34 + [...text].reduce((sum, letter) => sum + letterWidth(letter), 0)));
  const all = wide.reduce((sum, one) => sum + one, 0);
  const k = Math.min(1.25, 670 / all);
  let x = 0;
  const notes = made.events.map((event) => w(event.rule === "drop" ? "fall" : event.rule, event.rule === "drop" ? { from: event.from, to: event.to } : event));
  const roles = s.chain.map((id) => [id, roleOf(id, s.lang, w)]).filter(([, role]) => role);
  return (
    <Stage tool={tool} controls={["add"]} className="lab-sc">
      <p className="lab-ar-word" lang={s.lang}>{made.pieces.map((one, n) => <span key={`${one.id}${n}`} style={{ color: paints[one.kind][1] }}>{one.text}</span>)}</p>
      <Canvas width={710} height={158} label={w("scene", { word: made.word, list: made.pieces.map((one) => one.text).join(" + ") })}>
        <g transform={`translate(${355 - (all * k) / 2} ${66 - 44 * k}) scale(${k})`}>
          {made.pieces.map((one, n) => ({ ...one, n, at: (x += wide[n]) - wide[n] })).reverse().map(({ id, text, kind, n, at }) => (
            <g key={`${id}${n}`} className="lab-ar-move" style={{ transform: `translateX(${at}px)` }}>
              <g className={n === made.pieces.length - 1 && n ? "lab-ar-snap" : ""}>
                <path d={piece(wide[n], n === 0, n === made.pieces.length - 1)} fill={paints[kind][0]} stroke="#fff" strokeWidth="2.5" />
                <text x={wide[n] / 2 + (n ? 4 : 0)} y="57" textAnchor="middle" style={{ fontSize: 40, fontWeight: 800, fill: "#fff" }}>{text}</text>
              </g>
            </g>
          ))}
        </g>
        {["root", ...new Set(made.pieces.slice(s.chain.length ? 0 : 1).map((one) => one.kind).filter((kind) => kind !== "root"))].map((kind, n, list) => <g key={kind} transform={`translate(${355 + (n - (list.length - 1) / 2) * 210} 143)`}><circle cx="-74" cy="-6" r="7" fill={paints[kind][0]} /><T x="-60" anchor="start" size="s">{w(kind)}</T></g>)}
      </Canvas>
      <div className="lab-ar-mean" lang={s.lang}>
        <b>{made.means}</b>
        {roles.length > 0 && <p>{roles.map(([id, role], n) => <span key={id}>{n > 0 && " · "}<i>-{made.pieces.find((one) => one.id === id).text}</i> {role}</span>)}</p>}
        <p data-rule>{notes.length ? notes.map((note) => <span key={note}>{note}</span>) : <span data-soft>{w(s.chain.length ? "smooth" : "rootOnly")}</span>}</p>
      </div>
      {!tool.watching && (
        <div className="lab-ar-tray">
          {!next.length && <p className="tool-hint">{w("full")}</p>}
          {groups.map((group) => (
            <div key={group}><small>{w(`g_${group}`)}</small>{next.filter((id) => groupOf(id) === group).map((id) => <button key={id} type="button" data-kind={affixes[id][s.lang === "tr" ? 3 : 1]} onClick={() => act("add", id)}>{affixes[id][0]}</button>)}</div>
          ))}
        </div>
      )}
    </Stage>
  );
}
