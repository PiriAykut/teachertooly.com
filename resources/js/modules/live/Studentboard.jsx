/* eslint-disable react-refresh/only-export-components */
import { Stage, TextField } from "../kit/ui";
import useTool from "../kit/useTool";
import useLive, { cleanDrawing, cleanLive, liveControls, liveQuiet, liveReduce, liveStart } from "./core";
import { Drawing, forStage, JoinCard, LivePanel } from "./parts";
import { liveWords } from "./words";
import { pick } from "../../words";

const words = {
  ...liveWords,
  task: ["Görev", "Task"], exampleTask: ["Bir üçgen çizip açılarını işaretleyin.", "Draw a triangle and mark its angles."], names: ["Adları Göster", "Show Names"], newTask: ["Yeni Görev", "New Task"], newAsk: ["Öğrenci tahtaları boşaltılıp yeni görev başlasın mı?", "Clear the student boards and start a new task?"],
  back: ["Zemin", "Background"], plain: ["Düz", "Plain"], grid: ["Kareli", "Grid"], lines: ["Çizgili", "Lines"], drawing: ["Öğrenci çizimi {n}", "Student drawing {n}"], of: ["{name} adlı öğrencinin çizimi", "Drawing by {name}"], none: ["Gösterileni Kaldır", "Clear Shown"],
  grids: ["Gelen Çizimler", "Drawings"], pick: ["Sınıfa göstermek için çizime dokunun (en çok 4).", "Tap a drawing to show it to the class (up to 4)."], empty: ["Öğrenciler çizip gönderdikçe seçtikleriniz burada görünür.", "The drawings you pick appear here."], came: ["{n} çizim geldi", "{n} drawings in"],
};
const BACKS = ["plain", "grid", "lines"];
const picks = (list) => (Array.isArray(list) ? list.slice(0, 4).map((one) => ({ person: Number(one?.person) || 0, name: String(one?.name ?? "").slice(0, 40), drawing: cleanDrawing(one?.drawing) })).filter((one) => one.drawing) : []);

export const def = {
  id: "studentboard",
  words,
  secret: true,
  quiet: [...liveQuiet, "pick"],
  initial: (lang) => ({ ...liveStart, locked: false, task: pick(words.exampleTask, lang), back: "plain", approve: false, names: false, round: 1, shown: [] }),
  check: (s) => ({ ...cleanLive(s), locked: s.locked === true, task: String(s.task ?? "").slice(0, 300), back: BACKS.includes(s.back) ? s.back : "plain", approve: s.approve === true, names: s.names === true, round: Number.isInteger(s.round) && s.round > 0 ? s.round : 1, shown: picks(s.shown) }),
  // Whose drawing it is stays with the teacher unless names are shown.
  view: (s) => ({ ...s, shown: s.names ? s.shown : s.shown.map((one) => ({ ...one, person: 0, name: "" })) }),
  reduce(s, action, value) {
    const live = liveReduce(s, action, value);
    if (live) return action === "start" && live !== s ? { ...live, shown: [] } : live;
    switch (action) {
      case "task": return { ...s, task: String(value).slice(0, 300) };
      case "back": return BACKS.includes(value) ? { ...s, back: value } : s;
      case "approve": return s.on ? s : { ...s, approve: value === true };
      case "names": return { ...s, names: value === true };
      case "pick": {
        const [one] = picks([value]);
        if (!one) return s;
        return { ...s, shown: s.shown.some((old) => old.person === one.person) ? s.shown.filter((old) => old.person !== one.person) : [...s.shown, one].slice(-4) };
      }
      case "none": return s.shown.length ? { ...s, shown: [] } : s;
      case "newTask": return { ...s, round: s.round + 1, shown: [], live: s.live && { ...s.live, n: 0 } };
      default: return s;
    }
  },
  controls: (s, w) => [
    ...liveControls(s, w),
    !s.on && { id: "approve", type: "toggle", label: w("approve"), value: s.approve },
    { id: "names", type: "toggle", label: w("names"), value: s.names },
    { id: "back", type: "choice", label: w("back"), value: s.back, options: BACKS.map((id) => ({ id, label: w(id) })) },
    s.shown.length > 0 && { id: "none", type: "button", label: w("none") },
    s.on && { id: "newTask", type: "button", label: w("newTask"), confirm: w("newAsk") },
  ],
};

export default function Studentboard() {
  const tool = useTool(def);
  const { state: s, act, w, watching } = tool;
  const round = `d${s.round}`;
  const live = useLive(tool, { settings: { approve: s.approve }, screen: { view: { t: "draw", task: s.task, back: s.back }, round, max: 30 } });
  // Everybody's newest; the drawings themselves stay in this page's memory.
  const newest = new Map(live.answers.filter((one) => one.round === round).map((one) => [one.person, one.value]));
  const drawings = live.people.filter((one) => cleanDrawing(newest.get(one.id))).map((one) => ({ person: one.id, name: one.name, drawing: newest.get(one.id) }));
  return (
    <Stage tool={forStage(tool)} title={s.task} controls={false} aside={!watching && (
      <>
        <LivePanel tool={tool} live={live} only={["start", "stop", "lock", "approve", "names", "back", "none", "newTask"]} />
        <TextField label={w("task")} value={s.task} max={300} onChange={(value) => act("task", value)} />
        {drawings.length > 0 && <><h3 className="lv-sub">{w("came", { n: drawings.length })}</h3><p className="tool-hint">{w("pick")}</p>
          <div className="lv-grid" role="group" aria-label={w("grids")}>{drawings.map((one) => (
            <button key={one.person} type="button" aria-pressed={s.shown.some((old) => old.person === one.person)} onClick={() => act("pick", one)}><Drawing value={one.drawing} back={s.back} label={w("of", { name: one.name })} />{one.name}</button>))}</div></>}
      </>
    )}>
      <h2 className="kit-big">{s.task}</h2>
      <JoinCard s={s} w={w} watching={tool.watching} small={s.shown.length > 0} />
      {s.shown.length ? <div className="lv-shown">{s.shown.map((one, n) => <figure key={n}><Drawing value={one.drawing} back={s.back} label={w("drawing", { n: n + 1 })} />{s.names && one.name && <figcaption>{one.name}</figcaption>}</figure>)}</div> : <p className="kit-empty">{w("empty")}</p>}
    </Stage>
  );
}
