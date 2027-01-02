/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useEffect, useReducer, useState } from "react";
import toast from "react-hot-toast";
import { PiCheckBold, PiCrownSimpleDuotone, PiListChecksBold, PiMinusBold, PiPlusBold, PiUsersThreeBold } from "react-icons/pi";
import "./studio.css";
import { serverNow } from "../../pair";
import Modal from "../../components/Modal";
import { useWords } from "../kit/useTool";
import { Choice, Controls, TextField, Toggle } from "../kit/ui";
import { listWorks } from "../kit/works";
import { fromBank, listBank } from "./bank";
import { pairsIn } from "./cardmaker";
import { readySets } from "./sets.data";
import { cleanQuestions, problemOf, TYPES } from "./questions";
import { questionWords } from "./QuestionViews";
import { secondsLeft, winners } from "./session";

// What the tools of Studio share on the screen.

// Texts many of them use. A tool takes them into its own `words`.
export const common = {
  mode: ["Görünüm", "View"], edit: ["Düzenle", "Edit"], play: ["Oyna", "Play"], paper: ["Kâğıt", "Paper"], title: ["Başlık", "Title"], next: ["Sonraki", "Next"], prev: ["Önceki", "Previous"],
  reveal: ["Cevabı Göster", "Show Answer"], check: ["Kontrol Et", "Check"], again: ["Yeniden Oyna", "Play Again"], againAsk: ["Oyun baştan başlasın mı? Puanlar sıfırlanır.", "Start the game again? The scores go back to zero."],
  key: ["Cevap Anahtarı", "Answer Key"], columns: ["Sütun", "Columns"], landscape: ["Yatay Sayfa", "Landscape"], renew: ["Yeniden Üret", "New Set"], seed: ["Set No", "Set No."], teams: ["Takım Sayısı", "Teams"],
  seconds: ["Süre", "Time"], off: ["Yok", "Off"], sec: ["{n} sn", "{n} s"], min: ["{n} dk", "{n} min"], start: ["Başlat", "Start"], pause: ["Duraklat", "Pause"], resume: ["Devam Et", "Resume"],
  correct: ["Doğru", "Correct"], wrong: ["Yanlış", "Wrong"], partly: ["Kısmen Doğru", "Partly Right"], timeUp: ["Süre doldu", "Time is up"], points: ["{n} puan", "{n} points"], turn: ["Sıra: {name}", "Turn: {name}"],
  wins: ["{name} kazandı!", "{name} wins!"], draw: ["Berabere: {name}", "A draw: {name}"], noQuestions: ["Henüz soru yok. Düzenle görünümünden ekleyin.", "No questions yet. Add some in the Edit view."],
  small: ["Küçük", "Small"], medium: ["Orta", "Medium"], large: ["Büyük", "Large"], size: ["Yazı Boyu", "Text Size"], easy: ["Kolay", "Easy"], normal: ["Orta", "Medium"], hard: ["Zor", "Hard"], level: ["Zorluk", "Difficulty"],
};

const own = {
  ...questionWords,
  from: ["Hazır Sorulardan Al", "Take Saved Questions"], fromHint: ["Hazır bir set, kaydettiğiniz bir sınav ya da soru bankanızdan sorular seçin.", "Choose a ready set, a quiz you saved, or questions from your bank."], sets: ["Hazır Setler", "Ready Sets"], instead: ["Var Olan Soruların Yerine Koy", "Replace The Questions There Now"],
  openQuiz: ["Sınav Stüdyosu'nda Açık Olan", "Open In Quiz Studio Now"], quizzes: ["Sınavlar", "Quizzes"], count: ["{n} soru", "{n} questions"], take: ["{n} Soruyu Al", "Take {n} Questions"],
  nothing: ["Henüz kayıtlı sınav ya da banka sorusu yok. Önce Sınav Stüdyosu'nda hazırlayıp kaydedin.", "There is no saved quiz or banked question yet. Make one in Quiz Studio and save it first."],
  teamName: ["{n}. Takımın Adı", "Name Of Team {n}"], more: ["{name}: Puan Ekle", "{name}: Add Points"], less: ["{name}: Puan Çıkar", "{name}: Take Points"], now: ["Sırada", "To play"],
  fromClass: ["Sınıf Listesinden Al", "Use Class List"], noClass: ["Sınıf listesi boş. Önce İsim Seçici ya da Sınıflarım bölümünde ekleyin.", "The class list is empty. Add names in the Name Picker or My Classes first."],
  wins: common.wins, draw: common.draw, left: ["Kalan süre: {n} saniye", "Time left: {n} seconds"],
};
// Many at once, one a line: "one = other". The tool's words name the box: quick, quickHint, addThese.
export function Quick({ w, onAdd }) {
  const add = (event) => {
    event.preventDefault();
    const box = event.currentTarget.elements.quick;
    const found = pairsIn(box.value).filter((pair) => pair.a && pair.b);
    if (found.length) { onAdd(found); box.value = ""; }
  };
  return <form className="su-box" onSubmit={add}><label className="kit-field"><span className="kit-label">{w("quick")}</span><textarea name="quick" className="tool-input" rows={3} placeholder={w("quickHint")} /></label><div><button type="submit" className="chip">{w("addThese")}</button></div></form>;
}
const usePartWords = () => useWords(own);

