/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./math.css";
import { useRef } from "react";
import { PiArrowsClockwiseBold, PiCheckBold, PiEyeBold, PiMoonStarsDuotone, PiSunDuotone } from "react-icons/pi";
import { Canvas, Handle, Stage } from "../kit/ui";
import useTool from "../kit/useTool";
import { between, digital, sayTime } from "./clockWords";
import { among, int, isInt, put, roll, shuffled } from "./mathCore";
import { useDeck } from "./mathParts";

const words = {
  mode: ["Çalışma", "Activity"], show: ["Saati Göster", "Show The Time"], read: ["Saati Oku", "Read The Clock"], set: ["Saati Ayarla", "Set The Clock"], elapsed: ["Geçen Süre", "Time Passed"],
  new: ["Yeni Soru", "New Question"], another: ["Başka Saat", "Another Time"], check: ["Kontrol Et", "Check"], answer: ["Cevabı Göster", "Show Answer"], guess: ["Cevap", "Answer"],
  digital: ["Dijital Saat", "Digital Clock"], spoken: ["Okunuşu", "In Words"], minutes: ["Dakika Sayıları", "Minute Numbers"], full: ["24 Saat", "24 Hours"], result: ["Süreyi Göster", "Show Duration"],
  numbers: ["Rakamlar", "Numerals"], arabic: ["1 2 3", "1 2 3"], roman: ["I II III", "I II III"], none: ["Yok", "None"],
  snap: ["Dakika Adımı", "Minute Step"], hour: ["Saat", "Hour"], minute: ["Dakika", "Minute"], start: ["Başlangıç", "Start"], end: ["Bitiş", "End"], hour2: ["Bitiş Saati", "End Hour"], minute2: ["Bitiş Dakikası", "End Minute"],
  face: ["Saat: {t}", "Clock: {t}"], faceHidden: ["Analog saat", "Analogue clock"], hourHand: ["Akrep", "Hour hand"], minuteHand: ["Yelkovan", "Minute hand"], day: ["Gündüz", "Daytime"], night: ["Gece", "Night"],
  lasts: ["{h} saat {m} dakika", "{h} h {m} min"], lastsH: ["{h} saat", "{h} h"], lastsM: ["{m} dakika", "{m} min"],
  askRead: ["Saat kaç?", "What time is it?"], askSet: ["Akrep ve yelkovanı çevirerek bu saati gösterin.", "Turn the hands to show this time."], askElapsed: ["İki saat arasında ne kadar zaman geçti?", "How much time has passed between the clocks?"],
  yes: ["Doğru!", "Right!"], noHour: ["Yelkovan doğru, akrebe bir daha bakın.", "The minute hand is right; look at the hour hand again."], noMinute: ["Akrep doğru saatte, yelkovana bir daha bakın.", "The hour is right; look at the minute hand again."], no: ["Henüz değil, iki kola da bir daha bakın.", "Not yet; look at both hands again."], itIs: ["Doğru cevap: {t}", "The right answer is {t}"],
  hint: ["Mavi yelkovan dakikayı, kırmızı akrep saati gösterir. Kolları sürükleyerek çevirin.", "The blue hand shows minutes, the red one hours. Drag the hands to turn them."],
};
const MODES = ["show", "read", "set", "elapsed"];
const SNAPS = [1, 5, 15, 30];
const DAY = 1440;
const some = (snap) => roll(0, 720 / snap - 1) * snap;
const initial = () => ({ mode: "show", time: 10 * 60 + 10, end: 12 * 60 + 25, target: 15 * 60 + 45, snap: 5, numbers: "arabic", minutes: true, digital: true, spoken: true, full: true, options: [], picked: -1, checked: "" });

function ask(s) {
  const base = { ...s, picked: -1, checked: "", options: [] };
  const from = 7 * 60;
  const day = () => from + some(s.snap);
  if (s.mode === "set") {
    let target = day();
    while ((target - s.time) % 720 === 0) target = day();
    return { ...base, target, digital: false, spoken: false };
  }
  if (s.mode === "read") {
    const time = day();
    const h = Math.floor(time / 60);
    const m = time % 60;
    // What is mixed up most: the next or last hour, and the two hands taken for each other.
    const near = [((h + 1) % 24) * 60 + m, ((h + 23) % 24) * 60 + m, (Math.round(m / 5) % 12) * 60 + (h % 12) * 5, h * 60 + ((m + 30) % 60), h * 60 + ((m + 10) % 60), h * 60 + ((m + 50) % 60)];
    const half = (v) => ((v % 720) + 720) % 720;
    const wrong = [];
    for (const v of near) if (half(v) !== half(time) && !wrong.some((o) => half(o) === half(v))) wrong.push(v);
    return { ...base, time, options: shuffled([time, ...shuffled(wrong.slice(0, 5)).slice(0, 3)]), digital: false, spoken: false };
  }
  if (s.mode === "elapsed") { const time = day(); return { ...base, time, end: (time + roll(1, 240 / s.snap) * s.snap) % DAY, digital: true, spoken: false }; }
  return { ...base, time: day() };
}

