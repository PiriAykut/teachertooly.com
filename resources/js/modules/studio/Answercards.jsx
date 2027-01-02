/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { PiArrowLeftBold, PiArrowRightBold, PiBroomBold, PiCheckBold, PiEyeBold, PiMinusBold, PiPlusBold } from "react-icons/pi";
import { Paper, Stage, Step, TextField } from "../kit/ui";
import useTool from "../kit/useTool";
import { exampleQuestions } from "./examples";
import { ClassButton, common, Pages, TakeQuestions, Tabs } from "./parts";
import { Ask, QuestionsEditor } from "./QuestionViews";
import { cleanQuestions } from "./questions";
import { askable, cleanNow, nowOf } from "./session";

const words = {
  ...common,
  collect: ["Topla", "Collect"], cards: ["Kartlar", "Cards"], report: ["Rapor", "Report"], way: ["Sayım", "Counting"], each: ["Öğrenci Öğrenci", "Student By Student"], tally: ["Yalnızca Sayı", "Numbers Only"],
  source: ["Sorular", "Questions"], written: ["Hazır Sorular", "Written Questions"], oral: ["Sözlü Soru", "Spoken Question"], count: ["Öğrenci Sayısı", "Students"],
  names: ["Öğrenciler (Her Satıra Bir Ad)", "Students (One Name A Line)"], namesHint: ["Ad yazmazsanız yalnızca kart numaraları kullanılır. Adlar sınıfın ekranında görünmez.", "Without names only the card numbers are used. Names never show on the class's screen."],
  brush: ["İşaretlenecek Cevap", "Answer To Mark"], brushHint: ["Bir harf seçin, sonra o kartı kaldıran öğrencilere dokunun.", "Choose a letter, then tap the students who hold that card up."], clear: ["Temizle", "Clear"],
  answered: ["{n} / {all} cevap", "{n} / {all} answers"], spoken: ["Sorunuzu sözlü sorun", "Ask your question aloud"], right: ["Doğru Cevap", "Right Answer"], notSet: ["Belirtme", "Not Set"],
  cardSize: ["Kart Boyu", "Card Size"], big: ["Büyük (Sayfada 2)", "Large (2 A Page)"], little: ["Küçük (Sayfada 6)", "Small (6 A Page)"], cardHint: ["Seçtiğin harf üstte kalacak şekilde tut.", "Hold it so that your letter is at the top."], card: ["{n}. kart", "Card {n}"],
  student: ["Öğrenci", "Student"], rate: ["Doğru Oranı", "Right"], reportTitle: ["Cevap Kartları Raporu", "Answer Cards Report"], votes: ["{letter}: {n} öğrenci", "{letter}: {n} students"], noReport: ["Henüz cevap toplanmadı.", "No answers have been collected yet."],
  wipe: ["Cevapları Sil", "Clear Answers"], wipeAsk: ["Toplanan bütün cevaplar silinsin mi?", "Delete all the answers collected?"],
};
const LETTERS = ["A", "B", "C", "D"];
const KINDS = ["choice", "truefalse"];
const MODES = ["collect", "edit", "cards", "report"];

// A question as four cards can answer it: at most four options, true is A and false is B.
const usable = (q) => KINDS.includes(q.type) && (q.type === "truefalse" || q.options.filter((text) => text.trim()).length <= 4 && q.options.slice(4).every((text) => !text.trim()));
const rightOf = (s, q) => (q.type === "oral" ? s.right[q.id] ?? null : q.type === "truefalse" ? (q.answer ? 0 : 1) : q.answer);
const ORAL = 30;
const oralQuestion = (n) => ({ id: `oral${n}`, type: "oral", text: "" });
export const rowOf = (s) => (s.source === "oral" ? Array.from({ length: ORAL }, (_, n) => oralQuestion(n + 1)) : askable(s.questions).filter(usable));
const optionsOf = (q) => (q.type === "truefalse" ? 2 : q.type === "choice" ? q.options.length : 4);
const nameOf = (s, n) => s.names[n] || String(n + 1);