// Runs while the clock does, so that the seconds on the screen move; gives back what is left.
export function useClock(clock) {
  const [, tick] = useReducer((n) => n + 1, 0);
  const { ends } = clock;
  useEffect(() => {
    if (ends === null) return undefined;
    const timer = setInterval(() => {
      tick();
      if (secondsLeft({ ends, left: 0 }) <= 0) clearInterval(timer);
    }, 200);
    tick();
    return () => clearInterval(timer);
  }, [ends]);
  return secondsLeft(clock);
}
// Tells the tool ("timeup") when its clock has run out.
export function useTimeUp(tool) {
  const { ends } = tool.state.clock;
  const { act, watching } = tool;
  useEffect(() => {
    if (ends === null || watching) return undefined;
    const timer = setTimeout(() => act("timeup"), Math.max(0, ends - serverNow()) + 20);
    return () => clearTimeout(timer);
  }, [ends, act, watching]);
}
export const clockText = (seconds) => {
  const whole = Math.ceil(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
};
export function Clock({ clock, total }) {
  const w = usePartWords();
  const left = useClock(clock);
  const part = total ? Math.min(1, left / total) : 0;
  return (
    <span className="su-clock" data-low={left <= 10 || undefined} role="timer" aria-label={w("left", { n: Math.ceil(left) })}>
      <svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" /><circle cx="18" cy="18" r="15" pathLength="100" strokeDasharray={`${part * 100} 100`} transform="rotate(-90 18 18)" /></svg>
      <b>{clockText(left)}</b>
    </span>
  );
}

// Several papers one after another (a sheet and its answer key) in one scrolling frame.
export function Pages({ children }) {
  return <div className="su-pages" tabIndex={0} role="group">{children}</div>;
}
// Letters of another size on paper. Said on the pieces themselves: a page is printed as a copy
// of its own, away from what is around it on the screen.
export const Sized = ({ size, children }) => <div className="su-sized" data-size={size}>{children}</div>;
export const sized = (size, blocks) => blocks.map((block) => ({ key: `${block.key}-${size}`, node: <Sized size={size}>{block.node}</Sized> }));

// The settings beside the paper: what the tool adds itself, then its list of controls. Goes into
// a Stage with className="su-split" and controls={false}.
export function Side({ tool, without = [], children, after }) {
  return <div className="su-side" data-noprint>{children}<Controls tool={tool} without={["mode", ...without]} />{after}</div>;
}
// What is looked at, as tabs over the tool.
export function Tabs({ tool }) {
  const item = tool.controls.find((one) => one.id === "mode");
  return item ? <div className="su-tabs" data-noprint><Choice hideLabel label={item.label} value={item.value} options={item.options} onChange={(value) => tool.act("mode", value)} /></div> : null;
}

// Who plays and how they stand. `onPoint(n, by)`: the teacher's own correction.
export function Teams({ teams, turn = null, onPoint = null, by = 1, onTurn = null, children }) {
  const w = usePartWords();
  return (
    <ul className="su-teams">
      {teams.map((team, n) => (
        <li key={n} data-team={n} data-turn={turn === n || undefined}>
          <button type="button" className="su-team-name" disabled={!onTurn} onClick={() => onTurn(n)}><i>{n + 1}</i><span>{team.name || n + 1}{turn === n && <small>{w("now")}</small>}</span></button>
          {children?.(n)}
          <span className="su-team-score">
            {onPoint && <button type="button" aria-label={w("less", { name: team.name })} onClick={() => onPoint(n, -by)}><PiMinusBold aria-hidden="true" /></button>}
            <b>{team.score}</b>
            {onPoint && <button type="button" aria-label={w("more", { name: team.name })} onClick={() => onPoint(n, by)}><PiPlusBold aria-hidden="true" /></button>}
          </span>
        </li>
      ))}
    </ul>
  );
}
export function TeamNames({ teams, onName }) {
  const w = usePartWords();
  return <div className="su-fields">{teams.map((team, n) => <TextField key={n} label={w("teamName", { n: n + 1 })} max={40} value={team.name} onChange={(name) => onName({ n, name })} />)}</div>;
}
export function Podium({ teams, children }) {
  const w = usePartWords();
  const best = winners(teams);
  const places = teams.map((team, n) => ({ ...team, n })).sort((a, b) => b.score - a.score);
  return (
    <div className="su-podium">
      <PiCrownSimpleDuotone aria-hidden="true" />
      {teams.length > 1 && <p className="kit-big">{w(best.length > 1 ? "draw" : "wins", { name: best.map((team) => team.name).join(", ") })}</p>}
      <ol>{places.map((team) => <li key={team.n} data-team={team.n}><i>{team.n + 1}</i><span>{team.name}</span><b>{team.score}</b></li>)}</ol>
      {children}
    </div>
  );
}

// Questions written before: the saved quizzes and the bank. `onPick(questions)` gets copies.
function currentQuiz() {
  try {
    return cleanQuestions(JSON.parse(localStorage.getItem("ftt-t-quiz"))?.state?.questions);
  } catch {
    return [];
  }
}
// With `instead`, the second argument, they are to take the place of those there now.
// `own`: the quiz tool itself, which needs no copy of what is open in it.
export function TakeQuestions({ onPick, types = TYPES, className = "chip", lang = "en", own: quizItself = false }) {
  const w = usePartWords();
  const [open, setOpen] = useState(false);
  const [found, setFound] = useState(null);
  const [chosen, setChosen] = useState([]);
  const [search, setSearch] = useState("");
  const [instead, setInstead] = useState(false);
  useEffect(() => {
    if (!open) return undefined;
    let gone = false;
    const usable = (questions) => questions.filter((q) => types.includes(q.type) && !problemOf(q));
    Promise.all([listWorks("quiz"), listBank()]).then(([works, bank]) => {
      if (gone) return;
      const quizzes = [...(quizItself ? [] : [{ id: "open", name: w("openQuiz"), questions: usable(currentQuiz()) }]), ...works.filter((work) => !work.deleted).map((work) => ({ id: work.id, name: work.name, questions: usable(cleanQuestions(work.state?.questions)) }))];
      setFound({ quizzes: quizzes.filter((quiz) => quiz.questions.length), sets: readySets(lang).map((set, n) => ({ id: `set${n}`, name: set.name, questions: usable(set.questions) })).filter((set) => set.questions.length), bank: usable(bank) });
    });
    return () => { gone = true; };
  }, [open, types, w, lang, quizItself]);
  const close = () => { setOpen(false); setChosen([]); setSearch(""); };
  const take = (questions) => { onPick(questions.map(fromBank).filter(Boolean), instead); close(); };
  const shelf = (key, list) => list?.length > 0 && <><h3 className="su-sub">{w(key)}</h3><ul className="kit-works">{list.map((one) => <li key={one.id}><button type="button" className="kit-work-name" onClick={() => take(one.questions)}><b>{one.name}</b><small>{w("count", { n: one.questions.length })}</small></button></li>)}</ul></>;
  const needle = search.toLocaleLowerCase(lang).trim();
  const bank = found?.bank.filter((q) => `${q.text} ${q.subject ?? ""}`.toLocaleLowerCase(lang).includes(needle)) ?? [];
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}><PiListChecksBold aria-hidden="true" />{w("from")}</button>
      {open && (
        <Modal title={w("from")} onClose={close}>
          <div className="su-take">
          <p className="tool-hint">{w("fromHint")}</p>
          <Toggle label={w("instead")} value={instead} onChange={setInstead} />
          {found && !found.quizzes.length && !found.bank.length && !found.sets.length && <p className="kit-empty">{w("nothing")}</p>}
          {shelf("quizzes", found?.quizzes)}
          {shelf("sets", found?.sets)}
          {found?.bank.length > 0 && (
            <>
              <h3 className="su-sub">{w("bank")}</h3>
              <TextField label={w("search")} value={search} onChange={setSearch} />
              <ul className="kit-works su-pick">{bank.slice(0, 100).map((q) => {
                const on = chosen.includes(q.id);
                return <li key={q.id}><button type="button" className="kit-work-name" role="checkbox" aria-checked={on} onClick={() => setChosen(on ? chosen.filter((id) => id !== q.id) : [...chosen, q.id])}><i>{on && <PiCheckBold aria-hidden="true" />}</i><b>{q.text || w(`type.${q.type}`)}</b><small>{w(`type.${q.type}`)}{q.subject ? ` · ${q.subject}` : ""}</small></button></li>;
              })}</ul>
              <div className="adm-dialog-foot"><button type="button" className="primary-button" disabled={!chosen.length} onClick={() => take(found.bank.filter((q) => chosen.includes(q.id)))}>{w("take", { n: chosen.length })}</button></div>
            </>
          )}
          </div>
        </Modal>
      )}
    </>
  );
}

// The students of the class list, as the other tools of the board know them. The list's own
// module talks to the account; it is fetched only when somebody asks for the names.
export function ClassButton({ onNames }) {
  const w = usePartWords();
  const take = async () => {
    const { parseNames, splitStudent } = await import("../../hooks/useClassList");
    let text = "";
    try {
      text = localStorage.getItem("ftt-names") ?? "";
    } catch {
      // Blocked storage: no list.
    }
    const names = parseNames(text).map((line) => splitStudent(line).name);
    if (names.length) onNames(names);
    else toast.error(w("noClass"));
  };
  return <button type="button" className="chip" onClick={take}><PiUsersThreeBold aria-hidden="true" />{w("fromClass")}</button>;
}

// A row of icon and words for what an answer was: never by colour alone.
export function Verdict({ share, w }) {
  if (share === null || share === undefined) return null;
  const kind = share >= 1 ? "correct" : share > 0 ? "partly" : "wrong";
  return <p className="su-verdict" data-kind={kind} role="status">{w(kind)}</p>;
}