export const def = {
  id: "mathclock",
  words,
  initial,
  check: (s) => (MODES.includes(s.mode) && [s.time, s.end, s.target].every((t) => isInt(t, 0, DAY - 1)) && SNAPS.includes(s.snap) && ["arabic", "roman", "none"].includes(s.numbers) && Array.isArray(s.options) && s.options.length <= 4 && s.options.every((t) => isInt(t, 0, DAY - 1)) && (s.mode !== "read" || s.options.length > 1)
    && isInt(s.picked, -2, DAY - 1) && ["", "yes", "no", "noHour", "noMinute", "shown"].includes(s.checked) ? { ...s, ...Object.fromEntries(["minutes", "digital", "spoken", "full"].map((key) => [key, Boolean(s[key])])) } : null),
  reduce(s, action, value) {
    const turn = (key, to) => (s.mode === "read" || s[key] === to ? s : { ...s, [key]: ((to % DAY) + DAY) % DAY, checked: "" });
    switch (action) {
      case "mode": return MODES.includes(value) && value !== s.mode ? (value === "show" ? { ...s, mode: value, digital: true, spoken: true, checked: "", options: [], picked: -1 } : ask({ ...s, mode: value })) : s;
      case "new": return ask(s);
      case "time": case "end": return isInt(value, -DAY, 2 * DAY) ? turn(action, value) : s;
      case "hour": case "hour2": { const key = action === "hour" ? "time" : "end"; return turn(key, int(value, 0, 23, Math.floor(s[key] / 60)) * 60 + (s[key] % 60)); }
      case "minute": case "minute2": { const key = action === "minute" ? "time" : "end"; return turn(key, Math.floor(s[key] / 60) * 60 + int(value, 0, 59, s[key] % 60)); }
      case "snap": return put(s, { snap: among(value, SNAPS, s.snap) });
      case "numbers": return put(s, { numbers: among(value, ["arabic", "roman", "none"], s.numbers) });
      case "minutes": case "digital": case "spoken": case "full": return put(s, { [action]: Boolean(value) });
      case "guess": return s.mode === "read" && s.picked === -1 && s.options.includes(value) ? { ...s, picked: value } : s;
      case "answer":
        if (s.mode === "read") return s.picked === -1 ? { ...s, picked: -2 } : s;
        return s.mode === "set" ? { ...s, time: s.target, checked: "shown" } : s;
      case "check": {
        if (s.mode !== "set") return s;
        const hour = Math.floor((s.time % 720) / 60) === Math.floor((s.target % 720) / 60);
        const minute = s.time % 60 === s.target % 60;
        return put(s, { checked: hour && minute ? "yes" : minute ? "noHour" : hour ? "noMinute" : "no" });
      }
      default: return s;
    }
  },
  controls(s, w) {
    const step = (key, label, v, max, by) => ({ id: key, type: "step", label: w(label), value: v, min: 0, max, step: by });
    // A minute between the steps (17 with steps of 5) still has to be a value of the control.
    const minutes = (t) => (t % 60 % s.snap || s.snap > 30 ? 1 : s.snap);
    const top = (t) => 60 - minutes(t);
    return [
      s.mode === "set" && { id: "check", type: "button", label: w("check"), icon: PiCheckBold, main: true },
      { id: "new", type: "button", label: w(s.mode === "show" ? "another" : "new"), icon: PiArrowsClockwiseBold, main: s.mode !== "set" },
      (s.mode === "set" || s.mode === "read") && { id: "answer", type: "button", label: w("answer"), icon: PiEyeBold, disabled: s.mode === "read" && s.picked !== -1 },
      s.mode === "read" && { id: "guess", type: "choice", label: w("guess"), options: s.options.map((t) => ({ id: t, label: digital(t, false) })) },
      s.mode !== "read" && { id: "digital", type: "toggle", label: w("digital"), value: s.digital },
      { id: "spoken", type: "toggle", label: w(s.mode === "elapsed" ? "result" : "spoken"), value: s.spoken },
      { id: "mode", type: "choice", label: w("mode"), value: s.mode, options: MODES.map((id) => ({ id, label: w(id) })) },
      ...(s.mode === "show" || s.mode === "elapsed" ? [step("hour", "hour", Math.floor(s.time / 60), 23, 1), step("minute", "minute", s.time % 60, top(s.time), minutes(s.time))] : []),
      ...(s.mode === "elapsed" ? [step("hour2", "hour2", Math.floor(s.end / 60), 23, 1), step("minute2", "minute2", s.end % 60, top(s.end), minutes(s.end))] : []),
      { id: "minutes", type: "toggle", label: w("minutes"), value: s.minutes },
      { id: "full", type: "toggle", label: w("full"), value: s.full },
      { id: "numbers", type: "choice", label: w("numbers"), value: s.numbers, options: ["arabic", "roman", "none"].map((id) => ({ id, label: w(id) })) },
      { id: "snap", type: "choice", label: w("snap"), value: s.snap, options: SNAPS.map((n) => ({ id: n, label: String(n) })) },
    ].filter(Boolean);
  },
};

