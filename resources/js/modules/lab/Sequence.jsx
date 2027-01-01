/* eslint-disable react-refresh/only-export-components */
import "./visual.css";
import { useState } from "react";
import { PiCaretLeftBold, PiCaretRightBold, PiCheckCircleBold, PiCheckFatBold, PiEyeBold, PiPencilSimpleBold, PiPlusBold, PiShuffleBold, PiTrashBold, PiXCircleBold } from "react-icons/pi";
import { AskButton, Controls, IconButton, Stage, TextField } from "../kit/ui";
import useTool from "../kit/useTool";
import { isMarks, PicField, Pick, Result, useCarry } from "./visual/parts";
import { isId, isList, isPic, isText, makeId, mixed, uniqueIds } from "./visual/sound";
import { pick } from "../../words";

const words = {
  check: ["Kontrol Et", "Check"], solve: ["Doğru Sırayı Göster", "Show The Right Order"], mix: ["Karıştır", "Shuffle"], list: ["Alt Alta Göster", "Show As A List"],
  example: ["Hazır Etkinlik", "Ready Activity"], choose: ["Seçin", "Choose"], plant: ["Bir Bitkinin Büyümesi", "How A Plant Grows"], butterfly: ["Kelebeğin Yaşam Döngüsü", "Life Cycle Of A Butterfly"], teeth: ["Diş Fırçalama", "Brushing Your Teeth"], tale: ["Kısa Bir Öykü", "A Short Story"], fractions: ["Kesirleri Küçükten Büyüğe Sırala", "Fractions From Small To Large"],
  edit: ["Düzenle", "Edit"], title: ["Başlık", "Title"], item: ["{n}. Adım", "Step {n}"], add: ["Adım Ekle", "Add A Step"], remove: ["Sil", "Delete"], clear: ["Hepsini Sil", "Delete All"], clearAsk: ["Bütün adımlar silinsin mi?", "Delete all the steps?"], up: ["Öne Al", "Move Earlier"], down: ["Sona Al", "Move Later"],
  editHint: ["Adımları doğru sırasıyla yazın; sınıfa karışık gösterilir.", "Write the steps in the right order; the class sees them shuffled."], hint: ["Kartı sürükleyin ya da karta, sonra gideceği yerdeki karta dokunun.", "Drag a card, or tap it and then the card at the place where it belongs."], good: ["Sıralama doğru!", "The order is right!"], more: ["kart doğru yerde.", "cards are in the right place."], empty: ["“Düzenle”ye dokunup adımları yazın.", "Tap “Edit” and write the steps."],
};
const MOST = 16;
const games = {
  plant: [["Tohum toprağa ekilir.", "A seed is planted in the soil."], ["Tohum çimlenir ve kök salar.", "The seed sprouts and takes root."], ["Gövde uzar, yapraklar çıkar.", "The stem grows and leaves open."], ["Bitki çiçek açar.", "The plant flowers."], ["Çiçek meyveye dönüşür.", "The flower turns into a fruit."]],
  butterfly: [["Yumurta", "Egg"], ["Tırtıl", "Caterpillar"], ["Krizalit", "Chrysalis"], ["Kelebek", "Butterfly"]],
  teeth: [["Diş fırçasını ıslat.", "Wet the toothbrush."], ["Fırçaya diş macunu sür.", "Put toothpaste on it."], ["Dişlerini iki dakika fırçala.", "Brush your teeth for two minutes."], ["Ağzını çalkala.", "Rinse your mouth."], ["Fırçanı yıka ve yerine koy.", "Wash the brush and put it away."]],
  tale: [["Ela sabah erkenden uyandı.", "Ella woke up early in the morning."], ["Kahvaltıda pencerede bir serçe gördü.", "At breakfast she saw a sparrow at the window."], ["Serçenin kanadı incinmişti.", "The sparrow had hurt its wing."], ["Ela onu veterinere götürdü.", "Ella took it to the vet."], ["Bir hafta sonra serçe yeniden uçtu.", "A week later the sparrow flew again."]],
  fractions: ["1/8", "1/4", "1/2", "2/3", "3/4", "1"].map((one) => [one, one]),
};
const mix = (cards) => mixed(cards.map((one) => one.id));
function load(id, lang) {
  const cards = games[id].map((one) => ({ id: makeId(), text: pick(one, lang), pic: null }));
  return { title: pick(words[id], lang), cards, order: mix(cards), checked: null, list: false };
}
const same = (a, b) => `${a?.text.trim()}|${a?.pic ?? ""}` === `${b?.text.trim()}|${b?.pic ?? ""}`;