// How many gave each letter.
export function votesOf(s, q) {
  if (s.way === "tally") return s.tallies[q.id] ?? [0, 0, 0, 0];
  const votes = [0, 0, 0, 0];
  for (const letter of Object.values(s.marks[q.id] ?? {})) votes[letter] += 1;
  return votes;
}
export function screenOf(s) {
  const row = rowOf(s);
  const q = row[Math.min(s.at, row.length - 1)];
  if (!q) return { now: null, answered: 0, votes: null, right: null, options: 4, at: 0, size: 0, open: false, oral: false };
  const votes = votesOf(s, q);
  const open = Boolean(s.open[q.id]);
  const oral = q.type === "oral";
  return { now: oral ? null : nowOf(q, 1, open), oral, open, at: Math.min(s.at, row.length - 1), size: row.length, options: optionsOf(q), answered: votes.reduce((a, b) => a + b, 0), votes: open ? votes : null, right: open ? rightOf(s, q) : null };
}
const cleanScreen = (raw) => (raw && typeof raw === "object" ? { ...raw, now: raw.now ? cleanNow(raw.now) : null } : null);

export const def = {
  id: "answercards",
  words,
  initial: (lang) => ({ questions: exampleQuestions("cards", lang), source: "written", mode: "collect", way: "each", at: 0, count: 24, names: [], marks: {}, tallies: {}, open: {}, right: {}, brush: 0, size: "big" }),
  check(s) {
    if (!["written", "oral"].includes(s.source) || !MODES.includes(s.mode) || !["each", "tally"].includes(s.way) || !Number.isInteger(s.at) || s.at < 0 || !Number.isInteger(s.count) || s.count < 1 || s.count > 60) return null;
    const entries = (from) => Object.entries(from ?? {}).slice(0, 300);
    const letter = (n) => Number.isInteger(n) && n >= 0 && n < 4;
    const out = {
      questions: cleanQuestions(s.questions), source: s.source, mode: s.mode, way: s.way, at: s.at, count: s.count, names: s.names.slice(0, 60).map((name) => String(name).slice(0, 60)),
      marks: Object.fromEntries(entries(s.marks).map(([id, row]) => [id, Object.fromEntries(entries(row).filter(([, n]) => letter(n)))])),
      tallies: Object.fromEntries(entries(s.tallies).map(([id, row]) => [id, LETTERS.map((_, n) => Math.min(60, Math.max(0, Math.round(row[n]) || 0)))])),
      open: Object.fromEntries(entries(s.open).map(([id, on]) => [id, on === true])), right: Object.fromEntries(entries(s.right).filter(([, n]) => letter(n))), brush: letter(s.brush) ? s.brush : 0, size: s.size === "little" ? "little" : "big",
    };
    const screen = cleanScreen(s.screen);
    return screen ? { ...out, screen } : out;
  },
  reduce(s, action, value) {
    const row = rowOf(s);
    const q = row[Math.min(s.at, row.length - 1)];
    const one = (list) => list.includes(value) && value !== s[action];
    switch (action) {
      case "mode": return one(MODES) ? { ...s, mode: value } : s;
      case "way": return one(["each", "tally"]) ? { ...s, way: value } : s;
      case "source": return one(["written", "oral"]) ? { ...s, source: value, at: 0 } : s;
      case "size": return one(["big", "little"]) ? { ...s, size: value } : s;
      case "questions": { const next = { ...s, questions: cleanQuestions(value) }; return { ...next, at: Math.max(0, Math.min(s.at, rowOf(next).length - 1)) }; }
      case "next": return s.at < row.length - 1 ? { ...s, at: s.at + 1 } : s;
      case "prev": return s.at > 0 ? { ...s, at: s.at - 1 } : s;
      case "count": return Number.isInteger(value) && value >= 1 && value <= 60 && value !== s.count ? { ...s, count: value, names: s.names.slice(0, value) } : s;
      case "names": { if (!Array.isArray(value)) return s; const names = value.slice(0, 60).map((name) => String(name).slice(0, 60)); return { ...s, names, count: names.filter((name) => name.trim()).length ? names.length : s.count }; }
      case "brush": return one([0, 1, 2, 3]) ? { ...s, brush: value } : s;
      case "mark": {
        if (!q || !Number.isInteger(value) || value < 0 || value >= s.count) return s;
        const { [value]: old, ...rest } = s.marks[q.id] ?? {};
        return { ...s, marks: { ...s.marks, [q.id]: old === s.brush ? rest : { ...rest, [value]: s.brush } } };
      }
      case "vote0": case "vote1": case "vote2": case "vote3": {
        if (!q || s.way !== "tally" || !Number.isInteger(value) || value < 0 || value > 60) return s;
        const votes = [...votesOf(s, q)];
        votes[Number(action.at(-1))] = value;
        return { ...s, tallies: { ...s.tallies, [q.id]: votes } };
      }
      case "reveal": return q && !s.open[q.id] ? { ...s, open: { ...s.open, [q.id]: true } } : s;
      case "right": return q?.type === "oral" && Number.isInteger(value) && value >= -1 && value < 4 ? { ...s, right: value < 0 ? Object.fromEntries(Object.entries(s.right).filter(([id]) => id !== q.id)) : { ...s.right, [q.id]: value } } : s;
      case "clear": return q ? { ...s, marks: { ...s.marks, [q.id]: {} }, tallies: { ...s.tallies, [q.id]: [0, 0, 0, 0] }, open: { ...s.open, [q.id]: false } } : s;
      case "wipe": return { ...s, marks: {}, tallies: {}, open: {}, right: {}, at: 0 };
      default: return s;
    }
  },
  controls(s, w) {
    const mode = { id: "mode", type: "choice", label: w("mode"), value: s.mode, options: MODES.map((id) => ({ id, label: w(id) })) };
    if (s.mode === "cards") return [mode, { id: "size", type: "choice", label: w("cardSize"), value: s.size, options: ["big", "little"].map((id) => ({ id, label: w(id) })) }, { id: "count", type: "step", label: w("count"), value: s.count, min: 1, max: 60 }];
    if (s.mode === "report") return [mode, { id: "wipe", type: "button", label: w("wipe"), confirm: w("wipeAsk") }];
    const source = { id: "source", type: "choice", label: w("source"), value: s.source, options: ["written", "oral"].map((id) => ({ id, label: w(id) })) };
    if (s.mode === "edit") return [mode, source];
    const row = rowOf(s);
    const q = row[Math.min(s.at, row.length - 1)];
    const open = Boolean(q && s.open[q.id]);
    return [
      mode, { id: "prev", type: "button", label: w("prev"), icon: PiArrowLeftBold, disabled: !q || s.at === 0 },
      { id: "reveal", type: "button", label: w("reveal"), icon: PiEyeBold, main: !open, disabled: !q || open }, { id: "next", type: "button", label: w("next"), icon: PiArrowRightBold, main: open, disabled: s.at >= row.length - 1 },
      q && s.way === "each" && { id: "brush", type: "choice", label: w("brush"), value: s.brush, options: LETTERS.map((label, id) => ({ id, label })) },
      ...(q && s.way === "tally" ? LETTERS.slice(0, optionsOf(q)).map((letter, n) => ({ id: `vote${n}`, type: "step", label: letter, value: votesOf(s, q)[n], min: 0, max: 60 })) : []),
      q?.type === "oral" && { id: "right", type: "choice", label: w("right"), value: s.right[q.id] ?? -1, options: [{ id: -1, label: w("notSet") }, ...LETTERS.map((label, id) => ({ id, label }))] },
      { id: "way", type: "choice", label: w("way"), value: s.way, options: ["each", "tally"].map((id) => ({ id, label: w(id) })) }, source,
      { id: "clear", type: "button", label: w("clear"), icon: PiBroomBold, disabled: !q },
    ];
  },
  quiet: ["mode", "brush"],
  secret: true,
  view: (s) => ({ ...s, questions: [], names: [], marks: {}, tallies: {}, open: {}, right: {}, screen: screenOf(s) }),
};

