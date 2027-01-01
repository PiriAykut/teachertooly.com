/* eslint-disable react-refresh/only-export-components */
import { useEffect, useRef } from "react";
import { PiArrowRightBold, PiArrowsClockwiseDuotone, PiCheckCircleDuotone, PiMapPinBold, PiPauseBold, PiPlayBold, PiShuffleBold, PiSkipBackBold, PiSkipForwardBold, PiUsersBold } from "react-icons/pi";
import useClassList, { parseNames } from "../../hooks/useClassList";
import { serverNow } from "../../pair";
import { playEffect } from "../../utils/sounds";
import { Rows, Stage } from "../kit/ui";
import useTool from "../kit/useTool";
import { advance, cleanNames, clock, deal, freeHue, hueOf, hues, isWhole, moment, newId, roundsOf, stationOf, text } from "./logic";
import { namesFold, useFolds, useSeconds } from "./parts";

const words = {
  station: ["İstasyon", "Station"], stationN: ["{n}. İstasyon", "Station {n}"], groupN: ["{n}. Grup", "Group {n}"], round: ["{a}. Tur / {b}", "Round {a} Of {b}"],
  ready: ["Hazır", "Ready"], work: ["Çalışma Zamanı", "Work Time"], move: ["Yer Değiştirin!", "Time To Move!"], done: ["Rotasyon Tamamlandı", "All Stations Done"], paused: ["Duraklatıldı", "Paused"],
  start: ["Başlat", "Start"], pause: ["Duraklat", "Pause"], go: ["Sürdür", "Carry On"], again: ["Baştan Başlat", "Start Again"], next: ["Sonraki Tur", "Next Round"], prev: ["Önceki Tur", "Previous Round"],
  minutes: ["Çalışma (Dk.)", "Work (Min.)"], seconds: ["Geçiş (Sn.)", "Moving (Sec.)"], auto: ["Kendiliğinden Geçsin", "Move On By Itself"], sound: ["Sesli Uyarı", "Sound"], restart: ["Başa Dön", "Back To Start"], restartAsk: ["Rotasyon ilk tura dönsün mü?", "Put the rotation back to the first round?"],
  free: ["Boş", "Free"], then: ["Sonra: {g}", "Next: {g}"], editStations: ["İstasyonlar", "Stations"], editGroups: ["Gruplar", "Groups"], names: ["Sınıf Listesi", "Class List"], name: ["Ad", "Name"], task: ["Ne Yapılacak?", "What To Do?"],
  addStation: ["İstasyon Ekle", "Add Station"], addGroup: ["Grup Ekle", "Add Group"], deal: ["Sınıfı Gruplara Dağıt", "Share The Class Out"], members: ["Öğrenciler (Virgülle)", "Children (With Commas)"], wait: ["İstasyon bekleyen: {g}", "Waiting for a station: {g}"],
};
const MOST = 8;
const station = (name = "", task = "") => ({ id: newId(), name, task });
const group = (used, name) => ({ id: newId(), name, color: freeHue(used).id, members: [] });
const initial = (lang) => {
  const tr = lang === "tr";
  const groups = [];
  while (groups.length < 4) groups.push(group(groups.map((one) => one.color), words.groupN[tr ? 0 : 1].replace("{n}", groups.length + 1)));
  const list = tr ? [["Okuma Köşesi", "Kitabından 5 sayfa oku."], ["Öğretmenle Çalışma", "Defterini getir."], ["Oyun Masası", "Çarpım kartlarını eşleştir."], ["Yazı Atölyesi", "Hikâyene bir paragraf ekle."]]
    : [["Reading Corner", "Read 5 pages of your book."], ["Teacher Table", "Bring your notebook."], ["Game Table", "Match the times-table cards."], ["Writing Desk", "Add a paragraph to your story."]];
  return { stations: list.map(([name, task]) => station(name, task)), groups, round: 0, phase: "ready", ends: null, left: null, minutes: 10, move: 30, auto: true, sound: true };
};
const named = (one, max) => typeof one.id === "string" && one.id && typeof one.name === "string" && one.name.length <= max;
const goodStation = (one) => named(one, 50) && typeof one.task === "string" && one.task.length <= 160;
const goodGroup = (one) => named(one, 40) && hues.some((hue) => hue.id === one.color) && Array.isArray(one.members) && one.members.length <= 60 && one.members.every((name) => typeof name === "string" && name.length <= 60);
const length = (s) => (s.phase === "move" ? s.move * 1000 : s.minutes * 60000);

