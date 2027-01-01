/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useState } from "react";
import { PiArrowRightBold, PiCheckBold, PiEyeBold, PiHandPalmDuotone, PiMinusBold, PiPlusBold, PiShuffleBold, PiUserMinusBold } from "react-icons/pi";
import Modal from "../../components/Modal";
import { IconButton, Stage } from "../kit/ui";
import useTool from "../kit/useTool";
import { cleanNames, exampleNames, isWhole, soundNames, suggest } from "./logic";
import { namesFold, useClassNames, useFolds } from "./parts";

const words = {
  turn: ["Söz Sırası", "Your Turn"], who: ["Kim Konuşmak İster?", "Who Wants To Speak?"], ask: ["Birini Öner", "Suggest Someone"], took: ["Söz Aldı", "Has Spoken"], other: ["Başkası Olsun", "Someone Else"],
  tap: ["Söz alan öğrencinin adına dokunun.", "Tap a child's name when they speak."], reach: ["Söz Alanlar", "Have Spoken"], talks: ["Toplam Söz", "Turns In All"], of: ["{a} / {b}", "{a} of {b}"], speak: ["Söz Alan Öğrenci", "Child Who Spoke"],
  spoke: ["Söz aldı: {c}", "{c} has spoken"], ticks: ["Bugün Söz Alanları İşaretle", "Mark Who Has Spoken"], clear: ["Yeni Ders", "New Lesson"], clearAsk: ["Bu dersin katılım notları silinsin mi?", "Delete this lesson's notes?"],
  notes: ["Öğretmen Notları", "Teacher's Notes"], notesHint: ["Bu tablo yalnız sizin içindir. Sınıf listesi sırasındadır, öğrencileri karşılaştırmaz. Eşlenen izleme ekranlarına gönderilmez.", "This table is for you only. It follows the class list and does not rank anyone. It is not sent to paired screens that only watch."],
  more: ["{c}: bir artır", "{c}: one more"], less: ["{c}: bir azalt", "{c}: one less"], away: ["Derste Yok", "Away"], names: ["Sınıf Listesi", "Class List"],
};
const LIMIT = 999;
const start = (names) => ({ names, counts: names.map(() => 0), away: [], now: null, ticks: false });
const sums = (s) => s.seen ?? { talks: s.counts.reduce((a, b) => a + b, 0), people: s.counts.filter(Boolean).length, all: s.names.length };

export const def = {
  id: "participation",
  words,
  initial: (lang) => start(exampleNames(lang)),
  secret: true,
  // Only the whole class's numbers, and the one child who was called on.
  view: (s) => ({ ...start([]), ticks: s.ticks, seen: sums(s), called: s.now === null ? null : s.names[s.now] ?? null }),
  check: (s) => (soundNames(s.names) && Array.isArray(s.counts) && s.counts.length === s.names.length && s.counts.every((n) => isWhole(n, 0, LIMIT)) && Array.isArray(s.away) && s.away.every((n) => isWhole(n, 0, s.names.length - 1)) && new Set(s.away).size === s.away.length
    && (s.now === null || isWhole(s.now, 0, s.names.length - 1)) && typeof s.ticks === "boolean" && (s.seen === undefined || ["talks", "people", "all"].every((key) => isWhole(s.seen[key], 0, 99999))) && (s.called === undefined || s.called === null || typeof s.called === "string") ? s : null),
  reduce(s, action, value) {
    const add = (n, by) => {
      const count = s.counts[n] + by;
      return count < 0 || count > LIMIT || Number.isNaN(count) ? s : { ...s, counts: s.counts.map((old, at) => (at === n ? count : old)), now: by > 0 && s.now === n ? null : s.now };
    };
    switch (action) {
      case "suggest": {
        const now = suggest(s.counts, s.away, s.now);
        return now === null ? s : { ...s, now };
      }
      case "took": return s.now === null ? s : add(s.now, 1);
      case "speak": return s.names[value] === undefined ? s : add(value, 1);
      case "less": return s.names[value] === undefined ? s : add(value, -1);
      case "away": {
        if (s.names[value] === undefined) return s;
        const gone = s.away.includes(value);
        return { ...s, away: gone ? s.away.filter((n) => n !== value) : [...s.away, value], now: !gone && s.now === value ? null : s.now };
      }
      case "ticks": return { ...s, ticks: Boolean(value) };
      case "clear": return { ...start(s.names), ticks: s.ticks };
      case "names": {
        const names = cleanNames(value);
        if (!names.length || names.join("\n") === s.names.join("\n")) return s;
        // Children who stay on the list keep what was noted for them.
        const old = (name) => s.names.indexOf(name);
        return { ...s, names, counts: names.map((name, n) => (names.indexOf(name) === n ? s.counts[old(name)] ?? 0 : 0)), away: names.map((name, n) => (s.away.includes(old(name)) && old(name) >= 0 ? n : -1)).filter((n) => n >= 0), now: null };
      }
      default: return s;
    }
  },
  controls: (s, w) => [
    { id: "took", type: "button", label: w("took"), icon: PiCheckBold, main: true, disabled: s.now === null },
    { id: "suggest", type: "button", label: w(s.now === null ? "ask" : "other"), icon: PiShuffleBold, disabled: s.names.length <= s.away.length },
    s.names.length > 0 && { id: "speak", type: "choice", label: w("speak"), value: null, options: s.names.map((name, id) => ({ id, label: name })) },
    { id: "ticks", type: "toggle", label: w("ticks"), value: s.ticks },
    { id: "clear", type: "button", label: w("clear"), icon: PiArrowRightBold, confirm: w("clearAsk"), disabled: !s.counts.some(Boolean) },
  ],
};

