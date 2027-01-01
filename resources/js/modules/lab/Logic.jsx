/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useState } from "react";
import { PiBackspaceBold, PiCheckBold, PiKeyboardBold, PiPencilSimpleLineBold, PiXBold } from "react-icons/pi";
import useTool from "../kit/useTool";
import { column, deep, LETTERS, lettersOf, MOST, parse, partsOf, rowsOf, same, say, SIGNS, treeOf, valueOf, verdict, write } from "./logic.logic";
import { useBox } from "./mathParts";
import { Fit } from "./newmathParts";
import { flag, oneOf, settings } from "./science.logic";
import { Lab, Spot, T } from "./scienceParts";

const words = {
  example: ["Örnek", "Example"], and: ["p ∧ q (Ve)", "p ∧ q (And)"], or: ["p ∨ q (Veya)", "p ∨ q (Or)"], xor: ["p ⊻ q (Ya Da)", "p ⊻ q (Exclusive Or)"], if: ["p ⇒ q (İse)", "p ⇒ q (If Then)"], iff: ["p ⇔ q (Ancak Ve Ancak)", "p ⇔ q (If And Only If)"],
  morgan: ["De Morgan", "De Morgan"], contra: ["Karşıt Ters", "Contrapositive"], arrow: ["İse'yi Açma", "Rewriting If"], converse: ["Karşıtı Mı?", "Its Converse?"], spread: ["Dağılma", "Distribution"], taut: ["Totoloji", "Tautology"], contr: ["Çelişki", "Contradiction"], own: ["Kendi Önermem", "My Own"],
  f: ["1. Önerme", "Statement 1"], g: ["2. Önerme", "Statement 2"], compare: ["İki Önermeyi Karşılaştır", "Compare Two Statements"],
  p: ["p Doğru", "p Is True"], q: ["q Doğru", "q Is True"], r: ["r Doğru", "r Is True"], story: ["Cümleler", "Sentences"], rain: ["Yağmur", "Rain"], exam: ["Sınav", "Exam"], parts: ["Ara Sütunlar", "Columns Between"],
  fill: ["Tabloyu Doldur", "Fill In The Table"], check: ["Kontrol Et", "Check"], leave: ["Cevapları Göster", "Show The Answers"],
  tautology: ["Totoloji", "Tautology"], tautologyText: ["Her durumda doğrudur.", "It is true in every case."], contradiction: ["Çelişki", "Contradiction"], contradictionText: ["Her durumda yanlıştır.", "It is false in every case."], neither: ["Ne Totoloji Ne Çelişki", "Neither"], neitherText: ["Kimi durumda doğru, kimi durumda yanlıştır.", "It is true in some cases and false in others."],
  equal: ["Eşdeğer", "Equivalent"], equalText: ["İki önermenin doğruluk değerleri her satırda aynı.", "The two have the same truth value in every row."], unequal: ["Eşdeğer Değil", "Not Equivalent"], unequalText: ["İşaretli satırlarda değerler farklı.", "They differ in the marked rows."],
  bad: ["Önerme tamamlanmadı ya da anlaşılamadı. Örnek: (p ∧ q)′ ∨ r", "The statement is unfinished or cannot be read. Example: (p ∧ q)′ ∨ r"], erase: ["Sil", "Delete"], clear: ["Temizle", "Clear"], key: ["{s} yaz", "Write {s}"],
  true: ["doğru", "true"], false: ["yanlış", "false"], tree: ["{f} önermesinin ağacı: {v}", "Tree of {f}: {v}"], flip: ["{p} şimdi {v}; değiştir", "{p} is {v} now; change it"], row: ["{n}. satır", "Row {n}"], differ: ["farklı", "different"],
  good: ["Tablo doğru!", "The table is right!"], wrong: ["Kırmızı satırlara bir daha bakın.", "Look at the red rows again."], filling: ["Son sütundaki kutulara dokunun: önce 1, sonra 0.", "Tap the boxes in the last column: first 1, then 0."],
  hint: ["Alttaki harflere dokunup doğru (1) ya da yanlış (0) yapın; değerin yukarı nasıl çıktığını izleyin. Tablodaki satıra da dokunabilirsiniz.", "Tap the letters at the bottom to make them true (1) or false (0) and watch the value climb. You can tap a row of the table too."],
  note: ["1 doğru, 0 yanlış demektir; p′ “p değil” demektir (∼p ya da ¬p de yazılır). Parantez yoksa sıra şöyledir: değil, ve, veya / ya da, ise, ancak ve ancak. Klavyede: & ve, | veya, => ise, <=> ancak ve ancak, ' değil. “p ⇒ q” yalnız p doğru, q yanlışken yanlıştır.", "1 means true and 0 false; p′ means “not p” (also written ∼p or ¬p). Without brackets the order is: not, and, or / exclusive or, if, if and only if. On a keyboard: & and, | or, => if, <=> if and only if, ' not. “p ⇒ q” is false only when p is true and q is false."],
};
const EXAMPLES = {
  and: ["p ∧ q"], or: ["p ∨ q"], xor: ["p ⊻ q"], if: ["p ⇒ q"], iff: ["p ⇔ q"], morgan: ["(p ∧ q)′", "p′ ∨ q′"], contra: ["p ⇒ q", "q′ ⇒ p′"], arrow: ["p ⇒ q", "p′ ∨ q"], converse: ["p ⇒ q", "q ⇒ p"],
  spread: ["p ∧ (q ∨ r)", "(p ∧ q) ∨ (p ∧ r)"], taut: ["(p ∧ q) ⇒ p"], contr: ["p ∧ p′"],
};
const STORIES = {
  rain: { tr: { p: ["hava yağmurlu", "hava yağmurlu değil", "hava yağmurludur", "hava yağmurlu değildir"], q: ["yerler ıslak", "yerler ıslak değil", "yerler ıslaktır", "yerler ıslak değildir"], r: ["şemsiye açık", "şemsiye açık değil", "şemsiye açıktır", "şemsiye açık değildir"] }, en: { p: ["it is raining", "it is not raining"], q: ["the ground is wet", "the ground is not wet"], r: ["the umbrella is open", "the umbrella is not open"] } },
  exam: { tr: { p: ["Ece çalışkan", "Ece çalışkan değil", "Ece çalışkandır", "Ece çalışkan değildir"], q: ["Ece başarılı", "Ece başarılı değil", "Ece başarılıdır", "Ece başarılı değildir"], r: ["Ece mutlu", "Ece mutlu değil", "Ece mutludur", "Ece mutlu değildir"] }, en: { p: ["Ece works hard", "Ece does not work hard"], q: ["Ece passes", "Ece does not pass"], r: ["Ece is happy", "Ece is not happy"] } },
};
for (const story of Object.values(STORIES)) for (const id of LETTERS) story.en[id].push(...story.en[id]);
const fields = settings({ compare: flag, p: flag, q: flag, r: flag, parts: flag, story: oneOf("rain", "exam") });
const from = (id) => ({ f: EXAMPLES[id][0], g: EXAMPLES[id][1] ?? "p′ ∨ q", compare: EXAMPLES[id].length > 1, fill: null, checked: false, example: id });
const letters = (s) => lettersOf(parse(s.f), s.compare ? parse(s.g) : null);
export const def = {
  id: "logic",
  words,
  quiet: ["row"],
  initial: () => ({ ...from("arrow"), p: true, q: false, r: true, story: "rain", parts: true }),
  check: (s) => (fields.check(s) && [s.f, s.g].every((text) => typeof text === "string" && text.length <= MOST) && (s.example === "own" || Object.hasOwn(EXAMPLES, s.example)) && typeof s.checked === "boolean"
    && (s.fill === null || (!s.compare && Array.isArray(s.fill) && parse(s.f) && s.fill.length === 2 ** letters(s).length && s.fill.every((v) => v === null || v === 0 || v === 1))) ? s : null),
  reduce(s, action, value) {
    switch (action) {
      case "example": return Object.hasOwn(EXAMPLES, value) ? { ...s, ...from(value) } : s;
      case "write": return s.example === "own" ? s : { ...s, example: "own" };
      case "f": case "g": return typeof value === "string" && value.slice(0, MOST) !== s[action] ? { ...s, [action]: value.slice(0, MOST), example: "own", fill: null, checked: false } : s;
      case "compare": { const next = fields.put(s, action, value); return next === s ? s : { ...next, fill: null, checked: false }; }
      case "p": case "q": case "r": case "parts": case "story": return fields.put(s, action, value);
      case "row": { const row = Array.isArray(value) && value.length === 3 && value.every((v) => typeof v === "boolean") ? value : [s.p, s.q, s.r]; return row[0] === s.p && row[1] === s.q && row[2] === s.r ? s : { ...s, p: row[0], q: row[1], r: row[2] }; }
      case "fill": return !parse(s.f) ? s : { ...s, compare: false, checked: false, fill: Array(2 ** letters({ ...s, compare: false }).length).fill(null) };
      case "cell": return s.fill && Number.isInteger(value) && value >= 0 && value < s.fill.length ? { ...s, checked: false, fill: s.fill.map((v, n) => (n === value ? (v === 1 ? 0 : 1) : v)) } : s;
      case "check": return s.fill && !s.checked ? { ...s, checked: true } : s;
      case "leave": return s.fill ? { ...s, fill: null, checked: false } : s;
      default: return s;
    }
  },
  controls: (s, w) => [
    { id: "example", type: "choice", label: w("example"), value: s.example, options: ["if", "and", "or", "xor", "iff", "morgan", "arrow", "contra", "converse", "spread", "taut", "contr"].map((id) => ({ id, label: w(id) })) },
    s.example !== "own" && { id: "write", type: "button", label: w("own"), icon: PiKeyboardBold },
    ...letters(s).map((id) => ({ id, type: "toggle", label: w(id), value: s[id] })),
    s.fill ? { id: "check", type: "button", label: w("check"), icon: PiCheckBold, main: true, disabled: s.checked || s.fill.includes(null) } : { id: "fill", type: "button", label: w("fill"), icon: PiPencilSimpleLineBold, disabled: !parse(s.f) },
    s.fill && { id: "leave", type: "button", label: w("leave") },
    { id: "compare", type: "toggle", label: w("compare"), value: s.compare },
    { id: "parts", type: "toggle", label: w("parts"), value: s.parts },
    { id: "story", type: "choice", label: w("story"), value: s.story, options: ["rain", "exam"].map((id) => ({ id, label: w(id) })) },
    { id: "f", type: "text", label: w("f"), value: s.f, max: MOST }, s.compare && { id: "g", type: "text", label: w("g"), value: s.g, max: MOST },
  ].filter(Boolean),
};