export const def = {
  id: "stations",
  words,
  initial,
  quiet: ["tick"],
  check: (s) => (Array.isArray(s.stations) && s.stations.length >= 2 && s.stations.length <= MOST && s.stations.every(goodStation) && Array.isArray(s.groups) && s.groups.length >= 1 && s.groups.length <= MOST && s.groups.every(goodGroup)
    && isWhole(s.round, 0, MOST - 1) && ["ready", "work", "move", "done"].includes(s.phase) && moment(s.ends) && (s.left === null || (Number.isFinite(s.left) && s.left >= 0))
    && isWhole(s.minutes, 1, 60) && isWhole(s.move, 0, 180) && typeof s.auto === "boolean" && typeof s.sound === "boolean" ? s : null),
  reduce(s, action, value) {
    const rounds = roundsOf(s.groups.length, s.stations.length);
    const to = (round) => ({ ...s, round, phase: "work", ends: s.ends === null ? null : serverNow() + s.minutes * 60000, left: s.ends === null ? s.minutes * 60000 : null });
    switch (action) {
      case "tick": return advance(s, serverNow());
      case "start": {
        if (s.ends !== null) return s;
        if (s.phase === "ready" || s.phase === "done") return { ...s, round: 0, phase: "work", ends: serverNow() + s.minutes * 60000, left: null };
        return { ...s, ends: serverNow() + (s.left ?? length(s)), left: null };
      }
      case "pause": return s.ends === null ? s : { ...s, ends: null, left: Math.max(0, s.ends - serverNow()) };
      case "next": return s.round >= rounds - 1 ? (s.phase === "done" ? s : { ...s, phase: "done", ends: null, left: null }) : to(s.round + 1);
      case "prev": return s.phase === "done" ? { ...s, phase: "work", left: s.minutes * 60000 } : s.round ? to(s.round - 1) : s;
      case "restart": return { ...s, round: 0, phase: "ready", ends: null, left: null };
      // A longer or shorter time counts from the next part on; before the start, at once.
      case "minutes": return isWhole(value, 1, 60) ? { ...s, minutes: value } : s;
      case "move": return isWhole(value, 0, 180) ? { ...s, move: value } : s;
      case "auto": return { ...s, auto: Boolean(value) };
      case "sound": return { ...s, sound: Boolean(value) };
      case "stations": {
        if (!Array.isArray(value) || value.length < 2 || value.length > MOST) return s;
        const stations = value.map((one) => ({ ...one, name: text(one.name, 50), task: text(one.task, 160) }));
        return stations.every(goodStation) ? { ...s, stations, round: Math.min(s.round, roundsOf(s.groups.length, stations.length) - 1) } : s;
      }
      case "groups": {
        if (!Array.isArray(value) || !value.length || value.length > MOST) return s;
        const groups = value.map((one) => ({ ...one, name: text(one.name, 40), members: cleanNames(one.members) }));
        return groups.every(goodGroup) ? { ...s, groups, round: Math.min(s.round, roundsOf(groups.length, s.stations.length) - 1) } : s;
      }
      default: return s;
    }
  },
  controls: (s, w) => [
    s.ends !== null ? { id: "pause", type: "button", label: w("pause"), icon: PiPauseBold, main: true }
      : { id: "start", type: "button", label: w(s.phase === "ready" ? "start" : s.phase === "done" ? "again" : "go"), icon: PiPlayBold, main: true },
    { id: "prev", type: "button", label: w("prev"), icon: PiSkipBackBold, disabled: s.phase !== "done" && !s.round },
    { id: "next", type: "button", label: w("next"), icon: PiSkipForwardBold, disabled: s.phase === "done" || s.phase === "ready" },
    { id: "minutes", type: "step", label: w("minutes"), value: s.minutes, min: 1, max: 60 },
    { id: "move", type: "step", label: w("seconds"), value: s.move, min: 0, max: 180, step: 10 },
    { id: "auto", type: "toggle", label: w("auto"), value: s.auto },
    { id: "sound", type: "toggle", label: w("sound"), value: s.sound },
    { id: "restart", type: "button", label: w("restart"), confirm: w("restartAsk"), disabled: s.phase === "ready" },
  ],
};

