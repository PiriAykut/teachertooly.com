/* eslint-disable react-refresh/only-export-components */
import "./visual.css";
import { Fragment, useEffect, useId, useRef, useState } from "react";
import { PiCheckCircleBold, PiCheckFatBold, PiPencilSimpleBold, PiPlayBold, PiEyeBold, PiTrashBold, PiXCircleBold } from "react-icons/pi";
import { AskButton, Canvas, Choice, Controls, Stage, TextField, Toggle } from "../kit/ui";
import useTool from "../kit/useTool";
import { COLORS, isMarks, Pick, Result } from "./visual/parts";
import { chipWidth, circles, H, OPS, opsOf, regionAt, regions, spot, trayPlaces, W } from "./visual/sets";
import { isId, isInt, isList, isNum, isText, makeId, shuffled, uniqueIds } from "./visual/sound";
import { pick } from "../../words";

const words = {
  n: ["Küme Sayısı", "Number Of Sets"], op: ["Bölgeyi Boya", "Shade A Region"], none: ["Boyama Yok", "No Shading"],
  union: ["A ∪ B (Birleşim)", "A ∪ B (Union)"], inter: ["A ∩ B (Kesişim)", "A ∩ B (Intersection)"], aMinus: ["A \\ B (Fark)", "A \\ B (Difference)"], bMinus: ["B \\ A (Fark)", "B \\ A (Difference)"], sym: ["Yalnız Birinde Olanlar", "In Only One Of A And B"], outA: ["A′ (Tümleyen)", "A′ (Complement)"], outside: ["(A ∪ B)′ (Dışında Kalanlar)", "(A ∪ B)′ (Outside Both)"],
  union3: ["A ∪ B ∪ C (Birleşim)", "A ∪ B ∪ C (Union)"], inter3: ["A ∩ B ∩ C (Kesişim)", "A ∩ B ∩ C (Intersection)"], only3: ["A \\ (B ∪ C) (Yalnız A)", "A \\ (B ∪ C) (Only A)"], outside3: ["(A ∪ B ∪ C)′ (Dışında Kalanlar)", "(A ∪ B ∪ C)′ (Outside All)"],
  play: ["Kartları Topla", "Gather The Cards"], check: ["Kontrol Et", "Check"], solve: ["Yanıtı Göster", "Show The Answer"], lists: ["Elemanları Yaz", "List The Elements"],
  example: ["Hazır Etkinlik", "Ready Activity"], choose: ["Seçin", "Choose"], animals: ["Uçanlar Ve Yüzenler", "Flyers And Swimmers"], numbers: ["Çift Sayılar Ve 3'ün Katları", "Even Numbers And Multiples Of 3"], three: ["2, 3 Ve 5'in Katları", "Multiples Of 2, 3 And 5"],
  edit: ["Düzenle", "Edit"], name: ["{n} Kümesi", "Set {n}"], card: ["Yeni Kart", "New Card"], add: ["Ekle", "Add"], text: ["Yazı", "Text"], remove: ["Kartı Sil", "Delete Card"], keep: ["Bu Yerleşimi Yanıt Yap", "Make This The Answer"], clear: ["Kartları Sil", "Delete All Cards"], clearAsk: ["Bütün kartlar silinsin mi?", "Delete all the cards?"],
  tray: ["Kartları doğru bölgeye sürükleyin.", "Drag the cards to the right region."], keepHint: ["Kartları doğru yerlerine koyup “Bu Yerleşimi Yanıt Yap”a dokunun; kontrol buna göre yapılır.", "Put the cards where they belong and tap “Make This The Answer”; checking uses it."], noAnswer: ["Kontrol için önce yanıt belirlenmeli (Düzenle).", "To check, the answer must be set first (Edit)."],
  good: ["Hepsi doğru yerde!", "All in the right place!"], more: ["kart doğru yerde.", "cards are in the right place."], diagram: ["Venn şeması", "Venn diagram"], count: ["s", "n"],
};
const MOST = 30;
const games = {
  animals: { n: 2, names: [["Uçanlar", "Can Fly"], ["Yüzenler", "Can Swim"]], cards: [["Kartal", "Eagle", 1], ["Serçe", "Sparrow", 1], ["Arı", "Bee", 1], ["Yunus", "Dolphin", 2], ["Köpek Balığı", "Shark", 2], ["Penguen", "Penguin", 2], ["Ördek", "Duck", 3], ["Kuğu", "Swan", 3], ["Salyangoz", "Snail", 0]] },
  numbers: { n: 2, names: [["Çift Sayılar", "Even Numbers"], ["3'ün Katları", "Multiples Of 3"]], cards: [2, 3, 4, 6, 7, 8, 9, 11, 12, 15, 18].map((v) => [String(v), String(v), (v % 2 ? 0 : 1) + (v % 3 ? 0 : 2)]) },
  three: { n: 3, names: [["2'nin Katları", "Multiples Of 2"], ["3'ün Katları", "Multiples Of 3"], ["5'in Katları", "Multiples Of 5"]], cards: [2, 3, 5, 6, 7, 8, 9, 10, 15, 25, 30].map((v) => [String(v), String(v), (v % 2 ? 0 : 1) + (v % 3 ? 0 : 2) + (v % 5 ? 0 : 4)]) },
};
function load(id, lang) {
  const t = lang === "tr" ? 0 : 1;
  const names = [0, 1, 2].map((k) => pick(games[id].names[k], lang) ?? "C");
  return { n: games[id].n, names, op: "none", checked: null, lists: false, on: null, items: shuffled(games[id].cards).map((one) => ({ id: makeId(), text: pick(one, lang), x: null, y: null, home: one[2] })) };
}
const where = (s, one) => (one.x === null ? null : regionAt(s.n, one.x, one.y));
// Cards into regions, each where there is room.
function settle(s, regionOf) {
  const taken = [];
  return s.items.map((one) => {
    const to = regionOf(one);
    if (to === null) return { ...one, x: null, y: null };
    const w = chipWidth(one.text);
    const p = spot(s.n, to, w, taken);
    taken.push({ ...p, w });
    return { ...one, ...p };
  });
}

