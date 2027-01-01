/* eslint-disable react-refresh/only-export-components */
import "./visual.css";
import { useEffect, useRef, useState } from "react";
import { PiArrowsInBold, PiArrowsOutBold, PiLinkBold, PiMagicWandBold, PiPlusBold, PiTrashBold, PiTreeStructureBold } from "react-icons/pi";
import { AskButton, Controls, Stage, TextField } from "../kit/ui";
import useTool from "../kit/useTool";
import { arrangeTree, checkGraph, kidsOf, MOST, newNode, reduceGraph } from "./visual/graph";
import GraphBoard from "./visual/GraphBoard";
import { COLORS, Pick, Swatches } from "./visual/parts";

const words = {
  way: ["Dizilim", "Layout"], both: ["İki Yana", "Both Sides"], right: ["Sağa Doğru", "To The Right"], down: ["Aşağı Doğru", "Downwards"],
  example: ["Hazır Harita", "Ready Map"], choose: ["Seçin", "Choose"], living: ["Canlılar", "Living Things"], water: ["Su Döngüsü (Kavram Haritası)", "Water Cycle (Concept Map)"], story: ["Hikâye Haritası", "Story Map"],
  child: ["Dal Ekle", "Add Branch"], sibling: ["Yanına Ekle", "Add Beside"], root: ["Ayrı Kavram", "Separate Concept"], join: ["Bağla", "Connect"], joining: ["Bağlanacak kutuya dokunun.", "Tap the box to connect to."], drop: ["Sil", "Delete"],
  shut: ["Dalı Kapat / Aç", "Close / Open Branch"], shutAll: ["Dalları Kapat", "Close Branches"], openAll: ["Hepsini Aç", "Open All"], tidy: ["Otomatik Düzenle", "Arrange"], clear: ["Yeni Harita", "New Map"], clearAsk: ["Harita boşaltılsın mı?", "Empty the map?"],
  text: ["Yazı", "Text"], label: ["Dalın Üzerindeki Yazı", "Words On The Branch"], linkText: ["Bağlantı Yazısı", "Words On The Link"], unnamed: ["Yazın…", "Write…"], map: ["Zihin haritası", "Mind map"], middle: ["Ana Fikir", "Main Idea"],
  hint: ["Kutuya dokunup yazısını değiştirin, sürükleyerek taşıyın. Klavyede: + dal ekler, Enter yazar, oklar taşır, Delete siler.", "Tap a box to change its words, drag to move it. On a keyboard: + adds a branch, Enter writes, arrows move, Delete removes."],
};
// [words, [further branches], words on the branch]
const maps = {
  living: {
    tr: ["Canlılar", [["Hayvanlar", [["Omurgalılar"], ["Omurgasızlar"]]], ["Bitkiler", [["Çiçekli Bitkiler"], ["Çiçeksiz Bitkiler"]]], ["Mantarlar", [["Şapkalı Mantarlar"], ["Küf Mantarları"], ["Maya Mantarları"]]], ["Mikroskobik Canlılar", [["Bakteriler"], ["Amip"], ["Öglena"]]]]],
    en: ["Living Things", [["Animals", [["Vertebrates"], ["Invertebrates"]]], ["Plants", [["Flowering Plants"], ["Non-Flowering Plants"]]], ["Fungi", [["Mushrooms"], ["Moulds"], ["Yeasts"]]], ["Microscopic Life", [["Bacteria"], ["Amoeba"], ["Euglena"]]]]],
  },
  water: {
    tr: ["Yeryüzündeki Su", [["Su Buharı", [["Bulutlar", [["Yağmur", [], "sıcaksa"], ["Kar", [], "soğuksa"]], "yoğuşarak"]], "buharlaşarak"], ["Yeraltı Suyu", [], "süzülerek"]]],
    en: ["Water On Earth", [["Water Vapour", [["Clouds", [["Rain", [], "if warm"], ["Snow", [], "if cold"]], "condenses into"]], "evaporates into"], ["Groundwater", [], "seeps into"]]],
    links: [["3", "0", "akarak", "flows back"]], way: "right",
  },
  story: {
    tr: ["Hikâyenin Adı", [["Kişiler", [["Ana Karakter"], ["Yardımcı Karakterler"]]], ["Yer"], ["Zaman"], ["Olaylar", [["Başlangıç"], ["Sorun"], ["Çözüm"]]], ["Ana Fikir"]]],
    en: ["Title Of The Story", [["Characters", [["Main Character"], ["Other Characters"]]], ["Place"], ["Time"], ["Events", [["Beginning"], ["Problem"], ["Solution"]]], ["Main Idea"]]],
  },
};
function load(id, lang) {
  const nodes = [];
  const grow = ([text, kids = [], label = ""], up, c) => {
    const one = newNode({ id: `n${nodes.length}`, text, up, label, c });
    nodes.push(one);
    kids.forEach((kid, n) => grow(kid, one.id, up ? c : COLORS[[2, 1, 4, 3, 5, 6][n % 6]]));
  };
  const turkish = lang === "tr";
  grow(maps[id][turkish ? "tr" : "en"], null, COLORS[0]);
  const way = maps[id].way ?? "both";
  return { title: "", way, auto: true, on: null, nodes: arrangeTree(nodes, way), links: (maps[id].links ?? []).map(([a, b, tr, en], n) => ({ id: `l${n}`, a: `n${a}`, b: `n${b}`, text: turkish ? tr : en })) };
}
const tidy = (s) => ({ ...s, nodes: arrangeTree(s.nodes, s.way) });

