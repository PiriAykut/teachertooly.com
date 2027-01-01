/* eslint-disable react-refresh/only-export-components */
import "./visual.css";
import { useEffect, useRef, useState } from "react";
import { PiArrowsLeftRightBold, PiCircleBold, PiDiamondBold, PiLinkBold, PiMagicWandBold, PiParallelogramBold, PiPlayBold, PiRectangleBold, PiStopBold, PiTrashBold } from "react-icons/pi";
import { AskButton, Controls, Stage, TextField } from "../kit/ui";
import useTool from "../kit/useTool";
import { arrangeFlow, checkGraph, MOST, newNode, reduceGraph } from "./visual/graph";
import GraphBoard from "./visual/GraphBoard";
import { COLORS, Pick, Swatches } from "./visual/parts";
import { pick } from "../../words";

const words = {
  example: ["Hazır Algoritma", "Ready Algorithm"], choose: ["Seçin", "Choose"], rain: ["Şemsiye Kararı", "Umbrella Decision"], even: ["Tek Mi Çift Mi", "Odd Or Even"], gcd: ["EBOB (Döngü)", "Greatest Common Divisor (Loop)"],
  add: ["Kutu Ekle", "Add A Box"], end: ["Başla / Bitir", "Start / End"], box: ["İşlem", "Process"], ask: ["Karar", "Decision"], data: ["Giriş / Çıkış", "Input / Output"],
  join: ["Okla Bağla", "Connect"], joining: ["Okun gideceği kutuya dokunun.", "Tap the box the arrow goes to."], turn: ["Oku Ters Çevir", "Turn The Arrow"], drop: ["Sil", "Delete"], tidy: ["Otomatik Düzenle", "Arrange"], clear: ["Yeni Şema", "New Chart"], clearAsk: ["Şema boşaltılsın mı?", "Empty the chart?"],
  text: ["Yazı", "Text"], linkText: ["Okun Üzerindeki Yazı", "Words On The Arrow"], shape: ["Şekil", "Shape"], unnamed: ["Yazın…", "Write…"], chart: ["Akış şeması", "Flowchart"], yes: ["Evet", "Yes"], no: ["Hayır", "No"], start: ["Başla", "Start"],
  run: ["Adım Adım Çalıştır", "Run Step By Step"], next: ["İlerle", "Next"], go: ["Yol {n}", "Way {n}"], stop: ["Durdur", "Stop"], steps: ["Adım", "Step"], over: ["Akış bitti.", "The flow has ended."], deadEnd: ["Bu kutudan çıkan ok yok. Bir ok ekleyin.", "No arrow leaves this box. Add one."],
  hint: ["Bir kutu seçip yenisini ekleyin: ok kendiliğinden çizilir. Klavyede: oklar taşır, Enter yazar, Delete siler.", "Choose a box and add another: the arrow draws itself. On a keyboard: arrows move, Enter writes, Delete removes."],
};
const KINDS = ["end", "box", "ask", "data"];
const ICONS = { end: PiCircleBold, box: PiRectangleBold, ask: PiDiamondBold, data: PiParallelogramBold };
const TONE = { end: COLORS[2], box: COLORS[0], ask: COLORS[3], data: COLORS[4] };
const [Y, N] = [["Evet", "Yes"], ["Hayır", "No"]];
// Boxes [kind, Turkish, English]; arrows [from, to, words].
const charts = {
  rain: { nodes: [["end", "Başla", "Start"], ["box", "Pencereden dışarı bak", "Look out of the window"], ["ask", "Yağmur yağıyor mu?", "Is it raining?"], ["box", "Şemsiyeni al", "Take your umbrella"], ["box", "Şemsiyeyi evde bırak", "Leave it at home"], ["box", "Okula git", "Go to school"], ["end", "Bitir", "End"]], links: [[0, 1], [1, 2], [2, 3, Y], [2, 4, N], [3, 5], [4, 5], [5, 6]] },
  even: { nodes: [["end", "Başla", "Start"], ["data", "Sayıyı oku: n", "Read the number: n"], ["ask", "n ÷ 2 kalansız mı?", "Does 2 divide n?"], ["data", "“Çift” yaz", "Write “even”"], ["data", "“Tek” yaz", "Write “odd”"], ["end", "Bitir", "End"]], links: [[0, 1], [1, 2], [2, 3, Y], [2, 4, N], [3, 5], [4, 5]] },
  gcd: { nodes: [["end", "Başla", "Start"], ["data", "a ve b sayılarını oku", "Read a and b"], ["ask", "a = b mi?", "a = b?"], ["data", "a sayısını yaz", "Write a"], ["ask", "a > b mi?", "a > b?"], ["box", "a = a − b", "a = a − b"], ["box", "b = b − a", "b = b − a"], ["end", "Bitir", "End"]], links: [[0, 1], [1, 2], [2, 3, Y], [2, 4, N], [4, 5, Y], [4, 6, N], [5, 2], [6, 2], [3, 7]] },
};
function load(id, lang) {
  const nodes = charts[id].nodes.map(([shape, ...text], n) => newNode({ id: `n${n}`, shape, text: pick(text, lang), c: TONE[shape] }));
  const links = charts[id].links.map(([a, b, text], n) => ({ id: `l${n}`, a: `n${a}`, b: `n${b}`, text: pick(text, lang) ?? "" }));
  return { title: "", auto: true, on: null, now: null, step: 0, nodes: arrangeFlow(nodes, links), links };
}
const tidy = (s) => ({ ...s, nodes: arrangeFlow(s.nodes, s.links) });
const startOf = (s) => s.nodes.find((one) => one.shape === "end" && !s.links.some((link) => link.b === one.id)) ?? s.nodes.find((one) => !s.links.some((link) => link.b === one.id)) ?? s.nodes[0];