export const def = {
  id: "venn",
  words,
  initial: (lang) => load("animals", lang),
  secret: true,
  quiet: ["on"],
  view: (s) => ({ ...s, items: s.items.map((one) => ({ ...one, home: null })) }),
  check: (s) => (isInt(s.n, 2, 3) && Array.isArray(s.names) && s.names.length === 3 && isList(s.names, 3, (one) => isText(one, 40)) && (s.op === "none" || opsOf(s.n).includes(s.op)) && isMarks(s.checked) && typeof s.lists === "boolean"
    && isList(s.items, MOST, (one) => isId(one.id) && isText(one.text, 24) && ((one.x === null && one.y === null) || (isNum(one.x, 0, W) && isNum(one.y, 0, H))) && (one.home === null || isInt(one.home, 0, 7))) && uniqueIds(s.items) && (s.on === null || s.items.some((one) => one.id === s.on)) ? s : null),
  reduce(s, action, value) {
    switch (action) {
      case "on": return value === s.on || (value !== null && !s.items.some((one) => one.id === value)) ? s : { ...s, on: value };
      case "n": {
        if (value === s.n || ![2, 3].includes(value)) return s;
        // Cards keep to their sets as far as these still exist.
        const keep = (region) => (region === null ? null : region & ((1 << value) - 1));
        const next = { ...s, n: value, op: "none", checked: null };
        return { ...next, items: settle(next, (one) => keep(where(s, one))).map((one) => ({ ...one, home: keep(one.home) })) };
      }
      case "op": return { ...s, op: value };
      case "lists": return { ...s, lists: value };
      case "name": return isInt(value?.k, 0, 2) && isText(value.text, 40) ? { ...s, names: s.names.map((one, k) => (k === value.k ? value.text : one)) } : s;
      case "load": return games[value?.id] ? load(value.id, value.lang) : s;
      case "move": {
        if (!s.items.some((one) => one.id === value?.id)) return s;
        const inside = Number.isFinite(value.x) && Number.isFinite(value.y) && value.y <= H;
        const p = inside ? { x: Math.round(Math.min(W - 10, Math.max(10, value.x))), y: Math.round(Math.max(10, value.y)) } : { x: null, y: null };
        return { ...s, checked: null, items: s.items.map((one) => (one.id === value.id ? { ...one, ...p } : one)) };
      }
      case "add": {
        const text = String(value ?? "").trim().slice(0, 24);
        return text && s.items.length < MOST ? { ...s, checked: null, items: [...s.items, { id: makeId(), text, x: null, y: null, home: null }] } : s;
      }
      case "text": return s.on && isText(value, 24) ? { ...s, items: s.items.map((one) => (one.id === s.on ? { ...one, text: value } : one)) } : s;
      case "remove": return s.on ? { ...s, checked: null, items: s.items.filter((one) => one.id !== s.on), on: null } : s;
      case "clear": return { ...s, items: [], checked: null, on: null };
      case "keep": return { ...s, checked: null, items: s.items.map((one) => ({ ...one, home: where(s, one) })) };
      case "play": return { ...s, checked: null, on: null, items: shuffled(s.items).map((one) => ({ ...one, x: null, y: null })) };
      case "solve": return { ...s, checked: null, items: settle(s, (one) => one.home ?? where(s, one)) };
      case "check": {
        const known = s.items.filter((one) => one.home !== null);
        return known.length ? { ...s, checked: Object.fromEntries(known.map((one) => [one.id, where(s, one) === one.home])) } : s;
      }
      default: return s;
    }
  },
  controls: (s, w) => {
    const known = s.items.some((one) => one.home !== null);
    return [
      { id: "check", type: "button", label: w("check"), icon: PiCheckFatBold, main: true, disabled: !known || s.items.every((one) => one.x === null) },
      { id: "solve", type: "button", label: w("solve"), icon: PiEyeBold, disabled: !known },
      { id: "play", type: "button", label: w("play"), icon: PiPlayBold, disabled: s.items.every((one) => one.x === null) },
      { id: "n", type: "choice", label: w("n"), value: s.n, options: [2, 3].map((id) => ({ id, label: String(id) })) },
      { id: "op", type: "choice", label: w("op"), value: s.op, options: ["none", ...opsOf(s.n)].map((id) => ({ id, label: w(id) })) },
      { id: "lists", type: "toggle", label: w("lists"), value: s.lists },
    ];
  },
};