const colors = ["#2563eb", "#d9480f", "#0f8a5f", "#9333ea"];
// One card. Each letter stands upright when its own side is at the top.
function Card({ number, name, hint }) {
  return (
    <svg viewBox="0 0 400 420" className="su-card">
      <rect x="2" y="2" width="396" height="416" rx="18" fill="#fff" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="7 6" />
      <g transform="translate(0 2)">
        <path d="M40 40H360V360H40Z" fill="none" stroke="#cbd5e1" strokeWidth="1.5" />
        <path d="M40 40L360 360M360 40L40 360" stroke="#cbd5e1" strokeWidth="1.5" />
        {LETTERS.map((letter, n) => (
          <g key={letter} transform={`rotate(${n * 90} 200 200)`}>
            <path d="M40 40H360L342 58H58Z" fill={colors[n]} />
            <text x="200" y="134" textAnchor="middle" fontSize="84" fontWeight="800" fill={colors[n]}>{letter}</text>
          </g>
        ))}
        <circle cx="200" cy="200" r="46" fill="#fff" stroke="#111827" strokeWidth="3" />
        <text x="200" y="216" textAnchor="middle" fontSize="46" fontWeight="800" fill="#111827">{number}</text>
        <text x="200" y="385" textAnchor="middle" fontSize="16" fontWeight="600" fill="#111827">{name}</text>
        <text x="200" y="404" textAnchor="middle" fontSize="12.5" fill="#4b5563">{hint}</text>
      </g>
    </svg>
  );
}
function Cards({ s, w }) {
  const each = s.size === "big" ? 2 : 6;
  const pages = Array.from({ length: Math.ceil(s.count / each) }, (_, p) => (
    <div key={p} className="su-card-page" data-size={s.size}>{Array.from({ length: Math.min(each, s.count - p * each) }, (_, n) => <Card key={n} number={p * each + n + 1} name={s.names[p * each + n] ?? ""} hint={w("cardHint")} />)}</div>
  ));
  return <Pages><Paper pages={pages} /></Pages>;
}