export const def = {
  id: "flowchart",
  words,
  initial: (lang) => load("rain", lang),
  quiet: ["on", "run", "go", "stop"],
  check: (s) => (typeof s.auto === "boolean" && Number.isInteger(s.step) && s.step >= 0 && checkGraph(s) && (s.now === null || s.nodes.some((one) => one.id === s.now)) ? s : null),
  reduce(s, action, value) {
    switch (action) {
      case "load": return charts[value?.id] ? load(value.id, value.lang) : s;
      case "tidy": return tidy({ ...s, auto: true });
      case "run": return s.nodes.length ? { ...s, now: startOf(s).id, step: 1, on: null } : s;
      case "stop": return s.now ? { ...s, now: null, step: 0 } : s;
      case "go": {
        const outs = s.links.filter((one) => one.a === s.now);
        const link = outs.find((one) => one.id === value) ?? (outs.length === 1 ? outs[0] : null);
        return link ? { ...s, now: link.b, step: s.step + 1 } : s;
      }
      case "add": {
        if (!KINDS.includes(value?.shape)) return s;
        const next = reduceGraph(s, "add", { shape: value.shape, c: TONE[value.shape], follow: true }, (one) => one);
        if (next === s) return s;
        // The ways out of a decision are named as they come.
        const from = s.nodes.find((one) => one.id === s.on);
        const outs = s.links.filter((one) => one.a === s.on).length;
        if (from?.shape === "ask" && next.links.length > s.links.length) next.links = next.links.map((one, n) => (n === next.links.length - 1 ? { ...one, text: value.names?.[outs]?.slice(0, 40) ?? "" } : one));
        return next.auto ? tidy(next) : next;
      }
      case "shape": {
        const next = reduceGraph(s, "shape", value, (one) => one);
        return next === s ? s : tidy({ ...next, nodes: next.nodes.map((one) => (one.id === s.on ? { ...one, c: TONE[value] ?? one.c } : one)) });
      }
      default: {
        const next = reduceGraph(s, action, value, tidy);
        return !next ? s : next.now && !next.nodes.some((one) => one.id === next.now) ? { ...next, now: null, step: 0 } : next;
      }
    }
  },
  controls: (s, w) => {
    const outs = s.links.filter((one) => one.a === s.now);
    return [
      !s.now && { id: "run", type: "button", label: w("run"), icon: PiPlayBold, main: true, disabled: !s.nodes.length },
      ...(s.now ? outs.slice(0, 6).map((one, n) => ({ id: `go:${one.id}`, type: "button", label: outs.length === 1 ? w("next") : one.text || w("go", { n: n + 1 }), main: true })) : []),
      s.now && { id: "stop", type: "button", label: w("stop"), icon: PiStopBold },
      { id: "tidy", type: "button", label: w("tidy"), icon: PiMagicWandBold },
    ];
  },
};
// The phone presses "go:<arrow>" as the buttons here do.
const plain = def.reduce;
def.reduce = (s, action, value) => (String(action).startsWith("go:") ? plain(s, "go", action.slice(3)) : plain(s, action, value));

