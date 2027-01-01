/* eslint-disable react-refresh/only-export-components */
import {
  PiArrowsClockwiseBold, PiBackpackDuotone, PiBooksDuotone, PiBroomDuotone, PiCalendarDotsDuotone, PiChalkboardDuotone, PiCheckBold, PiDoorOpenDuotone, PiDropDuotone, PiFishDuotone, PiFootprintsDuotone, PiHandWavingDuotone,
  PiLightbulbDuotone, PiListBold, PiMonitorDuotone, PiPaperPlaneTiltDuotone, PiPencilSimpleBold, PiPlantDuotone, PiRecycleDuotone, PiShuffleBold, PiSkipBackBold, PiStarDuotone, PiUserSwitchBold,
} from "react-icons/pi";
import { Rows, Stage, Step } from "../kit/ui";
import useTool from "../kit/useTool";
import { cleanNames, exampleNames, hues, isWhole, jobsFor, mixed, newId, slotsOf, soundNames, standIn, text } from "./logic";
import { namesFold, useClassNames, useFolds } from "./parts";

const words = {
  title: ["Sınıf Görevleri", "Classroom Jobs"], turn: ["{n}. Dönem", "Turn {n}"], next: ["Görevleri Döndür", "Rotate Jobs"], prev: ["Önceki Dönem", "Previous Turn"], shuffle: ["Sırayı Karıştır", "Shuffle The Order"],
  done: ["Yapıldı: {j} – {c}", "Done: {j} – {c}"], swap: ["{c} yerine başkasını seç", "Choose someone else instead of {c}"], progress: ["{a} / {b} görev tamam", "{a} of {b} jobs done"],
  edit: ["Görevleri Düzenle", "Edit Jobs"], names: ["Sınıf Listesi", "Class List"], job: ["Görev Adı", "Job Name"], icon: ["Simge", "Picture"], count: ["Kişi", "Children"], add: ["Görev Ekle", "Add Job"], nobody: ["Liste Boş", "No One Yet"], noJobs: ["Henüz görev yok. Aşağıdan görev ekleyin.", "No jobs yet. Add some below."],
  few: ["Görev sayısı öğrenciden fazla; bazı öğrencilere iki görev düşüyor.", "There are more jobs than children, so some children have two."],
  broom: ["Süpürge", "Broom"], board: ["Tahta", "Board"], line: ["Ayak İzi", "Footprints"], plant: ["Bitki", "Plant"], books: ["Kitap", "Books"], paper: ["Dağıtım", "Hand Out"], door: ["Kapı", "Door"], light: ["Işık", "Light"], recycle: ["Geri Dönüşüm", "Recycling"],
  calendar: ["Takvim", "Calendar"], water: ["Su", "Water"], screen: ["Bilgisayar", "Computer"], pet: ["Balık", "Fish"], greet: ["Karşılama", "Greeting"], bag: ["Çanta", "Bag"], star: ["Yıldız", "Star"],
};
const icons = { broom: PiBroomDuotone, board: PiChalkboardDuotone, line: PiFootprintsDuotone, plant: PiPlantDuotone, books: PiBooksDuotone, paper: PiPaperPlaneTiltDuotone, door: PiDoorOpenDuotone, light: PiLightbulbDuotone, recycle: PiRecycleDuotone, calendar: PiCalendarDotsDuotone, water: PiDropDuotone, screen: PiMonitorDuotone, pet: PiFishDuotone, greet: PiHandWavingDuotone, bag: PiBackpackDuotone, star: PiStarDuotone };
const kinds = Object.keys(icons);
const MOST = 12;
const SLOTS = 24;
const job = (name, icon, count = 1) => ({ id: newId(), name, icon, count });
const good = (one) => typeof one.id === "string" && one.id && typeof one.name === "string" && one.name.length <= 50 && kinds.includes(one.icon) && isWhole(one.count, 1, 4);
const room = (jobs) => slotsOf(jobs).length <= SLOTS;
const plain = (map, test) => map && typeof map === "object" && !Array.isArray(map) && Object.keys(map).length <= 60 && Object.values(map).every(test);