export const def = {
  id: "sequence",
  words,
  initial: (lang) => load("plant", lang),
  secret: true,
  // Watching screens get the cards as they lie, with names that say nothing about the order.
  view: (s) => ({ ...s, cards: s.order.map((id) => s.cards.find((one) => one.id === id)) }),
  check: (s) => (isText(s.title, 120) && typeof s.list === "boolean" && isMarks(s.checked) && isList(s.cards, MOST, (one) => isId(one.id) && isText(one.text, 200) && isPic(one.pic)) && uniqueIds(s.cards)
    && isList(s.order, MOST, (id) => s.cards.some((one) => one.id === id)) && new Set(s.order).size === s.cards.length && s.order.length === s.cards.length ? s : null),
  reduce(s, action, value) {
    const edit = (cards, order = s.order) => ({ ...s, cards, order, checked: null });
    switch (action) {
      case "move": {
        const from = s.order.indexOf(value?.id);
        if (from < 0 || !Number.isInteger(value.to)) return s;
        const to = Math.min(s.order.length - 1, Math.max(0, value.to));
        if (to === from) return s;
        const order = s.order.filter((id) => id !== value.id);
        order.splice(to, 0, value.id);
        return { ...s, order, checked: null };
      }
      case "check": {
        // Two cards that say the same may stand for each other.
        const find = (id) => s.cards.find((one) => one.id === id);
        return s.cards.length ? { ...s, checked: Object.fromEntries(s.order.map((id, n) => [id, same(find(id), s.cards[n])])) } : s;
      }
      case "solve": return { ...s, order: s.cards.map((one) => one.id), checked: null };
      case "mix": return s.cards.length > 1 ? { ...s, order: mix(s.cards), checked: null } : s;
      case "list": return { ...s, list: value };
      case "load": return games[value?.id] ? { ...load(value.id, value.lang), list: s.list } : s;
      case "title": return isText(value, 120) ? { ...s, title: value } : s;
      case "card": return s.cards.some((one) => one.id === value?.id) ? def.check(edit(s.cards.map((one) => (one.id === value.id ? { ...one, ...value } : one)))) ?? s : s;
      case "add": {
        if (s.cards.length >= MOST) return s;
        const one = { id: makeId(), text: "", pic: null };
        // Not at the end, where it would stand right at once.
        const at = Math.floor(Math.random() * (s.order.length + 1));
        return edit([...s.cards, one], [...s.order.slice(0, at), one.id, ...s.order.slice(at)]);
      }
      case "remove": return edit(s.cards.filter((one) => one.id !== value), s.order.filter((id) => id !== value));
      case "place": {
        const from = s.cards.findIndex((one) => one.id === value?.id);
        const to = from + value?.by;
        if (from < 0 || !s.cards[to]) return s;
        const cards = [...s.cards];
        [cards[from], cards[to]] = [cards[to], cards[from]];
        return edit(cards);
      }
      case "clear": return edit([], []);
      default: return s;
    }
  },
  controls: (s, w) => [
    { id: "check", type: "button", label: w("check"), icon: PiCheckFatBold, main: true, disabled: s.cards.length < 2 },
    { id: "solve", type: "button", label: w("solve"), icon: PiEyeBold, disabled: s.cards.length < 2 },
    { id: "mix", type: "button", label: w("mix"), icon: PiShuffleBold, disabled: s.cards.length < 2 },
    { id: "list", type: "toggle", label: w("list"), value: s.list },
  ],
};

