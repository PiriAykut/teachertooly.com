/* eslint-disable react-refresh/only-export-components */
import "./visual.css";
import { useState } from "react";
import { PiCheckCircleBold, PiCheckFatBold, PiEyeBold, PiPencilSimpleBold, PiPlusBold, PiArrowUUpLeftBold, PiTrashBold, PiXCircleBold } from "react-icons/pi";
import { AskButton, Controls, IconButton, Stage, TextField } from "../kit/ui";
import useTool from "../kit/useTool";
import { COLORS, isMarks, PicField, Pick, Result, soft, useCarry } from "./visual/parts";
import { isId, isList, isPic, isText, makeId, shuffled, uniqueIds } from "./visual/sound";
import { pick } from "../../words";

const words = {
  check: ["Kontrol Et", "Check"], solve: ["Yanıtı Göster", "Show The Answer"], again: ["Kartları Topla", "Gather The Cards"],
  example: ["Hazır Etkinlik", "Ready Activity"], choose: ["Seçin", "Choose"], recycle: ["Geri Dönüşüm Kutuları", "Recycling Bins"], living: ["Canlı Ve Cansız Varlıklar", "Living And Non-Living Things"], words3: ["Sözcük Türleri", "Kinds Of Words"],
  edit: ["Düzenle", "Edit"], title: ["Başlık", "Title"], groups: ["Gruplar", "Groups"], group: ["{n}. Grup", "Group {n}"], addGroup: ["Grup Ekle", "Add Group"], cards: ["Kartlar", "Cards"], card: ["Kart {n}", "Card {n}"], addCard: ["Kart Ekle", "Add Card"], remove: ["Sil", "Delete"], clear: ["Hepsini Sil", "Delete All"], clearAsk: ["Bütün gruplar ve kartlar silinsin mi?", "Delete all groups and cards?"],
  editHint: ["Her kartın doğru gruplarını işaretleyin; birden fazla grup doğru olabilir.", "Mark the right groups of each card; more than one may be right."], tray: ["Kartlar", "Cards"], hint: ["Kartı grubuna sürükleyin ya da karta, sonra gruba dokunun.", "Drag a card to its group, or tap the card and then the group."], good: ["Hepsi doğru!", "All correct!"], more: ["kart doğru yerde.", "cards are in the right place."], empty: ["Kart kalmadı.", "No cards left."], unnamed: ["Grup", "Group"], first: ["Kontrol için kartların doğru grupları işaretlenmeli (Düzenle).", "To check, mark the right groups of the cards first (Edit)."],
};
const MOST = 40;
// Cards with the numbers of their groups; more than one where more than one is right.
const games = {
  recycle: { groups: [["Kâğıt", "Paper"], ["Cam", "Glass"], ["Plastik", "Plastic"], ["Metal", "Metal"]], cards: [["Gazete", "Newspaper", 0], ["Karton Kutu", "Cardboard Box", 0], ["Eski Defter", "Old Notebook", 0], ["Kavanoz", "Jam Jar", 1], ["Cam Şişe", "Glass Bottle", 1], ["Su Şişesi", "Plastic Bottle", 2], ["Yoğurt Kabı", "Yoghurt Tub", 2], ["Konserve Kutusu", "Food Tin", 3], ["İçecek Kutusu", "Drinks Can", 3]], title: ["Atıkları Doğru Kutuya At", "Put The Waste In The Right Bin"] },
  living: { groups: [["Canlı", "Living"], ["Cansız", "Non-Living"]], cards: [["Kedi", "Cat", 0], ["Ağaç", "Tree", 0], ["Mantar", "Mushroom", 0], ["Karınca", "Ant", 0], ["Taş", "Stone", 1], ["Su", "Water", 1], ["Bulut", "Cloud", 1], ["Bisiklet", "Bicycle", 1]], title: ["Canlı Mı, Cansız Mı?", "Living Or Non-Living?"] },
  words3: { groups: [["İsim", "Noun"], ["Sıfat", "Adjective"], ["Fiil", "Verb"]], cards: [["kitap", "book", 0, 2], ["güzel", "beautiful", 1], ["koştu", "ran", 2], ["okul", "school", 0], ["büyük", "big", 1], ["yazdı", "wrote", 2], ["yaz", "play", 0, 2], ["mavi", "blue", 1], ["düşündü", "thought", 2]], title: ["Sözcüğün Türü Ne?", "What Kind Of Word Is It?"] },
};
function load(id, lang) {
  const t = lang === "tr" ? 0 : 1;
  const groups = games[id].groups.map((one, n) => ({ id: makeId(), name: pick(one, lang), c: COLORS[[0, 2, 3, 7][n]] }));
  const cards = shuffled(games[id].cards).map((one) => {
    // "book" is also a verb, "kitap" is not; in another language it may be neither, so the words stay English.
    const right = one.slice(2).slice(0, one[0] === "kitap" && t === 0 ? 1 : 2);
    return { id: makeId(), text: id === "words3" ? one[t] : pick(one, lang), pic: null, in: right.map((n) => groups[n].id), at: null };
  });
  return { title: pick(games[id].title, lang), groups, cards, checked: null };
}