export const def = {
  id: "classjobs",
  words,
  initial: (lang) => ({
    jobs: lang === "tr" ? [job("Tahta Görevlisi", "board"), job("Sıra Başı", "line"), job("Çiçek Sulama", "plant"), job("Kitaplık Görevlisi", "books"), job("Dağıtım Ekibi", "paper", 2), job("Temizlik Ekibi", "broom", 2)]
      : [job("Board Cleaner", "board"), job("Line Leader", "line"), job("Plant Helper", "plant"), job("Librarian", "books"), job("Paper Helpers", "paper", 2), job("Tidy-Up Team", "broom", 2)],
    names: exampleNames(lang), turn: 0, done: [], swaps: {},
  }),
  check: (s) => (Array.isArray(s.jobs) && s.jobs.length <= MOST && s.jobs.every(good) && room(s.jobs) && soundNames(s.names) && isWhole(s.turn, 0, 9999) && Array.isArray(s.done) && s.done.length <= SLOTS && s.done.every((id) => typeof id === "string")
    && plain(s.swaps, (n) => isWhole(n, 0, 99)) ? s : null),
  reduce(s, action, value) {
    const [kind, at] = action.split(":");
    const slots = slotsOf(s.jobs);
    if (kind === "done" && slots[at]) {
      const { id } = slots[at];
      return { ...s, done: s.done.includes(id) ? s.done.filter((one) => one !== id) : [...s.done, id] };
    }
    if (kind === "swap" && slots[at] && s.names.length) {
      const taken = jobsFor(s.names, slots, s.turn, s.swaps);
      const who = standIn(taken, taken[at], s.names.length);
      return who === null ? s : { ...s, swaps: { ...s.swaps, [slots[at].id]: who } };
    }
    const fresh = { done: [], swaps: {} };
    switch (action) {
      case "next": return s.turn >= 9999 ? s : { ...s, ...fresh, turn: s.turn + 1 };
      case "prev": return s.turn ? { ...s, ...fresh, turn: s.turn - 1 } : s;
      case "shuffle": return { ...s, ...fresh, names: mixed(s.names) };
      case "names": {
        const names = cleanNames(value);
        // The same class in the order it was shuffled into stays as it is.
        return !names.length || [...names].sort().join("\n") === [...s.names].sort().join("\n") ? s : { ...s, ...fresh, names };
      }
      case "jobs": {
        if (!Array.isArray(value) || value.length > MOST) return s;
        const jobs = value.map((one) => ({ ...one, name: text(one.name, 50) }));
        if (!jobs.every(good) || !room(jobs)) return s;
        const ids = slotsOf(jobs).map((one) => one.id);
        return { ...s, jobs, done: s.done.filter((id) => ids.includes(id)), swaps: Object.fromEntries(Object.entries(s.swaps).filter(([id]) => ids.includes(id))) };
      }
      default: return s;
    }
  },
  controls: (s, w) => {
    const slots = slotsOf(s.jobs);
    const who = jobsFor(s.names, slots, s.turn, s.swaps);
    return [
      { id: "next", type: "button", label: w("next"), icon: PiArrowsClockwiseBold, main: true },
      { id: "prev", type: "button", label: w("prev"), icon: PiSkipBackBold, disabled: !s.turn },
      { id: "shuffle", type: "button", label: w("shuffle"), icon: PiShuffleBold, disabled: s.names.length < 2 },
      ...slots.map((slot, n) => ({ id: `done:${n}`, type: "button", label: w("done", { j: slot.job.name, c: s.names[who[n]] ?? "–" }) })),
    ];
  },
};

export default function Classjobs() {
  const tool = useTool(def);
  const { state: s, act, w, watching } = tool;
  useClassNames(tool);
  const slots = slotsOf(s.jobs);
  const who = jobsFor(s.names, slots, s.turn, s.swaps);
  const done = slots.filter((slot) => s.done.includes(slot.id)).length;
  const folds = useFolds([
    { id: "edit", label: w("edit"), Icon: PiPencilSimpleBold, body: () => (
      <div className="kit-card cb-fold">
        <Rows items={s.jobs} max={MOST} addLabel={w("add")} make={() => job("", kinds.find((id) => !s.jobs.some((one) => one.icon === id)) ?? "star")} onChange={(jobs) => act("jobs", jobs)}
          render={(one, put) => (
            <div className="kit-row cb-tight">
              <input className="tool-input cb-short" value={one.name} maxLength={50} placeholder={w("job")} aria-label={w("job")} onChange={(event) => put({ ...one, name: event.target.value })} />
              <select className="tool-input" value={one.icon} aria-label={w("icon")} onChange={(event) => put({ ...one, icon: event.target.value })}>{kinds.map((id) => <option key={id} value={id}>{w(id)}</option>)}</select>
              <Step label={w("count")} value={one.count} min={1} max={4} onChange={(count) => put({ ...one, count })} />
            </div>
          )} />
      </div>
    ) },
    namesFold(w("names")),
  ]);
  return (
    <Stage tool={tool} title={w("title")} controls={slots.map((_, n) => `done:${n}`)} extra={folds.buttons} aside={folds.body}>
      <div className="cb-head"><h3>{w("title")}</h3><span>{w("turn", { n: s.turn + 1 })}</span></div>
      {!slots.length && <p className="kit-empty"><PiListBold aria-hidden="true" /> {w("noJobs")}</p>}
      <ul className="cb-jobs">
        {s.jobs.map((one, at) => {
          const Icon = icons[one.icon];
          const hue = hues[at % hues.length];
          return (
            <li key={one.id} style={{ "--c": hue.color, "--s": hue.soft, "--i": hue.ink }}>
              <span className="cb-job-icon"><Icon aria-hidden="true" /></span>
              <div>
                <span>{one.name}</span>
                {slots.map((slot, n) => slot.job.id === one.id && (
                  <div key={slot.id} className="cb-job-child" data-done={s.done.includes(slot.id) || undefined}>
                    <b key={`${s.turn}-${who[n]}`}>{s.names[who[n]] ?? w("nobody")}</b>
                    {!watching && who[n] !== null && <button type="button" className="icon-button" aria-label={w("swap", { c: s.names[who[n]] })} title={w("swap", { c: s.names[who[n]] })} onClick={() => act(`swap:${n}`)}><PiUserSwitchBold aria-hidden="true" /></button>}
                    <button type="button" className="cb-tick" role="checkbox" aria-checked={s.done.includes(slot.id)} disabled={watching} aria-label={w("done", { j: one.name, c: s.names[who[n]] ?? "–" })} onClick={() => act(`done:${n}`)}><PiCheckBold aria-hidden="true" /></button>
                  </div>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
      {slots.length > 0 && <div className="cb-progress"><i><b style={{ width: `${(done / slots.length) * 100}%` }} /></i><span>{w("progress", { a: done, b: slots.length })}</span></div>}
      {slots.length > s.names.length && s.names.length > 0 && <p className="tool-hint">{w("few")}</p>}
    </Stage>
  );
}