export const def = {
  id: "mindmap",
  words,
  initial: (lang) => load("living", lang),
  quiet: ["on"],
  check: (s) => (["both", "right", "down"].includes(s.way) && typeof s.auto === "boolean" && checkGraph(s) ? s : null),
  reduce(s, action, value) {
    if (action === "way") return tidy({ ...s, way: value });
    if (action === "load") return maps[value?.id] ? load(value.id, value.lang) : s;
    if (action === "tidy") return tidy({ ...s, auto: true });
    if (action === "clear") { const one = newNode(); return { ...s, title: "", nodes: [one], links: [], on: one.id, auto: true }; }
    return reduceGraph(s, action, action === "child" || action === "sibling" ? { colors: [2, 1, 4, 3, 5, 6].map((n) => COLORS[n]) } : value, tidy) ?? s;
  },
  controls: (s, w) => {
    const on = s.nodes.find((one) => one.id === s.on);
    const branches = s.nodes.filter((one) => kidsOf(s.nodes, one.id).length);
    return [
      { id: "child", type: "button", label: w("child"), icon: PiPlusBold, main: true, disabled: !s.nodes.length || s.nodes.length >= MOST },
      { id: "sibling", type: "button", label: w("sibling"), icon: PiTreeStructureBold, disabled: !on?.up || s.nodes.length >= MOST },
      { id: "shut", type: "button", label: w("shut"), disabled: !on || !branches.includes(on) },
      { id: "shutAll", type: "button", label: w("shutAll"), icon: PiArrowsInBold, disabled: !branches.length || branches.every((one) => one.shut) },
      { id: "openAll", type: "button", label: w("openAll"), icon: PiArrowsOutBold, disabled: !branches.some((one) => one.shut) },
      { id: "tidy", type: "button", label: w("tidy"), icon: PiMagicWandBold },
      { id: "way", type: "choice", label: w("way"), value: s.way, options: ["both", "right", "down"].map((id) => ({ id, label: w(id) })) },
    ];
  },
};

export default function Mindmap() {
  const tool = useTool(def);
  const { state: s, act, w, lang } = tool;
  const [from, setFrom] = useState(null);
  const field = useRef(null);
  const write = () => setTimeout(() => { const input = field.current?.querySelector("input"); input?.focus({ preventScroll: true }); input?.select(); }, 30);
  const on = s.nodes.find((one) => one.id === s.on);
  const link = s.links.find((one) => one.id === s.on);
  const count = useRef(s.nodes.length);
  useEffect(() => {
    // A new box waits for its words.
    if (s.nodes.length === count.current + 1 && on && !on.text && !tool.watching) write();
    count.current = s.nodes.length;
  }, [s.nodes.length, on, tool.watching]);
  useEffect(() => { if (from && !s.nodes.some((one) => one.id === from)) setFrom(null); }, [from, s.nodes]);
  return (
    <Stage tool={tool} title={s.nodes[0]?.text} controls={["child", "sibling", "shut", "shutAll", "openAll", "tidy", "way"]}
      extra={<>
        <Pick tool={{ act: (_, id) => act("load", { id, lang }), controls: [{ id: "example", label: w("example"), value: "none", options: [{ id: "none", label: w("choose") }, ...Object.keys(maps).map((id) => ({ id, label: w(id) }))] }] }} id="example" />
        <AskButton label={w("clear")} ask={w("clearAsk")} onYes={() => act("clear")} />
      </>}>
      <GraphBoard tool={tool} way={s.way} from={from} label={w("map")} unnamed={w("unnamed")} closed={w("shut")} onWrite={write} onAdd={() => act("child")} onJoin={(id) => { act("link", { a: from, b: id }); setFrom(null); }} />
      {!tool.watching && (
        <>
          {from && <p className="lab-verdict" role="status">{w("joining")}</p>}
          <div className="lab-row">
            <Controls tool={tool} only={["child", "sibling"]} />
            <button type="button" className="chip" aria-pressed={from !== null} disabled={!on && !from} onClick={() => setFrom(from ? null : on.id)}><PiLinkBold aria-hidden="true" />{w("join")}</button>
            <button type="button" className="chip" onClick={() => act("add")}>{w("root")}</button>
            <button type="button" className="chip" disabled={!s.on} onClick={() => act("drop")}><PiTrashBold aria-hidden="true" />{w("drop")}</button>
          </div>
          {(on || link) && (
            <div className="lab-form lab-editor" ref={field}>
              <TextField label={w(link ? "linkText" : "text")} value={(on ?? link).text} max={link ? 40 : 120} onChange={(text) => act("text", text)} onKeyDown={(event) => { if (event.key === "Enter" && on) { event.preventDefault(); act(on.up ? "sibling" : "child"); } }} />
              {on?.up && <TextField label={w("label")} value={on.label} max={40} onChange={(text) => act("label", text)} />}
              {on && <Swatches value={on.c} onChange={(c) => act("color", c)} />}
            </div>
          )}
          <div className="lab-row"><Controls tool={tool} only={["tidy", "shut", "shutAll", "openAll", "way"]} /></div>
          <p className="tool-hint">{w("hint")}</p>
        </>
      )}
    </Stage>
  );
}