export const def = {
  id: "sorting",
  words,
  initial: (lang) => load("recycle", lang),
  secret: true,
  view: (s) => ({ ...s, cards: s.cards.map((one) => ({ ...one, in: [] })) }),
  check: (s) => (isText(s.title, 120) && isMarks(s.checked) && isList(s.groups, 8, (one) => isId(one.id) && isText(one.name, 40) && COLORS.includes(one.c)) && uniqueIds(s.groups)
    && isList(s.cards, MOST, (one) => isId(one.id) && isText(one.text, 80) && isPic(one.pic) && isList(one.in, 8, (id) => s.groups.some((group) => group.id === id)) && (one.at === null || s.groups.some((group) => group.id === one.at))) && uniqueIds(s.cards) ? s : null),
  reduce(s, action, value) {
    const put = (id, change) => ({ ...s, checked: null, cards: s.cards.map((one) => (one.id === id ? { ...one, ...change } : one)) });
    const card = s.cards.find((one) => one.id === value?.id);
    switch (action) {
      case "move": return card && card.at !== value.to && (value.to === null || s.groups.some((one) => one.id === value.to)) ? put(value.id, { at: value.to }) : s;
      case "check": { const known = s.cards.filter((one) => one.in.length); return known.length ? { ...s, checked: Object.fromEntries(known.map((one) => [one.id, one.in.includes(one.at)])) } : s; }
      case "solve": return { ...s, checked: null, cards: s.cards.map((one) => (one.in.length && !one.in.includes(one.at) ? { ...one, at: one.in[0] } : one)) };
      case "again": return { ...s, checked: null, cards: shuffled(s.cards).map((one) => ({ ...one, at: null })) };
      case "load": return games[value?.id] ? load(value.id, value.lang) : s;
      case "title": return isText(value, 120) ? { ...s, title: value } : s;
      case "addGroup": return s.groups.length < 8 ? { ...s, groups: [...s.groups, { id: makeId(), name: "", c: COLORS.find((c) => !s.groups.some((one) => one.c === c)) ?? COLORS[0] }] } : s;
      case "group": return isText(value?.name, 40) ? { ...s, groups: s.groups.map((one) => (one.id === value.id ? { ...one, name: value.name } : one)) } : s;
      case "dropGroup": return s.groups.some((one) => one.id === value) ? { ...s, checked: null, groups: s.groups.filter((one) => one.id !== value), cards: s.cards.map((one) => ({ ...one, in: one.in.filter((id) => id !== value), at: one.at === value ? null : one.at })) } : s;
      case "addCard": return s.cards.length < MOST ? { ...s, checked: null, cards: [...s.cards, { id: makeId(), text: "", pic: null, in: [], at: null }] } : s;
      case "card": return card && (value.text === undefined || isText(value.text, 80)) && (value.pic === undefined || isPic(value.pic)) ? put(value.id, { text: value.text ?? card.text, pic: value.pic === undefined ? card.pic : value.pic }) : s;
      case "right": return card && s.groups.some((one) => one.id === value.group) ? put(value.id, { in: card.in.includes(value.group) ? card.in.filter((id) => id !== value.group) : [...card.in, value.group] }) : s;
      case "dropCard": return s.cards.some((one) => one.id === value) ? { ...s, checked: null, cards: s.cards.filter((one) => one.id !== value) } : s;
      case "clear": return { title: "", groups: [], cards: [], checked: null };
      default: return s;
    }
  },
  controls: (s, w) => {
    const known = s.cards.some((one) => one.in.length);
    const placed = s.cards.some((one) => one.at);
    return [
      { id: "check", type: "button", label: w("check"), icon: PiCheckFatBold, main: true, disabled: !known || !placed },
      { id: "solve", type: "button", label: w("solve"), icon: PiEyeBold, disabled: !known },
      { id: "again", type: "button", label: w("again"), icon: PiArrowUUpLeftBold, disabled: !placed },
    ];
  },
};