const TONES = [COLORS[0], COLORS[1], COLORS[2]];
function Region({ id, n, region }) {
  // Inside some circles and outside the others, one cut after another.
  return circles(n).reduce((inner, _, k) => <g key={k} {...(region & (1 << k) ? { clipPath: `url(#${id}in${k})` } : { mask: `url(#${id}out${k})` })}>{inner}</g>, <rect width={W} height={H} fill="#facc15" fillOpacity="0.75" />);
}

export default function Venn() {
  const tool = useTool(def);
  const { state: s, act, w, lang } = tool;
  const key = `v${useId().replace(/\W/g, "")}`;
  const [editing, setEditing] = useState(false);
  const [fresh, setFresh] = useState("");
  const held = useRef(null);
  const waiting = s.items.filter((one) => one.x === null);
  const box = useRef(null);
  const [big, setBig] = useState(1);
  useEffect(() => {
    // On a narrow screen the cards are drawn larger, so that they can be read and taken.
    const watch = new ResizeObserver(([entry]) => setBig(Math.min(1.7, Math.max(1, 560 / entry.contentRect.width))));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
  const tray = trayPlaces(waiting, big);
  const height = H + (waiting.length || !tool.watching ? tray.height : 0);
  const at = (one) => (one.x === null ? tray.at.get(one.id) : one);
  const round = circles(s.n);
  const letters = ["A", "B", "C"];
  const on = s.items.find((one) => one.id === s.on);
  const onPoint = (kind, { x, y }) => {
    if (kind === "down") {
      const one = [...s.items].reverse().find((item) => { const p = at(item); return Math.abs(p.x - x) < (chipWidth(item.text) / 2 + 3) * big && Math.abs(p.y - y) < 22 * big; });
      if (!one) {
        // A card that was tapped goes where the next tap is.
        if (s.on && !editing) { act("move", { id: s.on, x, y }); act("on", null); } else act("on", null);
        return false;
      }
      const p = at(one);
      held.current = { id: one.id, dx: p.x - x, dy: p.y - y, x, y, far: false };
      act("on", one.id);
      return true;
    }
    const grip = held.current;
    if (!grip) return true;
    if (!grip.far && Math.hypot(x - grip.x, y - grip.y) < 7) return true;
    if (kind === "move") { grip.far = true; act("move", { id: grip.id, x: x + grip.dx, y: Math.min(H, y + grip.dy) }); } else { if (y + grip.dy > H + 6) act("move", { id: grip.id }); act("on", editing ? grip.id : null); held.current = null; }
    return true;
  };
  const press = (one) => (event) => {
    const way = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[event.key];
    if (way) act("move", { id: one.id, x: at(one).x + way[0], y: one.x === null ? H - 30 : one.y + way[1] });
    else if (event.key === "Enter" || event.key === " ") act("on", s.on === one.id ? null : one.id);
    else if (event.key === "Delete") act("move", { id: one.id });
    else return;
    event.preventDefault();
  };
  const op = OPS[s.op];
  const inSet = (test) => s.items.filter((one) => one.x !== null && test(where(s, one))).map((one) => one.text);
  const line = (sign, list) => <Fragment key={sign}><dt>{sign}</dt><dd className="lab-small">{list.length ? `{ ${list.join(", ")} }` : "∅"}</dd><dd className="lab-small">{w("count")}({sign}) = {list.length}</dd></Fragment>;
  return (
    <Stage tool={tool} keep={editing} controls={["check", "solve", "play", "n", "op", "lists"]}
      extra={<button type="button" className="chip" aria-pressed={editing} onClick={() => setEditing(!editing)}><PiPencilSimpleBold aria-hidden="true" />{w("edit")}</button>}
      aside={editing && (
        <div className="lab-editor">
          <div className="lab-row"><Pick tool={{ act: (_, id) => act("load", { id, lang }), controls: [{ id: "example", label: w("example"), value: "none", options: [{ id: "none", label: w("choose") }, ...Object.keys(games).map((id) => ({ id, label: w(id) }))] }] }} id="example" /><AskButton label={w("clear")} ask={w("clearAsk")} disabled={!s.items.length} onYes={() => act("clear")} /></div>
          <div className="lab-form">{round.map((_, k) => <TextField key={k} label={w("name", { n: letters[k] })} value={s.names[k]} max={40} onChange={(text) => act("name", { k, text })} />)}</div>
          <form className="lab-row" onSubmit={(event) => { event.preventDefault(); act("add", fresh); setFresh(""); }}><TextField label={w("card")} value={fresh} max={24} onChange={setFresh} /><button type="submit" className="chip" disabled={!fresh.trim() || s.items.length >= MOST}>{w("add")}</button></form>
          {on && <div className="lab-row"><TextField label={w("text")} value={on.text} max={24} onChange={(text) => act("text", text)} /><button type="button" className="chip" onClick={() => act("remove")}><PiTrashBold aria-hidden="true" />{w("remove")}</button></div>}
          <div className="lab-row"><button type="button" className="primary-button" disabled={s.items.every((one) => one.x === null)} onClick={() => act("keep")}>{w("keep")}</button></div>
          <p className="tool-hint">{w("keepHint")}</p>
        </div>
      )}>
      <div ref={box}>
      <Canvas width={W} height={height} label={w("diagram")} className="lab-venn" role="group" onPoint={tool.watching ? undefined : onPoint}>
        <defs>{round.map((c, k) => <Fragment key={k}><clipPath id={`${key}in${k}`}><circle cx={c.x} cy={c.y} r={c.r} /></clipPath><mask id={`${key}out${k}`} maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}><rect width={W} height={H} fill="#fff" /><circle cx={c.x} cy={c.y} r={c.r} fill="#000" /></mask></Fragment>)}</defs>
        {round.map((c, k) => <circle key={k} cx={c.x} cy={c.y} r={c.r} fill={TONES[k]} fillOpacity="0.1" />)}
        {op && regions(s.n).filter(op.of).map((region) => <Region key={region} id={key} n={s.n} region={region} />)}
        {round.map((c, k) => <circle key={k} cx={c.x} cy={c.y} r={c.r} fill="none" stroke={TONES[k]} strokeWidth="4" />)}
        {round.map((c, k) => { const [x, y, anchor] = s.n === 2 ? [[c.x - 70, c.x + 70][k], 38, "middle"] : [[14, 30, "start"], [W - 14, 30, "end"], [c.x + 118, 402, "start"]][k]; return <text key={k} x={x} y={y} textAnchor={anchor} fontSize={19 * Math.min(big, 1.35)} style={{ fill: TONES[k] }} className="lab-halo">{letters[k]}{s.names[k] && s.names[k] !== letters[k] ? `: ${s.names[k]}` : ""}</text>; })}
        {height > H && <><line x1="0" x2={W} y1={H} y2={H} stroke="#cbd5e1" strokeWidth="2" strokeDasharray="6 6" />{!waiting.length && <text x={W / 2} y={H + 36} textAnchor="middle" fontSize={15 * big} data-soft="">{w("tray")}</text>}</>}
        {[...waiting, ...s.items.filter((one) => one.x !== null)].map((one) => {
          const p = at(one);
          const wide = chipWidth(one.text);
          const mark = one.x === null ? undefined : s.checked?.[one.id];
          const color = mark === undefined ? "#334155" : mark ? "#047857" : "#b91c1c";
          return (
            <g key={one.id} transform={`translate(${p.x} ${p.y}) scale(${big})`} className="lab-node" role="button" tabIndex={tool.watching ? undefined : 0} aria-pressed={s.on === one.id} aria-label={one.text} onKeyDown={tool.watching ? undefined : press(one)}>
              <path d={`M${-wide / 2 + 9},-16H${wide / 2 - 9}a9,9 0 0 1 9,9V7a9,9 0 0 1 -9,9H${-wide / 2 + 9}a9,9 0 0 1 -9,-9V-7a9,9 0 0 1 9,-9Z`} fill="#fff" stroke={s.on === one.id ? "#0f172a" : color} strokeWidth={s.on === one.id || mark !== undefined ? 3 : 1.5} />
              <text y="5.5" textAnchor="middle" fontSize="16">{one.text}</text>
              {mark !== undefined && <g transform={`translate(${wide / 2 - 11} -27)`}><circle cx="10" cy="10" r="10" fill="#fff" />{mark ? <PiCheckCircleBold size="20" color={color} /> : <PiXCircleBold size="20" color={color} />}</g>}
            </g>
          );
        })}
      </Canvas>
      </div>
      {s.checked && <Result checked={s.checked} locale={tool.locale} good={w("good")} more={w("more")} />}
      {(s.lists || op) && <dl className="lab-sets">{s.lists && round.map((_, k) => line(letters[k], inSet((m) => m & (1 << k))))}{op && line(op.sign, inSet(op.of))}</dl>}
      {!tool.watching && <div className="lab-row"><Controls tool={tool} only={["check", "solve", "play"]} /><Choice label={w("n")} value={s.n} options={[{ id: 2, label: "2" }, { id: 3, label: "3" }]} onChange={(n) => act("n", n)} /><Pick tool={tool} id="op" /><Toggle label={w("lists")} value={s.lists} onChange={(v) => act("lists", v)} /></div>}
      {!tool.watching && waiting.length > 0 && <p className="tool-hint">{w(s.items.some((one) => one.home !== null) ? "tray" : "noAnswer")}</p>}
    </Stage>
  );
}