function Report({ s, w, locale }) {
  const row = rowOf(s).filter((q) => votesOf(s, q).some(Boolean));
  if (!row.length) return <p className="kit-empty">{w("noReport")}</p>;
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 });
  const number = (q) => rowOf(s).findIndex((one) => one.id === q.id) + 1;
  const scored = row.filter((q) => rightOf(s, q) !== null);
  const blocks = row.map((q) => {
    const votes = votesOf(s, q);
    const all = votes.reduce((a, b) => a + b, 0);
    const right = rightOf(s, q);
    return { key: q.id, node: (
      <div className="su-report">
        <p><b>{number(q)}.</b> {q.text || w("oral")}{right !== null && <small> — {w("rate")}: {percent.format(votes[right] / all)}</small>}</p>
        <ul>{votes.slice(0, optionsOf(q)).map((n, at) => <li key={at} data-right={at === right || undefined}><b>{LETTERS[at]}</b><i style={{ width: `${(n / all) * 62}%` }} /><span>{n}</span></li>)}</ul>
      </div>
    ) };
  });
  // Wide tables are cut into parts of fifteen questions, so that no column leaves the page.
  if (s.way === "each") for (let from = 0; from < row.length; from += 15) {
    const part = row.slice(from, from + 15);
    const students = Array.from({ length: s.count }, (_, n) => n).filter((n) => row.some((q) => s.marks[q.id]?.[n] !== undefined));
    for (let first = 0; first < students.length; first += 20) blocks.push({ key: `t${from}-${first}`, node: (
      <table className="su-report-table"><thead><tr><th>{w("student")}</th>{part.map((q) => <th key={q.id}>{number(q)}</th>)}{scored.length > 0 && <th>{w("rate")}</th>}</tr></thead>
        <tbody>{students.slice(first, first + 20).map((n) => <tr key={n}><td>{n + 1}{s.names[n] ? ` ${s.names[n]}` : ""}</td>{part.map((q) => { const given = s.marks[q.id]?.[n]; return <td key={q.id}>{given === undefined ? "–" : LETTERS[given]}{given !== undefined && given === rightOf(s, q) ? " ✓" : ""}</td>; })}{scored.length > 0 && <td>{scored.filter((q) => s.marks[q.id]?.[n] === rightOf(s, q)).length} / {scored.length}</td>}</tr>)}</tbody></table>
    ) });
  }
  return <Pages><Paper blocks={blocks} head={<h1>{w("reportTitle")}</h1>} foot={w("reportTitle")} /></Pages>;
}