const ROMAN = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
const at = (part, r) => [170 + r * Math.sin(part * 2 * Math.PI), 170 - r * Math.cos(part * 2 * Math.PI)];
// Turned to the nearest way round: from 55 to 5 is ten minutes on, not fifty back.
const wrap = (delta, whole) => ((delta + whole * 1.5) % whole) - whole / 2;

function Face({ time, s, w, label, onTurn, arc }) {
  const held = useRef(null);
  const now = useRef(time);
  now.current = time;
  const m = time % 60;
  const minute = m / 60;
  const hour = (time % 720) / 720;
  const turn = (t) => { now.current = ((t % DAY) + DAY) % DAY; onTurn(now.current); };
  const onPoint = (kind, point) => {
    const [dx, dy] = [point.x - 170, point.y - 170];
    const r = Math.hypot(dx, dy);
    const part = (Math.atan2(dx, -dy) / (2 * Math.PI) + 1) % 1;
    if (kind === "down") {
      if (r > 166) return false;
      // The hand nearer to the finger; far out it is always the long one.
      const off = (to) => Math.abs(wrap(part - to, 1)) * r;
      held.current = r > 112 || off(minute) <= off(hour) ? "minute" : "hour";
      return true;
    }
    if (kind === "up" || r < 12) return undefined;
    const t = now.current;
    if (held.current === "minute") {
      const to = Math.round((part * 60) / s.snap) * s.snap;
      const delta = wrap(to - (t % 60), 60);
      if (delta) turn(t + delta);
    } else {
      const to = Math.round(part * 12 - (t % 60) / 60);
      const delta = wrap(to - Math.floor((t % 720) / 60), 12);
      if (delta) turn(t + delta * 60);
    }
    return undefined;
  };
  const hand = (part, length, width, color, key) => {
    const [x, y] = at(part, length);
    const shape = (
      <g>
        <line x1={170 - x} y1={170 - y} x2="0" y2="0" stroke="#fff" strokeWidth={width + 4} strokeLinecap="round" />
        <line x1={170 - x} y1={170 - y} x2="0" y2="0" stroke={color} strokeWidth={width} strokeLinecap="round" />
        <circle r={width * 0.95} fill={color} />
      </g>
    );
    const by = key === "minute" ? s.snap : 60;
    return onTurn ? <Handle x={x} y={y} label={`${w(`${key}Hand`)}`} onKey={(dx, dy) => turn(time + (dx || -dy) * by)}>{shape}</Handle> : <g transform={`translate(${x} ${y})`}>{shape}</g>;
  };
  return (
    <Canvas width={340} height={340} label={label} onPoint={onTurn ? onPoint : undefined} className="lab-clock">
      <circle cx="170" cy="170" r="164" fill="#fff" stroke="#1e293b" strokeWidth="7" />
      {arc}
      {Array.from({ length: 60 }, (_, n) => {
        const [x1, y1] = at(n / 60, 157);
        const [x2, y2] = at(n / 60, n % 5 ? 150 : 145);
        return <line key={n} x1={x1} y1={y1} x2={x2} y2={y2} stroke={n % 5 ? "#94a3b8" : "#1e293b"} strokeWidth={n % 5 ? 1.5 : 3.5} />;
      })}
      {hand(hour, 78, 11, "#dc2626", "hour")}
      {hand(minute, 124, 6.5, "rgb(var(--brand-600))", "minute")}
      <circle cx="170" cy="170" r="8" fill="#1e293b" />
      {Array.from({ length: 12 }, (_, n) => {
        const [x, y] = at(n / 12, s.minutes ? 104 : 120);
        const [mx, my] = at(n / 12, 133);
        return (
          <g key={n} className="lab-numeral">
            {s.numbers !== "none" && <text x={x} y={y + 10} fontSize={s.numbers === "roman" ? 23 : 29} textAnchor="middle">{s.numbers === "roman" ? ROMAN[n] : n || 12}</text>}
            {s.minutes && <text x={mx} y={my + 5} fontSize="13.5" textAnchor="middle" style={{ fill: "rgb(var(--brand-600))" }}>{n * 5}</text>}
          </g>
        );
      })}
    </Canvas>
  );
}