const ON = "#16a34a", OFF = "#94a3b8";
// The statement as a tree: values climb from the letters to the lamp on top.
function Tree({ node, tool, most, hide, tall = 0 }) {
  const { state: s, act, w } = tool;
  const [box, W] = useBox(most, 130);
  const { list, wide, levels } = treeOf(node);
  const gap = Math.min(96, (W - 20) / wide);
  const r = Math.min(23, gap * 0.4);
  const line = levels > 4 ? 52 : levels > 3 ? 58 : 68;
  const H = (Math.max(levels, tall) - 1) * line + 2 * r + 30;
  const X = (x) => W / 2 + (x - (wide - 1) / 2) * gap, Y = (level) => r + 14 + level * line;
  const row = { p: Number(s.p), q: Number(s.q), r: Number(s.r) };
  const all = list.map((one) => ({ ...one, v: valueOf(one.node, row) }));
  const final = all.at(-1).v;
  return (
    <div ref={box}>
      <Fit width={W} height={H} label={w("tree", { f: write(node), v: hide ? "?" : w(final ? "true" : "false") })}>
        <defs><radialGradient id="lg-on" cx=".35" cy=".3" r=".9"><stop offset="0" stopColor="#bbf7d0" /><stop offset=".55" stopColor="#4ade80" /><stop offset="1" stopColor="#16a34a" /></radialGradient><radialGradient id="lg-off" cx=".35" cy=".3" r=".9"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#cbd5e1" /></radialGradient></defs>
        {all.flatMap((one) => one.kids.map((kid, n) => {
          const lit = valueOf(kid.node, row) === 1;
          const [x1, y1, x2, y2] = [X(kid.x), Y(kid.level) - r, X(one.x), Y(one.level) + r];
          const d = `M${x1} ${y1}C${x1} ${(y1 + y2) / 2} ${x2} ${(y1 + y2) / 2} ${x2} ${y2}`;
          return <g key={`${one.x}${one.level}${n}`}><path d={d} fill="none" stroke={lit ? ON : "#cbd5e1"} strokeWidth={lit ? 5 : 3.5} strokeLinecap="round" />{lit && <path className="lab-sc-charge" d={d} fill="none" stroke="#dcfce7" strokeWidth="2.6" strokeDasharray="4 21" strokeLinecap="round" />}</g>;
        }))}
        {all.map(({ node: one, x, level, v }) => {
          const top = level === 0;
          const unknown = top && hide;
          const fill = unknown ? "#fff" : v ? "url(#lg-on)" : "url(#lg-off)";
          const mark = <>
            {top && v === 1 && !unknown && <circle r={r + 9} fill="#4ade80" opacity=".25" />}
            <circle r={r} fill={fill} stroke={unknown ? "#f59e0b" : v ? "#15803d" : OFF} strokeWidth={top ? 4 : 2.5} strokeDasharray={unknown ? "6 5" : undefined} />
            <T y={one.op ? r * 0.36 : r * 0.34} style={{ fontSize: r * (one.op === "not" ? 0.82 : 1.08), fontWeight: 800, fontStyle: one.v ? "italic" : "normal" }} color={v && !unknown ? "#052e16" : "#475569"}>{one.v ?? (one.op === "not" ? "( )′" : SIGNS[one.op] ?? one.c)}</T>
            <g transform={`translate(${r * 0.86} ${-r * 0.8})`}><circle r="10" fill={unknown ? "#f59e0b" : v ? "#15803d" : "#64748b"} stroke="#fff" strokeWidth="2" /><text y="4.6" textAnchor="middle" style={{ fontSize: 13, fontWeight: 800, fill: "#fff" }}>{unknown ? "?" : v}</text></g>
          </>;
          return <g key={`${x}-${level}`} transform={`translate(${X(x)} ${Y(level)})`}>{one.v ? <Spot label={w("flip", { p: one.v, v: w(v ? "true" : "false") })} pressed={Boolean(v)} onPress={tool.watching ? null : () => act(one.v, !v)}>{mark}</Spot> : mark}</g>;
        })}
      </Fit>
    </div>
  );
}