export default function Sorting() {
  const tool = useTool(def);
  const { state: s, act, w, lang } = tool;
  const [editing, setEditing] = useState(false);
  const carry = useCarry((id, place) => act("move", { id, to: place === "tray" ? null : place }), tool.watching);
  const n = new Intl.NumberFormat(tool.locale);
  const draw = (one) => {
    const mark = one.at ? s.checked?.[one.id] : undefined;
    return (
      <button key={one.id} type="button" className="lab-card" data-card="" data-good={mark === true ? "" : undefined} data-bad={mark === false ? "" : undefined} disabled={tool.watching} {...carry.card(one.id)}>
        {one.pic && <img src={one.pic} alt="" draggable="false" />}<span>{one.text || (one.pic ? "" : "…")}</span>{mark !== undefined && (mark ? <PiCheckCircleBold className="lab-mark" aria-hidden="true" /> : <PiXCircleBold className="lab-mark" aria-hidden="true" />)}
      </button>
    );
  };
  const waiting = s.cards.filter((one) => !one.at);
  return (
    <Stage tool={tool} keep={editing} controls={["check", "solve", "again"]}
      extra={<button type="button" className="chip" aria-pressed={editing} onClick={() => setEditing(!editing)}><PiPencilSimpleBold aria-hidden="true" />{w("edit")}</button>}
      aside={editing && (
        <div className="lab-editor">
          <div className="lab-row"><Pick tool={{ act: (_, id) => act("load", { id, lang }), controls: [{ id: "example", label: w("example"), value: "none", options: [{ id: "none", label: w("choose") }, ...Object.keys(games).map((id) => ({ id, label: w(id) }))] }] }} id="example" /><AskButton label={w("clear")} ask={w("clearAsk")} disabled={!s.cards.length && !s.groups.length} onYes={() => act("clear")} /></div>
          <TextField label={w("title")} value={s.title} max={120} onChange={(text) => act("title", text)} />
          <p className="lab-name">{w("groups")}</p>
          <div className="lab-form">{s.groups.map((one, at) => <div key={one.id} className="lab-edit"><TextField label={w("group", { n: at + 1 })} value={one.name} max={40} onChange={(name) => act("group", { id: one.id, name })} /><IconButton Icon={PiTrashBold} label={w("remove")} onClick={() => act("dropGroup", one.id)} /></div>)}</div>
          <div className="lab-row"><button type="button" className="chip" disabled={s.groups.length >= 8} onClick={() => act("addGroup")}><PiPlusBold aria-hidden="true" />{w("addGroup")}</button></div>
          <p className="lab-name">{w("cards")}</p>
          <p className="tool-hint">{w("editHint")}</p>
          {s.cards.map((one, at) => (
            <div key={one.id} className="lab-edit">
              <TextField label={w("card", { n: at + 1 })} value={one.text} max={80} onChange={(text) => act("card", { id: one.id, text })} />
              <span className="kit-chips">{s.groups.map((group) => <button key={group.id} type="button" className="chip" aria-pressed={one.in.includes(group.id)} onClick={() => act("right", { id: one.id, group: group.id })}>{group.name || w("unnamed")}</button>)}</span>
              <PicField value={one.pic} side={360} onChange={(pic) => act("card", { id: one.id, pic })} />
              <IconButton Icon={PiTrashBold} label={w("remove")} onClick={() => act("dropCard", one.id)} />
            </div>
          ))}
          <div className="lab-row"><button type="button" className="chip" disabled={s.cards.length >= MOST} onClick={() => act("addCard")}><PiPlusBold aria-hidden="true" />{w("addCard")}</button></div>
        </div>
      )}>
      {s.title && <p className="lab-title">{s.title}</p>}
      <div className="lab-tray" {...carry.drop("tray")} aria-label={w("tray")}>{waiting.map(draw)}{!waiting.length && <p className="lab-soft">{w("empty")}</p>}</div>
      <div className="lab-bins" style={{ "--bins": Math.min(4, s.groups.length || 1) }}>
        {s.groups.map((group) => {
          const mine = s.cards.filter((one) => one.at === group.id);
          return <section key={group.id} style={{ "--tone": group.c, "--tint": soft(group.c, 0.1) }} {...carry.drop(group.id)} aria-label={group.name || w("unnamed")}><h3>{group.name || w("unnamed")}<small>{n.format(mine.length)}</small></h3>{mine.map(draw)}</section>;
        })}
      </div>
      {s.checked && <Result checked={s.checked} locale={tool.locale} good={w("good")} more={w("more")} />}
      {!tool.watching && <><Controls tool={tool} /><p className="tool-hint">{w(s.cards.length && !s.cards.some((one) => one.in.length) ? "first" : "hint")}</p></>}
    </Stage>
  );
}