export default function Flowchart() {
  const tool = useTool(def);
  const { state: s, act, w, lang } = tool;
  const [from, setFrom] = useState(null);
  const field = useRef(null);
  const write = () => setTimeout(() => { const input = field.current?.querySelector("input"); input?.focus({ preventScroll: true }); input?.select(); }, 30);
  const on = s.nodes.find((one) => one.id === s.on);
  const link = s.links.find((one) => one.id === s.on);
  const now = s.nodes.find((one) => one.id === s.now);
  const ended = now && !s.links.some((one) => one.a === now.id);
  const count = useRef(s.nodes.length);
  useEffect(() => {
    if (s.nodes.length === count.current + 1 && on && !on.text && !tool.watching) write();
    count.current = s.nodes.length;
  }, [s.nodes.length, on, tool.watching]);
  useEffect(() => { if (from && !s.nodes.some((one) => one.id === from)) setFrom(null); }, [from, s.nodes]);
  return (
    <Stage tool={tool} controls={tool.controls.map((one) => one.id)}
      extra={<>
        <Pick tool={{ act: (_, id) => act("load", { id, lang }), controls: [{ id: "example", label: w("example"), value: "none", options: [{ id: "none", label: w("choose") }, ...Object.keys(charts).map((id) => ({ id, label: w(id) }))] }] }} id="example" />
        <AskButton label={w("clear")} ask={w("clearAsk")} disabled={!s.nodes.length} onYes={() => act("clear")} />
      </>}>
      <GraphBoard tool={tool} flow from={from} now={s.now} label={w("chart")} unnamed={w("unnamed")} onWrite={write} onAdd={() => act("add", { shape: "box", names: [w("yes"), w("no")] })} onJoin={(id) => { act("link", { a: from, b: id }); setFrom(null); }} />
      {now && <p className="lab-verdict" role="status"><span className="lab-soft">{w("steps")} {s.step}</span> {now.text}{ended && <> · {w(now.shape === "end" ? "over" : "deadEnd")}</>}</p>}
      {!tool.watching && (
        <>
          {from && <p className="lab-verdict" role="status">{w("joining")}</p>}
          <div className="lab-row"><Controls tool={tool} /></div>
          {!now && (
            <>
              <div className="lab-row" role="group" aria-label={w("add")}>
                <span className="kit-label">{w("add")}</span>
                {KINDS.map((id) => { const Icon = ICONS[id]; return <button key={id} type="button" className="chip" disabled={s.nodes.length >= MOST} onClick={() => act("add", { shape: id, names: [w("yes"), w("no")] })}><Icon aria-hidden="true" />{w(id)}</button>; })}
                <button type="button" className="chip" aria-pressed={from !== null} disabled={!on && !from} onClick={() => setFrom(from ? null : on.id)}><PiLinkBold aria-hidden="true" />{w("join")}</button>
                <button type="button" className="chip" disabled={!s.on} onClick={() => act("drop")}><PiTrashBold aria-hidden="true" />{w("drop")}</button>
              </div>
              {(on || link) && (
                <div className="lab-form lab-editor" ref={field}>
                  <TextField label={w(link ? "linkText" : "text")} value={(on ?? link).text} max={link ? 40 : 120} onChange={(text) => act("text", text)} />
                  {link && <div><button type="button" className="chip" onClick={() => act("turn")}><PiArrowsLeftRightBold aria-hidden="true" />{w("turn")}</button></div>}
                  {on && <Pick tool={{ act, controls: [{ id: "shape", label: w("shape"), value: on.shape, options: KINDS.map((id) => ({ id, label: w(id) })) }] }} id="shape" />}
                  {on && <Swatches value={on.c} onChange={(c) => act("color", c)} />}
                </div>
              )}
              <p className="tool-hint">{w("hint")}</p>
            </>
          )}
        </>
      )}
    </Stage>
  );
}