const KEYS = ["p", "q", "r", "∧", "∨", "⊻", "⇒", "⇔", "′", "(", ")"];
function Writer({ tool }) {
  const { state: s, act, w } = tool;
  const [at, setAt] = useState("f");
  const which = s.compare ? at : "f";
  const put = (key) => act(which, `${s[which].trimEnd()}${/[∧∨⊻⇒⇔]/.test(key) ? ` ${key} ` : key}`.replace(/^ /, ""));
  return (
    <>
      {["f", s.compare && "g"].filter(Boolean).map((id) => (
        <label key={id} className="kit-field tool-control"><span className="kit-label">{w(id)}</span><input className="tool-input" dir="ltr" value={s[id]} maxLength={MOST} aria-invalid={!parse(s[id])} spellCheck={false} onFocus={() => setAt(id)} onChange={(event) => act(id, event.target.value)} /></label>
      ))}
      <div className="lab-nm-keys" role="group" aria-label={w(which)}>
        {KEYS.map((key) => <button key={key} type="button" data-var={LETTERS.includes(key) || undefined} aria-label={w("key", { s: key })} onClick={() => put(key)}>{key}</button>)}
        <button type="button" aria-label={w("erase")} title={w("erase")} onClick={() => act(which, s[which].trimEnd().slice(0, -1).trimEnd())}><PiBackspaceBold aria-hidden="true" /></button>
        <button type="button" aria-label={w("clear")} title={w("clear")} onClick={() => act(which, "")}><PiXBold aria-hidden="true" /></button>
      </div>
    </>
  );
}