export default function Sequence() {
  const tool = useTool(def);
  const { state: s, act, w, lang } = tool;
  const [editing, setEditing] = useState(false);
  const go = (id, to) => act("move", { id, to });
  const carry = useCarry((id, place) => go(id, Number(place)), tool.watching, (id, other) => { go(id, s.order.indexOf(other)); return true; });
  const n = new Intl.NumberFormat(tool.locale);
  return (
    <Stage tool={tool} keep={editing} controls={["check", "solve", "mix", "list"]}
      extra={<button type="button" className="chip" aria-pressed={editing} onClick={() => setEditing(!editing)}><PiPencilSimpleBold aria-hidden="true" />{w("edit")}</button>}
      aside={editing && (
        <div className="lab-editor">
          <div className="lab-row"><Pick tool={{ act: (_, id) => act("load", { id, lang }), controls: [{ id: "example", label: w("example"), value: "none", options: [{ id: "none", label: w("choose") }, ...Object.keys(games).map((id) => ({ id, label: w(id) }))] }] }} id="example" /><AskButton label={w("clear")} ask={w("clearAsk")} disabled={!s.cards.length} onYes={() => act("clear")} /></div>
          <TextField label={w("title")} value={s.title} max={120} onChange={(text) => act("title", text)} />
          <p className="tool-hint">{w("editHint")}</p>
          {s.cards.map((one, at) => (
            <div key={one.id} className="lab-edit">
              <TextField label={w("item", { n: at + 1 })} value={one.text} max={200} onChange={(text) => act("card", { id: one.id, text })} />
              <PicField value={one.pic} side={420} onChange={(pic) => act("card", { id: one.id, pic })} />
              <span><IconButton Icon={PiCaretLeftBold} label={w("up")} disabled={!at} onClick={() => act("place", { id: one.id, by: -1 })} /><IconButton Icon={PiCaretRightBold} label={w("down")} disabled={at === s.cards.length - 1} onClick={() => act("place", { id: one.id, by: 1 })} /><IconButton Icon={PiTrashBold} label={w("remove")} onClick={() => act("remove", one.id)} /></span>
            </div>
          ))}
          <div className="lab-row"><button type="button" className="chip" disabled={s.cards.length >= MOST} onClick={() => act("add")}><PiPlusBold aria-hidden="true" />{w("add")}</button></div>
        </div>
      )}>
      {s.title && <p className="lab-title">{s.title}</p>}
      {!s.cards.length && <p className="kit-empty">{w("empty")}</p>}
      <ol className="lab-order" data-list={s.list || undefined}>
        {s.order.map((id, at) => {
          const one = s.cards.find((item) => item.id === id);
          const mark = s.checked?.[id];
          const short = one.text.length < 16;
          return (
            <li key={id} {...carry.drop(String(at))}>
              <span className="lab-number">{n.format(at + 1)}</span>
              <button type="button" className="lab-card" data-card="" data-short={short || undefined} data-good={mark === true ? "" : undefined} data-bad={mark === false ? "" : undefined} disabled={tool.watching} {...carry.card(id)}>
                {one.pic && <img src={one.pic} alt="" draggable="false" />}
                <span>{one.text || "…"}</span>
                {mark !== undefined && (mark ? <PiCheckCircleBold className="lab-mark" aria-hidden="true" /> : <PiXCircleBold className="lab-mark" aria-hidden="true" />)}
              </button>
              {!tool.watching && <span className="lab-nudge" data-noprint><IconButton Icon={PiCaretLeftBold} label={w("up")} disabled={!at} onClick={() => go(id, at - 1)} /><IconButton Icon={PiCaretRightBold} label={w("down")} disabled={at === s.order.length - 1} onClick={() => go(id, at + 1)} /></span>}
            </li>
          );
        })}
      </ol>
      {s.checked && <Result checked={s.checked} locale={tool.locale} good={w("good")} more={w("more")} />}
      {!tool.watching && <><Controls tool={tool} /><p className="tool-hint">{w("hint")}</p></>}
    </Stage>
  );
}