function Ring({ part, children }) {
  return (
    <div className="cb-ring">
      <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="43" />{part > 0 && <circle cx="50" cy="50" r="43" pathLength="100" strokeDasharray={`${part * 100} 100`} data-part="" />}</svg>
      <span>{children}</span>
    </div>
  );
}

export default function Participation() {
  const tool = useTool(def);
  const { state: s, act, w, watching } = tool;
  useClassNames(tool);
  const [notes, setNotes] = useState(false);
  const [last, setLast] = useState(null);
  const { talks, people, all } = sums(s);
  const called = s.now === null ? s.called ?? null : s.names[s.now];
  const folds = useFolds([namesFold(w("names"))]);
  return (
    <Stage tool={tool} title={w("reach")} controls={["speak", "took", "suggest"]} aside={folds.body}
      extra={<><button type="button" className="chip" onClick={() => setNotes(true)}><PiEyeBold aria-hidden="true" />{w("notes")}</button>{folds.buttons}</>}>
      <div className="cb-part">
        <section data-called={called ? "" : undefined}>
          <PiHandPalmDuotone aria-hidden="true" />
          {called && <span>{w("turn")}</span>}
          <h3 key={called ?? ""} data-soft={!called || undefined} aria-live="polite">{called ?? w("who")}</h3>
          {!watching && (
            <div className="cb-part-tap">
              {s.now !== null && <button type="button" className="primary-button" onClick={() => act("took")}><PiCheckBold aria-hidden="true" />{w("took")}</button>}
              <button type="button" className={s.now === null ? "primary-button" : "secondary-button"} disabled={s.names.length <= s.away.length} onClick={() => act("suggest")}><PiShuffleBold aria-hidden="true" />{w(s.now === null ? "ask" : "other")}</button>
            </div>
          )}
        </section>
        <div className="cb-part-sum">
          <Ring part={all ? people / all : 0}><b>{w("of", { a: people, b: all })}</b><small>{w("reach")}</small></Ring>
          <p><small>{w("talks")}</small><b>{talks}</b></p>
        </div>
      </div>
      {s.names.length > 0 && (
        <ul className="cb-children">
          {s.names.map((name, n) => !s.away.includes(n) && (
            <li key={n}><button type="button" data-now={s.now === n || undefined} aria-label={w("spoke", { c: name })} onClick={() => { act("speak", n); setLast({ n, at: Date.now() }); }}>
              {name}{s.ticks && s.counts[n] > 0 && <PiCheckBold aria-hidden="true" />}{last?.n === n && <i key={last.at} aria-hidden="true">+1</i>}
            </button></li>
          ))}
        </ul>
      )}
      <p className="tool-hint">{w("tap")}</p>
      {notes && !watching && (
        <Modal title={w("notes")} onClose={() => setNotes(false)}>
          <p className="tool-hint">{w("notesHint")}</p>
          <ul className="cb-notes">
            {s.names.map((name, n) => (
              <li key={n} data-away={s.away.includes(n) || undefined}>
                <span>{name}</span>
                <IconButton Icon={PiUserMinusBold} label={`${name}: ${w("away")}`} pressed={s.away.includes(n)} onClick={() => act("away", n)} />
                <IconButton Icon={PiMinusBold} label={w("less", { c: name })} disabled={!s.counts[n]} onClick={() => act("less", n)} />
                <b>{s.counts[n]}</b>
                <IconButton Icon={PiPlusBold} label={w("more", { c: name })} onClick={() => act("speak", n)} />
              </li>
            ))}
          </ul>
        </Modal>
      )}
    </Stage>
  );
}
