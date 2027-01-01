/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { PiChalkboardTeacherDuotone, PiEarDuotone, PiMicrophoneBold, PiPauseBold, PiPlayBold, PiSpeakerSlashDuotone, PiStopBold, PiTrafficSignalBold, PiUserDuotone, PiUsersDuotone, PiUsersThreeDuotone } from "react-icons/pi";
import { serverNow } from "../../pair";
import { playEffect } from "../../utils/sounds";
import { sendToBoard, Stage, TextField } from "../kit/ui";
import useTool from "../kit/useTool";
import { clock, isWhole, moment, text } from "./logic";
import { useMoment, useSeconds } from "./parts";

const words = {
  mode: ["Çalışma Biçimi", "How We Work"],
  silent: ["Sessiz Çalışma", "Silent Work"], whisper: ["Fısıltıyla", "Whisper"], alone: ["Bireysel Çalışma", "On Your Own"], pair: ["Eşli Çalışma", "With A Partner"], group: ["Grup Çalışması", "Group Work"], listen: ["Öğretmeni Dinle", "Listen To The Teacher"],
  "silent.s": ["Sessiz", "Silent"], "whisper.s": ["Fısıltı", "Whisper"], "alone.s": ["Bireysel", "Alone"], "pair.s": ["Eşli", "Partner"], "group.s": ["Grup", "Group"], "listen.s": ["Dinleme", "Listen"],
  "silent.a": ["Kimse konuşmuyor. Soru için el kaldırılır.", "Nobody talks. Raise your hand with a question."],
  "whisper.a": ["Yalnızca yanındaki duyacak kadar alçak sesle.", "So softly that only your neighbour hears it."],
  "alone.a": ["Herkes kendi işini yapar, yardım gerekirse fısıldar.", "Do your own work. Whisper if you need help."],
  "pair.a": ["Sırayla konuşun, eşinizi dinleyin.", "Take turns to talk and listen to your partner."],
  "group.a": ["Herkesin bir görevi var. Sesiniz grubunuzda kalsın.", "Everyone has a job. Keep your voices in your group."],
  "listen.a": ["Kalemler masada, gözler öğretmende.", "Pencils down, eyes on the teacher."],
  level: ["Ses Düzeyi", "Voice Level"], "level.0": ["Konuşma Yok", "No Talking"], "level.1": ["Fısıltı", "Whisper"], "level.2": ["Alçak Ses", "Quiet Voice"], "level.3": ["Konuşma Sesi", "Talking Voice"],
  light: ["Trafik Işığı", "Traffic Light"], task: ["Görev", "Task"], taskHint: ["Örn. Sayfa 24, 1–5. sorular", "E.g. Page 24, questions 1–5"],
  minutes: ["Süre (Dk.)", "Time (Min.)"], start: ["Süreyi Başlat", "Start Time"], pause: ["Duraklat", "Pause"], go: ["Sürdür", "Carry On"], stop: ["Süreyi Kaldır", "Clear Time"], left: ["Kalan Süre", "Time Left"], over: ["Süre Doldu", "Time Is Up"],
  noise: ["Gürültü Ölçeri Aç", "Open Noise Meter"], lamp: ["Trafik Işığını Aç", "Open Traffic Light"],
};
const kinds = {
  silent: { Icon: PiSpeakerSlashDuotone, level: 0, light: "red", color: "#1e3a8a", soft: "#dbeafe" },
  whisper: { Icon: PiEarDuotone, level: 1, light: "amber", color: "#6d28d9", soft: "#ede9fe" },
  alone: { Icon: PiUserDuotone, level: 1, light: "amber", color: "#0f766e", soft: "#ccfbf1" },
  pair: { Icon: PiUsersDuotone, level: 2, light: "green", color: "#15803d", soft: "#dcfce7" },
  group: { Icon: PiUsersThreeDuotone, level: 3, light: "green", color: "#b45309", soft: "#fef3c7" },
  listen: { Icon: PiChalkboardTeacherDuotone, level: 0, light: "red", color: "#be123c", soft: "#ffe4e6" },
};
const ids = Object.keys(kinds);

