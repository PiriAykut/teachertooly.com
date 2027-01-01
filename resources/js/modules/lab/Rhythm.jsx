/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./studioarts.css";
import { useEffect, useRef } from "react";
import { PiEraserBold, PiPlayBold, PiShuffleBold, PiStopBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import useTool from "../kit/useTool";
import { playDrum, useCue, useSpeaker } from "./artsSound";
import { relay } from "../../sound";
import { drums, fitRow, flip, makeBeat, meters, presets, stepsOf, stepTime } from "./rhythm.logic";
import { oneOf, range, settings, within } from "./science.logic";
import { Lab, useNumber, useRedraw } from "./scienceParts";

const words = {
  preset: ["Örnek Ritim", "Sample Beat"], own: ["Kendi Ritmim", "My Own Beat"], rock: ["Rock", "Rock"], march: ["Marş", "March"], waltz: ["Vals", "Waltz"], six: ["Altı Sekizlik", "Six Eight"], seven: ["Yedi Sekizlik", "Seven Eight"], nine: ["Dokuz Sekizlik", "Nine Eight"],
  bass: ["Bas Davul", "Bass Drum"], snare: ["Trampet", "Snare Drum"], cymbal: ["Zil", "Cymbal"], clap: ["Alkış", "Clap"], darbuka: ["Darbuka", "Goblet Drum"], triangle: ["Çelik Üçgen", "Triangle"],
  meter: ["Ölçü", "Time Signature"], bpm: ["Hız (Dakikada Vuruş)", "Speed (Beats A Minute)"], play: ["Ritmi Çal", "Play The Beat"], stop: ["Durdur", "Stop"], random: ["Rastgele Ritim", "Random Beat"], clear: ["Temizle", "Clear"],
  slow: ["Ağır", "Slow"], walking: ["Yürüyüş Hızında", "At Walking Pace"], quick: ["Hızlı", "Fast"], rapid: ["Çok Hızlı", "Very Fast"], say: ["{meter} ölçü · {groups}", "{meter} time · {groups}"], beats: ["{n} vuruş", "{n} beats"], sayText: ["{speed}: dakikada {bpm} vuruş. Bir ölçü {n} saniye sürer.", "{speed}: {bpm} beats a minute. One bar lasts {n} seconds."],
  on: ["çalar", "sounds"], off: ["susar", "silent"], cell: ["{name}, {n}. adım: {state}", "{name}, step {n}: {state}"], grid: ["Ritim tablosu", "Table of the beat"],
  hint: ["Yuvarlaklara dokunarak çalgıların nerede çalacağını seçin. Ritim çalarken de değiştirebilirsiniz.", "Tap the circles to choose where each instrument sounds. You can change the beat while it plays."],
  note: ["7/8 ve 9/8 gibi aksak ölçülerde vuruşların uzunluğu eşit değildir: 9/8 burada 2 + 2 + 2 + 3, 7/8 ise 3 + 2 + 2 olarak sayılır; başka gruplamalar da vardır. Örnekler sadeleştirilmiştir. Sesler tarayıcıda üretilir, gerçek çalgı kaydı değildir.", "In uneven times such as 7/8 and 9/8 the beats are not equally long: here 9/8 is counted 2 + 2 + 2 + 3 and 7/8 as 3 + 2 + 2; other groupings exist. The samples are simplified. The sounds are made by the browser, not recorded from instruments."],
};
const fields = settings({ meter: oneOf(...Object.keys(meters)), bpm: range(40, 200, 5) });
const fromPreset = (id) => ({ meter: presets[id].meter, bpm: presets[id].bpm, grid: presets[id].grid });
const presetOf = (s) => Object.keys(presets).find((id) => presets[id].meter === s.meter && drums.every((drum) => presets[id].grid[drum] === s.grid[drum])) ?? "";
// Steps since the start, going on from the same place when the speed changes.
const placeIn = (s, now) => (now - s.play.since) / 1000 / stepTime(s.meter, s.bpm);
const keepPlace = (s, next) => (s.play ? { ...next, play: { ...s.play, since: serverNow() - placeIn(s, serverNow()) * stepTime(next.meter, next.bpm) * 1000 } } : next);
export const def = {
  id: "rhythm",
  words,
  quiet: ["play", "stop"],
  initial: () => ({ ...fromPreset("rock"), play: null }),
  check: (s) => (fields.check(s) && drums.every((id) => typeof s.grid[id] === "string" && s.grid[id].length === stepsOf(s.meter) && /^[x.]+$/.test(s.grid[id])) && (s.play === null || (within(s.play.began, 0, 1e15) && within(s.play.since, -1e15, 1e15))) ? s : null),
  reduce(s, action, value) {
    switch (action) {
      case "flip": { const { drum, n } = value ?? {}; return drums.includes(drum) && Number.isInteger(n) && n >= 0 && n < stepsOf(s.meter) ? { ...s, grid: { ...s.grid, [drum]: flip(s.grid[drum], n) } } : s; }
      case "play": { const now = serverNow(); return { ...s, play: { began: now, since: now } }; }
      case "stop": return s.play ? { ...s, play: null } : s;
      case "clear": return { ...s, grid: Object.fromEntries(drums.map((id) => [id, ".".repeat(stepsOf(s.meter))])) };
      case "random": return { ...s, grid: makeBeat(s.meter) };
      case "preset": return Object.hasOwn(presets, value) ? keepPlace(s, { ...s, ...fromPreset(value) }) : s;
      case "meter": { const next = fields.put(s, action, value); return next === s ? s : keepPlace(s, { ...next, grid: Object.fromEntries(drums.map((id) => [id, fitRow(s.grid[id], stepsOf(value))])) }); }
      case "bpm": { const next = fields.put(s, action, value); return next === s ? s : keepPlace(s, next); }
      default: return s;
    }
  },
  controls(s, w) {
    const now = presetOf(s);
    return [
      s.play ? { id: "stop", type: "button", label: w("stop"), icon: PiStopBold, main: true } : { id: "play", type: "button", label: w("play"), icon: PiPlayBold, main: true },
      { id: "random", type: "button", label: w("random"), icon: PiShuffleBold },
      { id: "clear", type: "button", label: w("clear"), icon: PiEraserBold },
      { id: "preset", type: "choice", label: w("preset"), value: now, options: [...Object.keys(presets).map((id) => ({ id, label: w(id) })), ...(now ? [] : [{ id: "", label: w("own") }])] },
      { id: "meter", type: "choice", label: w("meter"), value: s.meter, options: Object.keys(meters).map((id) => ({ id, label: id })) },
      ...fields.controls(s, w, ["bpm"]),
    ];
  },
};
const paints = { bass: "#dc2626", snare: "#ea580c", cymbal: "#ca8a04", clap: "#16a34a", darbuka: "#2563eb", triangle: "#9333ea" };
function Instrument({ id }) {
  const color = paints[id];
  const line = { fill: "none", stroke: color, strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round" };
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      {id === "bass" && <><circle cx="24" cy="24" r="17" fill={color} fillOpacity=".15" /><circle cx="24" cy="24" r="17" {...line} /><circle cx="24" cy="24" r="11" {...line} strokeWidth="2" /><path d="M14 40L10 45M34 40L38 45" {...line} /></>}
      {id === "snare" && <><path d="M7 20V33c0 9 34 9 34 0V20" fill={color} fillOpacity=".15" /><path d="M7 20V33c0 9 34 9 34 0V20M12 25V37M24 27V40M36 25V37" {...line} /><ellipse cx="24" cy="20" rx="17" ry="6" {...line} fill="#fff" /><path d="M20 17L38 5M28 17L44 9" {...line} /></>}
      {id === "cymbal" && <><path d="M4 20Q24 6 44 20Q24 27 4 20Z" fill={color} fillOpacity=".2" /><path d="M4 20Q24 6 44 20Q24 27 4 20ZM24 23V44M15 45L24 37L33 45" {...line} /></>}
      {id === "clap" && <><path d="M13 27L24 12q4 -4 6 0t-2 7l8 -8q4 -3 6 0t-1 6L29 36q-8 9 -16 2t0 -11Z" fill={color} fillOpacity=".18" /><path d="M13 27L24 12q4 -4 6 0t-2 7l8 -8q4 -3 6 0t-1 6L29 36q-8 9 -16 2t0 -11ZM10 12L6 8M17 8L15 3M6 19L2 18" {...line} /></>}
      {id === "darbuka" && <><path d="M8 11c0 16 10 14 10 22v9h12v-9c0 -8 10 -6 10 -22" fill={color} fillOpacity=".15" /><path d="M8 11c0 16 10 14 10 22v9h12v-9c0 -8 10 -6 10 -22" {...line} /><ellipse cx="24" cy="11" rx="16" ry="5" {...line} fill="#fff" /></>}
      {id === "triangle" && <path d="M30 38H7L24 9L41 38H37M24 9V3M30 24L45 16" {...line} />}
    </svg>
  );
}

export default function Rhythm() {
  const tool = useTool(def);
  const { state: s, act, w, watching } = tool;
  const number = useNumber(tool);
  const speaker = useSpeaker();
  const latest = useRef(s);
  latest.current = s;
  // Sounds only for a beat that was started while this is open.
  const live = useRef(false);
  useCue(s.play?.began ?? null, () => { live.current = true; speaker.open(); }, () => { live.current = false; speaker.hush(); });
  const began = s.play?.began ?? 0;
  useEffect(() => {
    if (!began || !live.current) return undefined;
    // Steps are planned a little ahead on the sound card's own clock, so the beat stays steady.
    let next = 0;
    const plan = () => {
      const now = latest.current;
      const sound = speaker.open();
      if (!sound || !now.play) return;
      const each = stepTime(now.meter, now.bpm);
      const place = placeIn(now, serverNow());
      // After a change of speed, or a page that was asleep, go on with the step that is next.
      if (next < place - 1 || next > place + 1 + 0.2 / each) next = Math.max(0, Math.ceil(place));
      for (; (next - place) * each < 0.14; next += 1) {
        const at = sound.ctx.currentTime + Math.max(0.002, (next - place) * each + 0.05);
        for (const id of drums) if (now.grid[id][next % stepsOf(now.meter)] === "x") playDrum(sound, id, at);
      }
    };
    plan();
    const timer = setInterval(plan, 25);
    return () => clearInterval(timer);
  }, [began, speaker]);
  useEffect(() => () => { live.current = false; }, []);
  useRedraw(Boolean(s.play));
  const size = stepsOf(s.meter);
  const { groups } = meters[s.meter];
  const starts = groups.reduce((list, n) => [...list, list.at(-1) + n], [0]);
  const head = s.play ? (((Math.floor(placeIn(s, serverNow()) - 0.05 / stepTime(s.meter, s.bpm)) % size) + size) % size) : null;
  const speed = s.bpm < 76 ? "slow" : s.bpm < 112 ? "walking" : s.bpm < 160 ? "quick" : "rapid";
  const press = (drum, n) => {
    act("flip", { drum, n });
    if (s.grid[drum][n] === "." && !s.play) { relay("drum", drum); const sound = speaker.open(); if (sound) playDrum(sound, drum, sound.ctx.currentTime + 0.003); }
  };
  return (
    <Lab tool={tool} hint={w("hint")} note={w("note")}>
      <p className="lab-sc-say"><b>{w("say", { meter: s.meter, groups: s.meter === "7/8" || s.meter === "9/8" ? groups.join(" + ") : w("beats", { n: groups.length }) })}</b><span>{w("sayText", { speed: w(speed), bpm: s.bpm, n: number(size * stepTime(s.meter, s.bpm)) })}</span></p>
      <div className="lab-ar-beat" role="group" aria-label={w("grid")} dir="ltr">
        <div style={{ gridTemplateColumns: `var(--side) repeat(${size}, minmax(1.9rem, 1fr))`, minWidth: `calc(var(--side) + ${size * 2.1}rem)` }}>
          <span />
          {Array.from({ length: size }, (_, n) => { const group = starts.indexOf(n); return <small key={n} data-start={group >= 0 || undefined} data-now={n === head || undefined}>{group >= 0 ? group + 1 : "·"}</small>; })}
          {drums.map((drum) => [
            <b key={drum} data-hit={(head !== null && s.grid[drum][head] === "x") || undefined}><Instrument id={drum} /><span>{w(drum)}</span></b>,
            ...[...s.grid[drum]].map((one, n) => (
              <button key={`${drum}${n}`} type="button" disabled={watching} aria-pressed={one === "x"} aria-label={w("cell", { name: w(drum), n: n + 1, state: w(one === "x" ? "on" : "off") })} style={{ "--paint": paints[drum] }}
                data-odd={starts.filter((at) => at <= n).length % 2 ? undefined : ""} data-now={n === head || undefined} onClick={() => press(drum, n)}><i /></button>
            )),
          ])}
        </div>
      </div>
    </Lab>
  );
}
