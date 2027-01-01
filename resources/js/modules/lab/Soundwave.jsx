/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useReducer, useRef } from "react";
import { PiSpeakerHighBold, PiStopBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { outlet } from "../../sound";
import { Canvas, Handle, stillness, useFrame } from "../kit/ui";
import useTool from "../kit/useTool";
import { clamp, flag, oneOf, range, settings, within } from "./science.logic";
import { Facts, Lab, T, useNumber } from "./scienceParts";
import { gainOf, notes, shapes, speeds } from "./sound.logic";

const words = {
  hz: ["Frekans (Hz)", "Frequency (Hz)"], amplitude: ["Genlik (%)", "Amplitude (%)"], volume: ["Ses Seviyesi (%)", "Volume (%)"], shape: ["Dalga Biçimi", "Wave Shape"], sine: ["Sinüs", "Sine"], triangle: ["Üçgen", "Triangle"], square: ["Kare", "Square"], sawtooth: ["Testere", "Sawtooth"],
  two: ["İkinci Ses", "Second Tone"], hz2: ["2. Frekans (Hz)", "2nd Frequency (Hz)"], medium: ["Ortam", "Medium"], air: ["Hava", "Air"], water: ["Su", "Water"], steel: ["Çelik", "Steel"], play: ["Sesi Çal", "Play The Sound"], stop: ["Sesi Durdur", "Stop The Sound"], moving: ["Tanecikler Oynasın", "Particles Move"],
  note: ["Nota", "Note"], do: ["Do", "C"], re: ["Re", "D"], mi: ["Mi", "E"], fa: ["Fa", "F"], sol: ["Sol", "G"], la: ["La", "A"], si: ["Si", "B"], do2: ["İnce Do", "High C"],
  period: ["Periyot", "Period"], wavelength: ["Dalga Boyu", "Wavelength"], speed: ["Sesin Hızı", "Speed Of Sound"], beat: ["Vuru", "Beats"], perSecond: ["Saniyede {n}", "{n} A Second"], high: ["Tiz Ses", "High Pitch"], low: ["Pes Ses", "Low Pitch"], middle: ["Orta Ses", "Middle Pitch"],
  wave: ["Basınç – zaman grafiği", "Pressure over time"], air2: ["Havadaki tanecikler: sıkışma ve seyrelme", "Particles of the air: squeezed and spread out"], scene: ["Ses dalgası", "Sound wave"], grip: ["Dalganın tepesi: genlik ve frekans", "Top of the wave: amplitude and frequency"], squeezed: ["Sıkışma", "Compression"], spread: ["Seyrelme", "Rarefaction"],
  say: ["Frekans büyüdükçe ses tizleşir; genlik büyüdükçe ses yükselir.", "A higher frequency gives a higher pitch; a larger amplitude a louder sound."], sayTwo: ["İki ses üst üste binince genlikler toplanır (mor çizgi). Frekanslar yakınsa ses dalgalanır: vuru.", "Where two tones meet their amplitudes add up (purple line). If the frequencies are close, the sound throbs: beats."],
  hint: ["Kırmızı noktayı sürükleyin. Ses yalnızca düğmeye basınca, 20 saniye çalar.", "Drag the red point. The sound plays only when you press the button, for 20 seconds."],
  info: ["Tanecik resmi şematiktir ve çok yavaşlatılmıştır; taneciklerin yolu gerçekte milimetrenin çok küçük bir parçasıdır. İnsan kulağı yaklaşık 20–20 000 Hz arasını duyar; küçük hoparlörler 150 Hz altını zayıf verir. Hızlar 20 °C içindir. Sesi kısık tutun; kulaklıkla yüksek ses dinletmeyin.", "The picture of the particles is schematic and slowed down a lot; in reality they move by a tiny fraction of a millimetre. People hear about 20–20,000 Hz; small loudspeakers are weak below 150 Hz. Speeds are for 20 °C. Keep the volume low, above all with headphones."],
};
const LASTS = 20000;
const fields = settings({ hz: range(100, 2000, 5), amplitude: range(0, 100, 5), volume: range(0, 100, 5), shape: oneOf(...Object.keys(shapes)), two: flag, hz2: range(100, 2000, 5), medium: oneOf(...Object.keys(speeds)), moving: flag });
const sounding = (s) => s.sound > 0 && serverNow() - s.sound < LASTS && serverNow() - s.sound > -5000;
export const def = {
  id: "soundwave",
  words,
  initial: () => ({ hz: 440, amplitude: 60, volume: 30, shape: "sine", two: false, hz2: 445, medium: "air", moving: true, sound: 0 }),
  check: (s) => (fields.check(s) && within(s.sound, 0, 1e15) ? s : null),
  reduce(s, action, value) {
    switch (action) {
      case "play": return { ...s, sound: serverNow() };
      case "stop": return s.sound ? { ...s, sound: 0 } : s;
      case "note": { const note = notes.find((one) => one.id === value); return note ? { ...s, hz: Math.round(note.hz * 10) / 10 } : s; }
      case "grip": return fields.put(fields.put(s, "hz", value?.hz), "amplitude", value?.amplitude);
      default: return fields.put(s, action, value);
    }
  },
  quiet: ["play", "stop"],
  controls: (s, w) => [
    sounding(s) ? { id: "stop", type: "button", label: w("stop"), icon: PiStopBold, main: true } : { id: "play", type: "button", label: w("play"), icon: PiSpeakerHighBold, main: true },
    ...fields.controls(s, w, ["shape", "two"]),
    { id: "note", type: "choice", label: w("note"), value: notes.find((note) => Math.abs(note.hz - s.hz) < 0.06)?.id ?? "", options: [...(notes.some((note) => Math.abs(note.hz - s.hz) < 0.06) ? [] : [{ id: "", label: "—" }]), ...notes.map(({ id }) => ({ id, label: w(id) }))] },
    ...fields.controls(s, w, ["medium", "moving", "hz", s.two && "hz2", "amplitude", "volume"]),
  ],
};

// The tone follows the state, but only one asked for while this is open: a saved or undone
// "playing" stays silent, and so does a screen that only watches.
function useTone(s, over) {
  const first = useRef(s.sound);
  const audio = useRef(null);
  const latest = useRef(s);
  latest.current = s;
  const stop = useRef(() => {
    const now = audio.current;
    audio.current = null;
    if (!now) return;
    clearTimeout(now.timer);
    now.gain.gain.setTargetAtTime(0, now.context.currentTime, 0.02);
    setTimeout(() => now.context.close().catch(() => {}), 150);
  });
  const ended = useRef(over);
  ended.current = over;
  useEffect(() => {
    if (!s.sound) { stop.current(); first.current = 0; return; }
    if (s.sound === first.current || Math.abs(serverNow() - s.sound) > 3000) return;
    first.current = s.sound;
    stop.current();
    const Context = window.AudioContext ?? window.webkitAudioContext;
    if (!Context) return;
    const context = new Context();
    context.resume?.().catch(() => {});
    const gain = context.createGain();
    gain.gain.value = 0;
    gain.connect(outlet(context));
    const tones = [0, 1].map(() => {
      const tone = context.createOscillator();
      const level = context.createGain();
      tone.connect(level).connect(gain);
      tone.start();
      return { tone, level };
    });
    audio.current = { context, gain, tones, timer: setTimeout(() => ended.current(), LASTS) };
  }, [s.sound]);
  useEffect(() => {
    const now = audio.current;
    if (!now) return;
    const at = now.context.currentTime;
    now.gain.gain.setTargetAtTime(gainOf(s) / (s.two ? 2 : 1), at, 0.02);
    now.tones.forEach(({ tone, level }, n) => {
      tone.type = s.shape;
      tone.frequency.setTargetAtTime(n ? s.hz2 : s.hz, at, 0.01);
      level.gain.setTargetAtTime(n && !s.two ? 0 : 1, at, 0.01);
    });
  }, [s]);
  useEffect(() => { const end = stop.current; return () => end(); }, []);
}

const [width, middle, tall] = [720, 125, 92];
const WINDOW = 0.01; // seconds across the graph
const SLOW = 1 / 500; // the particles move this much slower
const grains = Array.from({ length: 420 }, (_, n) => [((n * 0.6180339887) % 1) * 720, 12 + ((n * 0.7548776662) % 1) * 84]);

export default function Soundwave() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const [, draw] = useReducer((n) => n + 1, 0);
  // A screen that only watches is told when it is over.
  useTone(s, () => { if (!tool.watching) act("stop"); });
  const time = useRef(0);
  const moves = s.moving && !stillness();
  useFrame(moves, (seconds) => { time.current += seconds * SLOW; draw(); });
  const shape = shapes[s.shape];
  const lines = useMemo(() => {
    const at = (x) => (x / width) * WINDOW;
    const path = (value) => Array.from({ length: 721 }, (_, x) => `${x},${(middle - value(at(x))).toFixed(1)}`).join(" ");
    const one = (hz) => (t) => shape(t * hz) * (s.amplitude / 100) * tall * (s.two ? 0.5 : 1);
    return { one: path(one(s.hz)), two: s.two ? path(one(s.hz2)) : null, sum: s.two ? path((t) => one(s.hz)(t) + one(s.hz2)(t)) : null };
  }, [s.hz, s.hz2, s.two, s.amplitude, shape]);
  // The first top of the wave can be dragged: sideways for the frequency, up for the amplitude.
  const quarter = { sine: 0.25, triangle: 0.25, square: 0.25, sawtooth: 0.49 }[s.shape];
  const grip = [((quarter / s.hz) / WINDOW) * width, middle - (s.amplitude / 100) * tall * (s.two ? 0.5 : 1)];
  const drag = (kind, p) => {
    if (kind === "down") return Math.hypot(p.x - grip[0], p.y - grip[1]) < 46;
    if (kind === "move") act("grip", { hz: Math.round(clamp(quarter / ((Math.max(1, p.x) / width) * WINDOW), 100, 2000) / 5) * 5, amplitude: Math.round(clamp(((middle - p.y) / (tall * (s.two ? 0.5 : 1))) * 100, 0, 100) / 5) * 5 });
    return undefined;
  };
  // Each particle swings about its place; the wave runs to the right.
  const long = (width * 250) / s.hz; // the picture's own wavelength: 440 Hz gives 1.76 waves
  const swing = (long / 9) * (s.amplitude / 100);
  const wavelength = speeds[s.medium] / s.hz;
  const pitch = s.hz < 250 ? "low" : s.hz > 1000 ? "high" : "middle";
  return (
    <Lab tool={tool} drag={{ x: "hz", y: "amplitude" }} more={["shape", "note", "medium", "moving"]} hint={w("hint")} note={w("info")}>
      <p className="lab-sc-say"><b>{`${number(s.hz)} Hz · ${w(pitch)}`}</b><span>{w(s.two ? "sayTwo" : "say")}</span></p>
      <Canvas width={width} height={372} label={w("scene")} onPoint={tool.watching ? undefined : drag} style={{ background: "#0f172a" }}>
        {Array.from({ length: 9 }, (_, n) => <line key={n} x1={(n + 1) * 72} x2={(n + 1) * 72} y1="24" y2="226" stroke="#1e293b" strokeWidth="1.5" />)}
        <line x2={width} y1={middle} y2={middle} stroke="#475569" strokeWidth="2" />
        {lines.two && <polyline points={lines.two} fill="none" stroke="#fbbf24" strokeWidth="2.5" opacity=".8" />}
        <polyline points={lines.one} fill="none" stroke="#38bdf8" strokeWidth={s.two ? 2.5 : 5} strokeLinejoin="round" opacity={s.two ? 0.85 : 1} />
        {lines.sum && <polyline points={lines.sum} fill="none" stroke="#c084fc" strokeWidth="5" strokeLinejoin="round" />}
        {s.shape === "sine" && !s.two && s.hz < 700 && <><path d={`M${grip[0]} 234h${(1 / s.hz / WINDOW) * width}M${grip[0]} 228v12M${grip[0] + (1 / s.hz / WINDOW) * width} 228v12`} stroke="#f87171" strokeWidth="2.5" fill="none" /><T x={grip[0] + (0.5 / s.hz / WINDOW) * width} y="256" size="s" color="#fca5a5">{`${w("period")}: ${number(1000 / s.hz, 2)} ms`}</T></>}
        {!tool.watching && <Handle x={grip[0]} y={grip[1]} r={11} fill="#ef4444" label={w("grip")} onKey={(dx, dy) => act("grip", { hz: s.hz - dx * 5, amplitude: s.amplitude - dy * 5 })} />}
        <T x="12" y="26" anchor="start" size="s" color="#94a3b8">{w("wave")}</T><T x="708" y="20" anchor="end" size="s" color="#94a3b8" className="lab-sc-wide">10 ms</T>
        <rect y="266" width={width} height="106" fill="#1e293b" />
        <g transform="translate(0 266)" fill="#7dd3fc">{grains.map(([x, y], n) => <circle key={n} cx={(x + swing * shape((((time.current * s.hz - x / long) % 1) + 1) % 1)).toFixed(1)} cy={y} r="2.6" />)}</g>
        <T x="12" y="288" anchor="start" size="s" color="#fff" style={{ paintOrder: "stroke", stroke: "#1e293b", strokeWidth: 6 }}>{w("air2")}</T>
      </Canvas>
      <Facts items={[{ label: w("period"), value: `${number(1000 / s.hz, 2)} ms` }, { label: `${w("speed")} (${w(s.medium)})`, value: `${number(speeds[s.medium])} m/s` }, { label: w("wavelength"), value: wavelength >= 1 ? `${number(wavelength, 2)} m` : `${number(wavelength * 100)} cm` }, s.two && { label: w("beat"), value: w("perSecond", { n: number(Math.abs(s.hz - s.hz2)) }), color: "#c084fc" }]} />
    </Lab>
  );
}