function Collect({ tool, screen }) {
  const { state: s, act, w } = tool;
  if (!screen.size) return <p className="kit-empty">{w("noQuestions")}</p>;
  const q = tool.watching ? null : rowOf(s)[screen.at];
  const marks = q ? s.marks[q.id] ?? {} : {};
  const most = Math.max(1, ...(screen.votes ?? [1]));
  return (
    <>
      <div className="su-ask su-ask-low">
        <p className="su-over">{screen.at + 1}{screen.oral ? "" : ` / ${screen.size}`} · {w("answered", { n: screen.answered, all: s.count })}</p>
        {screen.now ? <Ask q={screen.now.q} right={screen.now.right} value={null} disabled onChange={() => {}} /> : <p className="kit-big">{w("spoken")}</p>}
        {screen.votes && (
          <ul className="su-votes">{screen.votes.slice(0, screen.options).map((n, at) => (
            <li key={at} data-right={at === screen.right || undefined} aria-label={w("votes", { letter: LETTERS[at], n })}><b>{n}</b><i style={{ height: `${(n / most) * 5.5}rem`, background: colors[at] }} /><span>{LETTERS[at]}{at === screen.right && <PiCheckBold aria-hidden="true" />}</span></li>))}</ul>
        )}
      </div>
      {q && s.way === "each" && (
        <div className="su-box" data-noprint>
          <div className="su-brushes" role="group" aria-label={w("brush")}>{LETTERS.slice(0, screen.options).map((letter, n) => <button key={letter} type="button" aria-pressed={s.brush === n} style={{ "--tone": colors[n] }} onClick={() => act("brush", n)}>{letter}<small>{Object.values(marks).filter((one) => one === n).length}</small></button>)}</div>
          <p className="tool-hint">{w("brushHint")}</p>
          <div className="su-students">{Array.from({ length: s.count }, (_, n) => <button key={n} type="button" aria-label={`${nameOf(s, n)}: ${marks[n] === undefined ? "–" : LETTERS[marks[n]]}`} data-on={marks[n] !== undefined || undefined} style={marks[n] !== undefined ? { "--tone": colors[marks[n]] } : undefined} onClick={() => act("mark", n)}><span>{nameOf(s, n)}</span><b>{marks[n] === undefined ? "" : LETTERS[marks[n]]}</b></button>)}</div>
        </div>
      )}
      {q && s.way === "tally" && (
        <div className="su-tally" data-noprint>{LETTERS.slice(0, screen.options).map((letter, n) => (
          <div key={letter} style={{ "--tone": colors[n] }} role="group" aria-label={letter}><b>{letter}</b>
            <button type="button" aria-label={`${letter} −`} onClick={() => act(`vote${n}`, votesOf(s, q)[n] - 1)}><PiMinusBold aria-hidden="true" /></button><output>{votesOf(s, q)[n]}</output>
            <button type="button" aria-label={`${letter} +`} onClick={() => act(`vote${n}`, votesOf(s, q)[n] + 1)}><PiPlusBold aria-hidden="true" /></button></div>))}</div>
      )}
    </>
  );
}

export default function Answercards() {
  const tool = useTool(def);
  const { state: s, act, w, lang } = tool;
  const mode = tool.watching ? "collect" : s.mode;
  return (
    <Stage tool={tool} keep={mode === "edit"} controls={["mode", "brush", "vote0", "vote1", "vote2", "vote3"]} sheets={mode === "cards" || mode === "report"} picture={mode !== "edit"}>
      <Tabs tool={tool} />
      {mode === "collect" && <Collect tool={tool} screen={tool.watching && s.screen ? s.screen : screenOf(s)} />}
      {mode === "cards" && <Cards s={s} w={w} />}
      {mode === "report" && <Report s={s} w={w} locale={tool.locale} />}
      {mode === "edit" && (
        <div className="su-form">
          <div className="su-box">
            <div className="kit-controls">
              <Step label={w("count")} value={s.count} min={1} max={60} onChange={(n) => act("count", n)} />
              <ClassButton onNames={(names) => act("names", names)} />
            </div>
            <TextField area rows={4} max={4000} label={w("names")} value={s.names.join("\n")} onChange={(text) => act("names", text ? text.split("\n") : [])} />
            <p className="tool-hint">{w("namesHint")}</p>
          </div>
          {s.source === "written" && <><QuestionsEditor questions={s.questions} types={KINDS} lang={lang} onChange={(questions) => act("questions", questions)} /><div className="kit-controls"><TakeQuestions types={KINDS} lang={lang} onPick={(more, instead) => act("questions", [...(instead ? [] : s.questions), ...more.filter(usable)])} /></div></>}
        </div>
      )}
    </Stage>
  );
}