export const def = {
  id: "workmode",
  words,
  initial: () => ({ mode: "pair", light: false, task: "", minutes: 10, ends: null, left: null }),
  check: (s) => (ids.includes(s.mode) && typeof s.light === "boolean" && typeof s.task === "string" && s.task.length <= 160 && isWhole(s.minutes, 1, 90) && moment(s.ends) && (s.left === null || (Number.isFinite(s.left) && s.left >= 0)) ? s : null),
  reduce(s, action, value) {
    switch (action) {
      case "mode": return value === s.mode || !ids.includes(value) ? s : { ...s, mode: value };
      case "light": return { ...s, light: Boolean(value) };
      case "task": return { ...s, task: text(value, 160) };
      case "minutes": return isWhole(value, 1, 90) ? { ...s, minutes: value } : s;
      case "start": return { ...s, ends: serverNow() + (s.left ?? s.minutes * 60000), left: null };
      case "pause": return s.ends === null ? s : { ...s, ends: null, left: Math.max(0, s.ends - serverNow()) };
      case "stop": return s.ends === null && s.left === null ? s : { ...s, ends: null, left: null };
      default: return s;
    }
  },
  controls: (s, w) => [
    { id: "mode", type: "choice", label: w("mode"), value: s.mode, options: ids.map((id) => ({ id, label: w(`${id}.s`) })) },
    { id: "minutes", type: "step", label: w("minutes"), value: s.minutes, min: 1, max: 90 },
    s.ends !== null && s.ends > serverNow() ? { id: "pause", type: "button", label: w("pause"), icon: PiPauseBold, main: true }
      : { id: "start", type: "button", label: w(s.left === null ? "start" : "go"), icon: PiPlayBold, main: true },
    (s.ends !== null || s.left !== null) && { id: "stop", type: "button", label: w("stop"), icon: PiStopBold },
    { id: "light", type: "toggle", label: w("light"), value: s.light },
  ],
};

function Lamps({ on, label }) {
  return (
    <span className="cb-lamps" role="img" aria-label={label}>
      {["red", "amber", "green"].map((id) => <i key={id} data-lamp={id} data-on={id === on || undefined} />)}
    </span>
  );
}

export default function Workmode() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const { Icon, level, light, color, soft } = kinds[s.mode];
  const now = serverNow();
  const running = s.ends !== null && s.ends > now;
  useSeconds(running);
  useMoment(s.ends, () => playEffect("bell"));
  const left = s.ends !== null ? Math.max(0, s.ends - now) : s.left;
  return (
    <Stage tool={tool} title={w(s.mode)}
      aside={<div className="kit-controls"><TextField label={w("task")} value={s.task} max={160} placeholder={w("taskHint")} onChange={(next) => act("task", next)} /></div>}
      extra={<>
        <button type="button" className="chip" onClick={() => sendToBoard({ tool: "volumemeter" })}><PiMicrophoneBold aria-hidden="true" />{w("noise")}</button>
        <button type="button" className="chip" onClick={() => sendToBoard({ tool: "traffic" })}><PiTrafficSignalBold aria-hidden="true" />{w("lamp")}</button>
      </>}>
      <section className="cb-mode" style={{ "--c": color, "--s": soft }}>
        <div className="cb-mode-top">
          <span key={s.mode} className="cb-mode-icon"><Icon aria-hidden="true" /></span>
          {s.light && <Lamps on={light} label={`${w("light")}: ${w(`level.${level}`)}`} />}
        </div>
        <h3 aria-live="polite">{w(s.mode)}</h3>
        <p>{w(`${s.mode}.a`)}</p>
        {s.task.trim() && <p className="cb-mode-task">{s.task}</p>}
        <div className="cb-level" role="img" aria-label={`${w("level")}: ${w(`level.${level}`)}`}>
          <span>{[1, 2, 3].map((n) => <i key={n} data-on={n <= level || undefined} />)}</span>
          <b>{w(`level.${level}`)}</b>
        </div>
      </section>
      {left !== null && (
        <div className="cb-time" role="timer" data-over={left === 0 || undefined}>
          <span>{left === 0 ? w("over") : w("left")}</span>
          <b>{clock(left / 1000)}</b>
          <i style={{ width: `${Math.min(100, (left / (s.minutes * 60000)) * 100)}%`, background: color }} />
        </div>
      )}
    </Stage>
  );
}
