/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useState } from "react";
import { PiImageBold, PiTrashBold } from "react-icons/pi";
import { AskButton, IconButton, newId, Paper, pickPicture, Rows, Stage, TextField, useKitWords } from "../kit/ui";
import useTool from "../kit/useTool";
import { fitText, gridOf, LAYOUTS, pagesOf, pairsIn } from "./cardmaker";
import { pairsOf, pairWords, PAIR_SETS } from "./pairs.data";
import { common, Pages, Side, Tabs } from "./parts";
import { goodSeed, newSeed } from "./seeded";
import { pick } from "../../words";

const words = {
  ...common,
  paper: ["Kartlar", "Cards"], kind: ["Kart Türü", "Card Type"], word: ["Tek Yüzlü", "One-Sided"], double: ["Çift Yüzlü", "Two-Sided"], fold: ["Katlamalı", "Folded"], match: ["Eşleştirme", "Matching"],
  kindWord: ["Kartların yalnızca ön yüzü basılır.", "Only the fronts are printed."], kindDouble: ["Kâğıdı uzun kenarından çevirerek arkalı önlü yazdırın; yüzler üst üste gelir.", "Print on both sides, flipping on the long edge: the sides then meet."], kindDoubleWide: ["Kâğıdı kısa kenarından çevirerek arkalı önlü yazdırın; yüzler üst üste gelir.", "Print on both sides, flipping on the short edge: the sides then meet."],
  kindFold: ["Noktalı çizgiden katlayıp yapıştırın; arkalı önlü yazıcı gerekmez.", "Fold on the dotted line and glue; no two-sided printer needed."], kindMatch: ["İki yüz ayrı kartlar olarak karışık basılır.", "Both sides are printed as cards of their own, mixed."],
  each: ["Sayfadaki Kart", "Cards On A Page"], tone: ["Çerçeve", "Border"], ink: ["Siyah", "Black"], blue: ["Mavi", "Blue"], green: ["Yeşil", "Green"], orange: ["Turuncu", "Orange"], purple: ["Mor", "Purple"], remix: ["Yeniden Karıştır", "Mix Again"],
  front: ["Ön Yüz", "Front"], back: ["Arka Yüz", "Back"], frontImage: ["Ön Yüze Resim", "Picture On The Front"], backImage: ["Arka Yüze Resim", "Picture On The Back"], noImage: ["Resmi Kaldır", "Remove Picture"],
  quick: ["Hızlı Ekle", "Quick Add"], quickHint: ["Her satıra bir kart: kelime = anlamı", "One card a line: word = meaning"], addThese: ["{n} Kart Ekle", "Add {n} Cards"], addCard: ["Kart Ekle", "Add Card"], title: ["Kart Seti Adı", "Name Of The Set"], clear: ["Kartları Temizle", "Clear Cards"], clearAsk: ["Bütün kartlar silinsin mi?", "Delete all the cards?"],
  ...pairWords, none: ["Henüz kart yok. Düzenle görünümünden ekleyin.", "No cards yet. Add some in the Edit view."],
};
const setOf = (id, lang) => pairsOf(id, lang).map((pair) => ({ id: newId(), ...pair }));
// The language of the lesson; a work kept before this was written down shows it by its letters.
const langOf = (s) => (["tr", "en"].includes(s.lang) ? s.lang : /[çğıöşü]/i.test(`${s.title} ${s.cards.map((card) => `${card?.a} ${card?.b}`).join(" ")}`) ? "tr" : "en");
const KINDS = ["word", "double", "fold", "match"];
const tones = { ink: "#111827", blue: "#2563eb", green: "#0f8a5f", orange: "#d9480f", purple: "#7c3aed" };
const picture = (url) => (typeof url === "string" && /^data:image\/(png|jpeg|webp|gif);base64,/.test(url) && url.length < 800000 ? url : null);
const cleanCard = (card) => {
  const out = { id: typeof card?.id === "string" ? card.id.slice(0, 40) : newId(), a: String(card?.a ?? "").slice(0, 300), b: String(card?.b ?? "").slice(0, 300) };
  for (const key of ["aImage", "bImage"]) if (picture(card?.[key])) out[key] = card[key];
  return out;
};
const MAX = 120;