export default function Logic() {
  const tool = useTool(def);
  const { state: s, act, w, lang, locale } = tool;
  const f = parse(s.f);
  const g = s.compare ? parse(s.g) : null;
  const ready = f && (!s.compare || g);
  const atoms = STORIES[s.story][lang === "tr" ? "tr" : "en"];
  const sentence = (node) => { const text = say(node, atoms, lang); return `${text.replace(/\p{L}/u, (letter) => letter.toLocaleUpperCase(locale))}.`; };
  const used = ready ? lettersOf(f, g) : [];
  const rows = rowsOf(used);
  const mains = ready ? [f, g].filter(Boolean) : [];
  const between = s.parts && ready ? mains.flatMap((node) => partsOf(node).slice(0, -1)).filter((one, n, all) => all.findIndex((other) => other.text === one.text) === n && !mains.some((node) => write(node) === one.text)).slice(0, 6) : [];
  const equal = s.compare && ready && same(f, g);
  const kind = ready && !s.compare ? verdict(f) : null;
  const truth = ready ? column(f, used) : [];
  const won = s.fill && s.checked && s.fill.every((v, n) => v === truth[n]);
  return (
    <Lab tool={tool} more={["compare", "parts", "story"]} without={["f", "g", ...LETTERS]} hint={w("hint")} note={w("note")} top={tool.watching || s.example !== "own" ? null : <Writer tool={tool} />}>
      {!ready && <p className="tool-error" role="alert">{w("bad")}</p>}
      {ready && (
        <div className="lab-nm-logic" data-two={s.compare || undefined}>
          <div className="lab-nm-trees">{mains.map((node, n) => <div key={n}><Tree node={node} tool={tool} most={s.compare ? 358 : 384} hide={Boolean(s.fill) && !won} tall={Math.max(...mains.map(deep)) + 1} /><p className="lab-sc-say" dir="ltr"><b>{write(node)}</b></p></div>)}</div>
          <div className="lab-nm-scroll">
            <table className="lab-nm-truth">
              <thead><tr>{used.map((id) => <th key={id}><i>{id}</i></th>)}{between.map(({ text }) => <th key={text}>{text}</th>)}{mains.map((node, n) => <th key={n} data-main>{write(node)}</th>)}{s.compare && <th aria-label={w("equal")}>≡</th>}</tr></thead>
              <tbody>
                {rows.map((row, n) => {
                  const now = used.every((id) => Number(s[id]) === row[id]);
                  const values = mains.map((node) => valueOf(node, row));
                  return (
                    <tr key={n} data-now={now || undefined} aria-label={w("row", { n: n + 1 })} onClick={tool.watching ? undefined : () => act("row", LETTERS.map((id) => (id in row ? Boolean(row[id]) : s[id])))}>
                      {used.map((id) => <td key={id} data-v={row[id]}>{row[id]}</td>)}
                      {between.map(({ text, node }) => <td key={text} data-v={valueOf(node, row)}>{valueOf(node, row)}</td>)}
                      {s.fill ? <td data-main><button type="button" disabled={tool.watching} aria-label={w("row", { n: n + 1 })} data-good={(s.checked && s.fill[n] === truth[n]) || undefined} data-bad={(s.checked && s.fill[n] !== truth[n]) || undefined} onClick={(event) => { event.stopPropagation(); act("cell", n); }}>{s.fill[n] ?? "?"}</button></td>
                        : values.map((v, i) => <td key={i} data-main data-v={v}>{v}</td>)}
                      {s.compare && <td data-v={values[0] === values[1] ? 1 : 0}>{values[0] === values[1] ? <PiCheckBold className="inline" aria-label={w("equal")} /> : <PiXBold className="inline" style={{ color: "#dc2626" }} aria-label={w("differ")} />}</td>}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {ready && (
        <p className="lab-nm-verdict" role="status" data-good={equal || won || undefined} data-bad={(s.compare && !equal) || (s.fill && s.checked && !won) || undefined}>
          {s.fill ? <b>{w(won ? "good" : s.checked ? "wrong" : "filling")}</b> : s.compare ? <><bdi>{`${write(f)} ${equal ? "≡" : "≢"} ${write(g)}`}</bdi><b>{w(equal ? "equal" : "unequal")}</b><span>{w(equal ? "equalText" : "unequalText")}</span></> : <><b>{w(kind)}</b><span>{w(`${kind}Text`)}</span></>}
        </p>
      )}
      {ready && <div className="lab-sc-card">{mains.map((node, n) => <p key={n} style={{ marginTop: n ? undefined : 0 }}><b dir="ltr">{write(node)}</b>: {sentence(node)}</p>)}</div>}
    </Lab>
  );
}