export default function Mathclock() {
  const tool = useTool(def);
  const { state: s, act, w, lang, watching } = tool;
  const deck = useDeck(tool, ["check", "new", "answer", "digital", "spoken", "mode"], ["guess"]);
  const Sky = s.time >= 360 && s.time < 1080 ? PiSunDuotone : PiMoonStarsDuotone;
  const show = (t) => digital(t, s.full);
  const lasting = between(s.time, s.end);
  const [h, m] = [Math.floor(lasting / 60), lasting % 60];
  const duration = w(h && m ? "lasts" : h ? "lastsH" : "lastsM", { h, m });
  const open = s.mode === "show" || s.mode === "elapsed" || s.checked === "yes" || s.checked === "shown" || (s.mode === "read" && s.picked !== -1);
  const turn = (key) => (watching || s.mode === "read" ? null : (t) => act(key, t));
  const name = (t) => (open && s.digital ? w("face", { t: show(t) }) : w("faceHidden"));
  // Counting on: to the full hour, whole hours, and what is left.
  const hops = [];
  if (s.mode === "elapsed" && s.spoken && lasting) {
    let t = s.time;
    let left = lasting;
    const hop = (by) => { if (by > 0) { t += by; left -= by; hops.push([by, t % DAY]); } };
    hop(Math.min(left, (60 - (t % 60)) % 60));
    hop(Math.floor(left / 60) * 60);
    hop(left);
  }
  const short = (by) => w(by % 60 ? "lastsM" : "lastsH", { h: by / 60, m: by });
  return (
    <Stage tool={tool} {...deck}>
      {s.mode === "read" && <p className="kit-note">{w("askRead")}</p>}
      {s.mode === "set" && <><p className="lab-lcd" dir="ltr">{digital(s.target, false)}</p><p className="kit-note">{w("askSet")}</p></>}
      {s.mode === "elapsed" && !s.spoken && <p className="kit-note">{w("askElapsed")}</p>}
      <div className="lab-clocks" dir="ltr" data-two={s.mode === "elapsed" || undefined}>
        {s.mode === "elapsed" ? [["time", "start"], ["end", "end"]].map(([key, label]) => (
          <figure key={key}><figcaption>{w(label)}{s.digital && <b>{show(s[key])}</b>}</figcaption><Face time={s[key]} s={s} w={w} label={`${w(label)}. ${name(s[key])}`} onTurn={turn(key)} /></figure>
        )) : <Face time={s.time} s={s} w={w} label={name(s.time)} onTurn={turn("time")} />}
      </div>
      {s.mode === "show" && (s.digital || s.spoken) && (
        <div className="lab-time">
          {s.digital && <p className="lab-lcd" dir="ltr">{s.full && <Sky role="img" aria-label={w(Sky === PiSunDuotone ? "day" : "night")} />}{show(s.time)}</p>}
          {s.spoken && <p className="lab-spoken">{sayTime(s.time, lang)}</p>}
        </div>
      )}
      {s.mode === "set" && s.spoken && <p className="lab-spoken">{sayTime(s.target, lang)}</p>}
      {s.mode === "set" && s.checked && s.checked !== "shown" && <p className={`kit-note ${s.checked === "yes" ? "kit-good" : "kit-bad"}`} role="status">{w(s.checked)}</p>}
      {s.mode === "elapsed" && s.spoken && (
        <div className="lab-explain"><b className="lab-solved">{duration}</b>{hops.length > 1 && <p className="lab-hops" dir="ltr"><b>{show(s.time)}</b>{hops.map(([by, t], n) => <span key={n}><i>+{short(by)}</i><b>{show(t)}</b></span>)}</p>}</div>
      )}
      {s.mode === "read" && (
        <>
          <div className="lab-options" dir="ltr">{s.options.map((t) => <button key={t} type="button" className="kit-tap" disabled={watching || s.picked !== -1} data-good={(s.picked !== -1 && t === s.time) || undefined} data-bad={(s.picked === t && t !== s.time) || undefined} onClick={() => act("guess", t)}>{digital(t, false)}</button>)}</div>
          {s.picked !== -1 && <p className={`kit-note ${s.picked === s.time ? "kit-good" : s.picked >= 0 ? "kit-bad" : ""}`} role="status">{s.picked === s.time ? w("yes") : w("itIs", { t: digital(s.time, false) })} {sayTime(s.time, lang)}.</p>}
          {s.spoken && s.picked === -1 && <p className="lab-spoken">{sayTime(s.time, lang)}</p>}
        </>
      )}
      {s.mode !== "read" && <p className="tool-hint">{w("hint")}</p>}
    </Stage>
  );
}