export const def = {
  id: "printcards",
  words,
  initial: (lang) => ({ title: pick(words.opposites, lang), lang: lang === "tr" ? "tr" : "en", mode: "paper", cards: setOf("opposites", lang).slice(0, 8), kind: "match", each: 8, tone: "purple", landscape: false, seed: newSeed() }),
  check(s) {
    if (typeof s.title !== "string" || !Array.isArray(s.cards) || !KINDS.includes(s.kind) || !LAYOUTS[s.each] || !tones[s.tone] || !goodSeed(s.seed)) return null;
    return { title: s.title.slice(0, 120), lang: langOf(s), mode: s.mode === "edit" ? "edit" : "paper", cards: s.cards.slice(0, MAX).map(cleanCard), kind: s.kind, each: s.each, tone: s.tone, landscape: s.landscape === true, seed: s.seed };
  },
  reduce(s, action, value) {
    const put = (good) => (good && value !== s[action] ? { ...s, [action]: value } : s);
    switch (action) {
      case "mode": return put(["edit", "paper"].includes(value));
      case "title": return put(typeof value === "string" && value.length <= 120);
      case "cards": return Array.isArray(value) ? { ...s, cards: value.slice(0, MAX).map(cleanCard) } : s;
      case "clear": return s.cards.length ? { ...s, cards: [] } : s;
      case "kind": return put(KINDS.includes(value));
      case "each": return put(Boolean(LAYOUTS[value]));
      case "tone": return put(Boolean(tones[value]));
      case "landscape": return put(typeof value === "boolean");
      case "remix": return { ...s, seed: newSeed() };
      default: return PAIR_SETS.includes(action) ? { ...s, title: pick(words[action], s.lang), cards: setOf(action, s.lang) } : s;
    }
  },
  controls: (s, w) => {
    const pick = (id, list, label = (one) => w(one)) => ({ id, type: "choice", label: w(id), value: s[id], options: list.map((one) => ({ id: one, label: label(one) })) });
    return [
      pick("mode", ["paper", "edit"]), pick("kind", KINDS), pick("each", Object.keys(LAYOUTS).map(Number), String), pick("tone", Object.keys(tones)),
      { id: "landscape", type: "toggle", label: w("landscape"), value: s.landscape }, s.kind === "match" && { id: "remix", type: "button", label: w("remix") }, s.mode === "edit" && { id: "clear", type: "button", label: w("clear"), confirm: w("clearAsk"), disabled: !s.cards.length },
      ...(s.mode === "edit" ? PAIR_SETS.map((id) => ({ id, type: "button", label: w(id), confirm: w("readyAsk") })) : []),
    ];
  },
  quiet: ["mode"],
};