export default function Stations() {
  const tool = useTool(def);
  const { state: s, act, w, watching } = tool;
  const [list] = useClassList();
  const names = cleanNames(parseNames(list));
  useSeconds(s.ends !== null);
  const now = serverNow();
  const due = s.ends !== null && s.ends <= now;
  useEffect(() => {
    if (due && !watching) act("tick");
  }, [due, watching, act, s.ends]);
  // A sound when the rotation moves on by itself, not when a button did it.
  const was = useRef(s);
  useEffect(() => {
    const old = was.current;
    was.current = s;
    if (!s.sound || old.ends === null || old.ends > serverNow() || (old.phase === s.phase && old.round === s.round)) return;
    playEffect(s.phase === "move" ? "attention" : s.phase === "done" ? "fanfare" : "bell");
  }, [s]);

  const rounds = roundsOf(s.groups.length, s.stations.length);
  const left = s.ends !== null ? Math.max(0, s.ends - now) : s.left ?? length(s);
  // While the class moves, the cards already show who comes.
  const round = s.phase === "move" ? s.round + 1 : s.round;
  // With more groups than stations, some wait: places from the stations on are not real ones.
  const at = (place, when) => s.groups.find((_, g) => stationOf(g, when, rounds) === place) ?? null;
  const waiting = Array.from({ length: Math.max(0, rounds - s.stations.length) }, (_, n) => at(s.stations.length + n, round)).filter(Boolean);
  const phase = s.phase === "work" && s.ends === null ? "paused" : s.phase;
  const edit = (groups) => act("groups", groups);
  const folds = useFolds([
    { id: "stations", label: w("editStations"), Icon: PiMapPinBold, body: () => (
      <div className="kit-card cb-fold">
        <Rows items={s.stations} max={MOST} min={2} addLabel={w("addStation")} make={() => station(w("stationN", { n: s.stations.length + 1 }))} onChange={(stations) => act("stations", stations)}
          render={(one, put) => (
            <>
              <input className="tool-input" value={one.name} maxLength={50} placeholder={w("name")} aria-label={w("name")} onChange={(event) => put({ ...one, name: event.target.value })} />
              <input className="tool-input" value={one.task} maxLength={160} placeholder={w("task")} aria-label={w("task")} onChange={(event) => put({ ...one, task: event.target.value })} />
            </>
          )} />
      </div>
    ) },
    { id: "groups", label: w("editGroups"), Icon: PiUsersBold, body: () => (
      <div className="kit-card cb-fold">
        <Rows items={s.groups} max={MOST} min={1} addLabel={w("addGroup")} make={() => group(s.groups.map((one) => one.color), w("groupN", { n: s.groups.length + 1 }))} onChange={edit}
          render={(one, put) => (
            <div className="kit-row cb-tight">
              <span className="cb-dot" style={{ background: hueOf(one.color).color }} />
              <input className="tool-input cb-short" value={one.name} maxLength={40} placeholder={w("name")} aria-label={w("name")} onChange={(event) => put({ ...one, name: event.target.value })} />
              <input key={one.members.join()} className="tool-input cb-short" defaultValue={one.members.join(", ")} placeholder={w("members")} aria-label={w("members")} onBlur={(event) => put({ ...one, members: event.target.value.split(",") })} />
            </div>
          )} />
        <button type="button" className="chip kit-add" disabled={names.length < s.groups.length} onClick={() => { const dealt = deal(names, s.groups.length); edit(s.groups.map((one, n) => ({ ...one, members: dealt[n] }))); }}><PiShuffleBold aria-hidden="true" />{w("deal")}</button>
      </div>
    ) },
    namesFold(w("names")),
  ]);
  return (
    <Stage tool={tool} title={w("editStations")} extra={folds.buttons} aside={folds.body}>
      <div className="cb-clock" data-phase={phase} role="timer">
        <div><span>{w("round", { a: s.round + 1, b: rounds })}</span><h3 aria-live="polite">{s.phase === "move" && <PiArrowsClockwiseDuotone aria-hidden="true" />}{s.phase === "done" && <PiCheckCircleDuotone aria-hidden="true" />}{w(phase)}</h3></div>
        {s.phase !== "done" && <b>{clock(left / 1000)}</b>}
        <i style={{ width: `${s.phase === "done" ? 100 : Math.min(100, (left / length(s)) * 100)}%` }} />
      </div>
      <ol className="cb-stations">
        {s.stations.map((one, n) => {
          const here = at(n, round);
          const after = round + 1 < rounds && s.phase !== "done" ? at(n, round + 1) : null;
          const hue = here ? hueOf(here.color) : null;
          return (
            <li key={one.id} data-moving={s.phase === "move" || undefined} style={hue ? { "--c": hue.color, "--s": hue.soft } : { "--c": "#94a3b8", "--s": "#f1f5f9" }}>
              <div className="cb-station"><span>{n + 1}</span><div><b>{one.name || w("stationN", { n: n + 1 })}</b>{one.task && <p>{one.task}</p>}</div></div>
              <div key={`${round}-${here?.id}`} className="cb-station-group">
                <b>{here ? here.name : w("free")}</b>
                {here?.members.length > 0 && <small>{here.members.join(", ")}</small>}
              </div>
              {after && <p className="cb-station-next"><PiArrowRightBold aria-hidden="true" />{w("then", { g: after.name })}</p>}
            </li>
          );
        })}
      </ol>
      {waiting.length > 0 && <p className="kit-note">{w("wait", { g: waiting.map((one) => one.name).join(", ") })}</p>}
    </Stage>
  );
}