function Face({ text, image, width, height }) {
  const room = image ? height * 0.34 : height;
  return (
    <div className="su-face">
      {image && <img src={image} alt="" style={{ maxHeight: text ? height * 0.56 : height * 0.92 }} />}
      {text && <p style={{ fontSize: fitText(text, width, room, Math.min(84, height * 0.42)) }}>{text}</p>}
    </div>
  );
}
function Sheets({ s, w }) {
  const [columns, rows] = gridOf(s.each, s.landscape);
  const [width, height] = s.landscape ? [1123 - 60, 794 - 60] : [794 - 60, 1123 - 60];
  const cell = [width / columns, height / rows];
  const cards = s.cards.filter((card) => card.a.trim() || card.b.trim() || card.aImage || card.bImage);
  if (!cards.length) return <p className="kit-empty">{w("none")}</p>;
  const inner = [cell[0] - 46, cell[1] - 46];
  const pages = pagesOf(cards, s.kind, s.each, s.landscape, s.seed).map(({ page, side }, n) => (
    <div key={n} className="su-cut" style={{ gridTemplate: `repeat(${rows}, ${cell[1]}px) / repeat(${columns}, ${cell[0]}px)`, "--tone": tones[s.tone] }}>
      {page.map((card, at) => (
        <div key={at} data-empty={!card || undefined}>
          {card && (side === "both" ? (
            // Halves of one card, folded in the middle: across a wide card, along a tall one.
            <div className="su-fold" data-tall={cell[1] > cell[0] || undefined}>{["a", "b"].map((key) => <Face key={key} text={card[key]} image={card[`${key}Image`]} width={cell[1] > cell[0] ? inner[0] : inner[0] / 2 - 10} height={cell[1] > cell[0] ? inner[1] / 2 - 10 : inner[1]} />)}</div>
          ) : <div><Face text={card.text} image={card.image} width={inner[0]} height={inner[1]} /></div>)}
        </div>
      ))}
    </div>
  ));
  return <Pages><Paper landscape={s.landscape} pages={pages} /></Pages>;
}

function Edit({ tool }) {
  const { state: s, act, w } = tool;
  const k = useKitWords();
  const [quick, setQuick] = useState("");
  const found = pairsIn(quick);
  const one = (card, change, key, label, add) => (
    <div className="su-card-side">
      <input className="tool-input" value={card[key]} maxLength={300} aria-label={w(label)} placeholder={w(label)} onChange={(event) => change({ ...card, [key]: event.target.value })} />
      {card[`${key}Image`] ? <><img src={card[`${key}Image`]} alt="" /><IconButton Icon={PiTrashBold} label={w("noImage")} onClick={() => { const { [`${key}Image`]: gone, ...rest } = card; return gone && change(rest); }} /></> : <IconButton Icon={PiImageBold} label={w(add)} onClick={() => pickPicture(k, (url) => change({ ...card, [`${key}Image`]: url }), 600)} />}
    </div>
  );
  return (
    <div className="su-form">
      <TextField label={w("title")} max={120} value={s.title} onChange={(value) => act("title", value)} />
      <div><p className="kit-label">{w("ready")}</p><div className="su-chips" role="group" aria-label={w("ready")}>{PAIR_SETS.map((id) => <AskButton key={id} label={w(id)} ask={w("readyAsk")} onYes={() => act(id)} />)}</div></div>
      <div className="su-box">
        <TextField label={w("quick")} area rows={3} max={8000} value={quick} placeholder={w("quickHint")} onChange={setQuick} />
        <div><button type="button" className="primary-button" disabled={!found.length} onClick={() => { act("cards", [...s.cards, ...found]); setQuick(""); }}>{w("addThese", { n: found.length })}</button></div>
      </div>
      <Rows clear items={s.cards} max={MAX} addLabel={w("addCard")} make={() => ({ id: newId(), a: "", b: "" })} onChange={(cards) => act("cards", cards)} render={(card, change) => <div className="su-fields">{one(card, change, "a", "front", "frontImage")}{one(card, change, "b", "back", "backImage")}</div>} />
    </div>
  );
}

export default function Printcards() {
  const tool = useTool(def);
  const { state: s, w } = tool;
  const edit = s.mode === "edit" && !tool.watching;
  const about = s.kind === "double" && s.landscape ? "kindDoubleWide" : `kind${s.kind[0].toUpperCase()}${s.kind.slice(1)}`;
  return (
    <Stage tool={tool} keep sheets={!edit} picture={!edit} landscape={s.landscape} title={s.title} className={edit ? "" : "su-split"} controls={edit ? ["mode", "kind", "each", "tone", "landscape", "remix", "clear", ...PAIR_SETS] : false} aside={!edit && <Side tool={tool}><p className="su-hint">{w(about)}</p></Side>}>
      <Tabs tool={tool} />
      {edit ? <Edit tool={tool} /> : <Sheets s={s} w={w} />}
    </Stage>
  );
}
