import PropTypes from "prop-types";
import { useEffect, useRef, useState } from "react";
import { PiHandTapBold, PiMinusBold, PiPlayFill, PiPlusBold, PiStopFill } from "react-icons/pi";
import { useI18n } from "../i18n";
import { loadSaved, save } from "../utils/words";
import { useShare } from "../pair";
import { outlet } from "../sound";
import SoundOutput from "../components/space/SoundOutput";

// A metronome for music lessons and reading in rhythm. Clicks are scheduled ahead on the
// Web Audio clock, so the beat stays steady even when the page is busy; the lit beat on
// screen follows that clock. Tap a beat to make it loud (accent), normal or silent.

const storageKey = "ftt-metronome";
const MIN = 30;
const MAX = 240;

// Beats in a bar and which ones are accented to start with.
const meters = {
  "2/4": [2, 1],
  "3/4": [2, 1, 1],
  "4/4": [2, 1, 1, 1],
  "6/8": [2, 1, 1, 2, 1, 1],
};
const subdivisions = [
  { id: 1, symbol: "♩" },
  { id: 2, symbol: "♫" },
  { id: 3, symbol: "♪³" },
  { id: 4, symbol: "♬" },
];
const sounds = ["classic", "click", "wood", "beep"];

// The usual Italian names for a speed, used in music books in every language.
const marking = (bpm) => {
  if (bpm < 60) return "Largo";
  if (bpm < 66) return "Larghetto";
  if (bpm < 76) return "Adagio";
  if (bpm < 108) return "Andante";
  if (bpm < 120) return "Moderato";
  if (bpm < 168) return "Allegro";
  if (bpm < 200) return "Presto";
  return "Prestissimo";
};

// A wind-up metronome: a dry wooden tick from the escapement, and on the accented beat
// the little bell that sits on top of the clockwork.
let noise = null;
const mechanical = (ctx, out, level, at) => {
  if (!noise || noise.sampleRate !== ctx.sampleRate) {
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.05, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3;
  }
  const tick = ctx.createBufferSource();
  const body = ctx.createBiquadFilter();
  const level1 = ctx.createGain();
  tick.buffer = noise;
  body.type = "bandpass";
  body.frequency.value = level === 0.5 ? 2600 : 1900;
  body.Q.value = 2.2;
  level1.gain.value = level === 0.5 ? 0.9 : 2.2;
  tick.connect(body).connect(level1).connect(out);
  tick.start(at);
  // The knock of the wooden case.
  const knock = ctx.createOscillator();
  const knockLevel = ctx.createGain();
  knock.frequency.setValueAtTime(level === 0.5 ? 900 : 620, at);
  knock.frequency.exponentialRampToValueAtTime(380, at + 0.03);
  knockLevel.gain.setValueAtTime(level === 0.5 ? 0.12 : 0.3, at);
  knockLevel.gain.exponentialRampToValueAtTime(0.0001, at + 0.035);
  knock.connect(knockLevel).connect(out);
  knock.start(at);
  knock.stop(at + 0.05);
  if (level !== 2) return;
  [[2093, 0.22, 0.9], [5230, 0.06, 0.35], [7860, 0.025, 0.2]].forEach(([freq, gain, decay]) => {
    const bell = ctx.createOscillator();
    const ring = ctx.createGain();
    bell.frequency.value = freq;
    ring.gain.setValueAtTime(0.0001, at);
    ring.gain.exponentialRampToValueAtTime(gain, at + 0.004);
    ring.gain.exponentialRampToValueAtTime(0.0001, at + decay);
    bell.connect(ring).connect(out);
    bell.start(at);
    bell.stop(at + decay + 0.05);
  });
};

// One click. `level` 2 is an accent, 1 a beat, 0.5 a quieter click between beats.
const voice = (ctx, out, sound, level, at) => {
  if (sound === "classic") {
    mechanical(ctx, out, level, at);
    return;
  }
  const pitch = { click: [1100, 1650], wood: [760, 1120], beep: [440, 880] }[sound];
  const freq = level === 2 ? pitch[1] : level === 1 ? pitch[0] : pitch[0] * 0.8;
  const gain = level === 2 ? 0.9 : level === 1 ? 0.6 : 0.28;
  const oscillator = ctx.createOscillator();
  const envelope = ctx.createGain();
  let node = envelope;
  oscillator.type = { click: "square", wood: "triangle", beep: "sine" }[sound];
  oscillator.frequency.setValueAtTime(freq, at);
  const length = { click: 0.03, wood: 0.08, beep: 0.09 }[sound];
  if (sound === "wood") oscillator.frequency.exponentialRampToValueAtTime(freq * 0.86, at + length);
  if (sound === "click") {
    // Takes the buzz off a square wave.
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 3800;
    envelope.connect(filter);
    node = filter;
  }
  envelope.gain.setValueAtTime(0.0001, at);
  envelope.gain.exponentialRampToValueAtTime(gain, at + 0.002);
  if (sound === "beep") envelope.gain.setValueAtTime(gain, at + 0.05);
  envelope.gain.exponentialRampToValueAtTime(0.0001, at + length);
  oscillator.connect(envelope);
  node.connect(out);
  oscillator.start(at);
  oscillator.stop(at + length + 0.02);
};

const clamp = (bpm) => Math.min(MAX, Math.max(MIN, Math.round(bpm)));

// The drawing: a wooden pyramid case, a steel arm on a pivot near the bottom and a brass
// weight on the arm. As on a real one, the weight sits high for slow tempos and low for
// fast ones, and dragging it along the arm changes the tempo.
const SWING = 21;
const PIVOT = [100, 204];
const NEAR = 46;
const FAR = 166;
const reach = (bpm) => NEAR + ((MAX - bpm) / (MAX - MIN)) * (FAR - NEAR);
const marks = [40, 60, 80, 100, 120, 144, 176, 208, 240];

function MetronomeBody({ bpm, arm, onTempo, label }) {
  const svg = useRef(null);
  const dragging = useRef(false);
  const tempoAt = (event) => {
    const point = svg.current.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const local = point.matrixTransform(svg.current.getScreenCTM().inverse());
    const distance = Math.hypot(local.x - PIVOT[0], local.y - PIVOT[1]);
    const ratio = Math.min(1, Math.max(0, (distance - NEAR) / (FAR - NEAR)));
    return clamp(MAX - ratio * (MAX - MIN));
  };
  return (
    <svg ref={svg} viewBox="0 0 200 250" className="metro-body" aria-hidden="true">
      <defs>
        <linearGradient id="metro-wood" x1="0" x2="1">
          <stop offset="0" stopColor="#5a2812" />
          <stop offset=".35" stopColor="#8b4524" />
          <stop offset=".7" stopColor="#7a3a1c" />
          <stop offset="1" stopColor="#4a1f0d" />
        </linearGradient>
        <linearGradient id="metro-brass" x1="0" x2="1">
          <stop offset="0" stopColor="#a8761f" />
          <stop offset=".45" stopColor="#f6d77f" />
          <stop offset="1" stopColor="#9b6a1a" />
        </linearGradient>
        <linearGradient id="metro-steel" x1="0" x2="1">
          <stop offset="0" stopColor="#9aa3ad" />
          <stop offset=".5" stopColor="#f1f3f5" />
          <stop offset="1" stopColor="#8a929b" />
        </linearGradient>
      </defs>
      <path d="M72 10 H128 L178 230 H22 Z" fill="url(#metro-wood)" stroke="#4a1f0d" strokeWidth="6" strokeLinejoin="round" />
      <path d="M58 70 Q62 140 46 220 M138 74 Q136 150 150 220 M66 30 Q72 120 60 212" stroke="#3d1808" strokeOpacity=".22" strokeWidth="1.2" fill="none" />
      <path d="M83 26 H117 L128 210 H72 Z" fill="#f3e5c4" stroke="#c9a96a" strokeWidth="1" />
      {marks.map((mark) => {
        const y = PIVOT[1] - reach(mark);
        return (
          <g key={mark}>
            <path d={`M89 ${y} h6`} stroke="#7a5a2a" strokeWidth="1" />
            <text x="104" y={y + 2.1} fontSize="5.8" fill="#6b4a1c" fontWeight="600">{mark}</text>
          </g>
        );
      })}
      <rect x="14" y="226" width="172" height="18" rx="5" fill="#3d1808" />
      <rect x="18" y="228" width="164" height="3" rx="1.5" fill="#fff" opacity=".08" />
      <g ref={arm} className="metro-arm">
        <rect x="98.3" y="18" width="3.4" height={PIVOT[1] - 18} rx="1.7" fill="url(#metro-steel)" />
        <g className="metro-weight" style={{ transform: `translateY(${-reach(bpm)}px)` }}
          onPointerDown={(event) => {
            dragging.current = true;
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => { if (dragging.current) onTempo(tempoAt(event)); }}
          onPointerUp={() => { dragging.current = false; }}
          onPointerCancel={() => { dragging.current = false; }}>
          <title>{label}</title>
          <rect x="84" y={PIVOT[1] - 16} width="32" height="32" fill="transparent" />
          <path d={`M88 ${PIVOT[1] - 9} H112 L107 ${PIVOT[1] + 9} H93 Z`} fill="url(#metro-brass)" stroke="#7d5512" strokeWidth=".8" strokeLinejoin="round" />
          <path d={`M91 ${PIVOT[1] - 6} H109`} stroke="#fff" strokeOpacity=".45" strokeWidth="1.2" />
        </g>
      </g>
      <circle cx={PIVOT[0]} cy={PIVOT[1]} r="6" fill="url(#metro-brass)" stroke="#7d5512" strokeWidth=".8" />
      <circle cx={PIVOT[0]} cy={PIVOT[1]} r="1.8" fill="#5c3d0c" />
    </svg>
  );
}

MetronomeBody.propTypes = {
  bpm: PropTypes.number.isRequired,
  arm: PropTypes.shape({ current: PropTypes.any }).isRequired,
  onTempo: PropTypes.func.isRequired,
  label: PropTypes.string.isRequired,
};

export default function Metronome() {
  const { t } = useI18n();
  const [saved] = useState(() => loadSaved(storageKey));
  const [bpm, setBpm] = useState(() => clamp(saved.bpm ?? 90));
  const [meter, setMeter] = useState(() => (meters[saved.meter] ? saved.meter : "4/4"));
  const [sub, setSub] = useState(() => (subdivisions.some(({ id }) => id === saved.sub) ? saved.sub : 1));
  const [sound, setSound] = useState(() => (sounds.includes(saved.sound) ? saved.sound : "classic"));
  // Accents per meter, so switching to 3/4 and back keeps the 4/4 pattern.
  const [accents, setAccents] = useState(() => {
    const kept = saved.accents ?? {};
    return Object.fromEntries(Object.entries(meters).map(([id, base]) => [id,
      Array.isArray(kept[id]) && kept[id].length === base.length ? kept[id] : base]));
  });
  const [running, setRunning] = useState(false);
  const [beat, setBeat] = useState(null);

  useEffect(() => save(storageKey, { bpm, meter, sub, sound, accents }), [bpm, meter, sub, sound, accents]);

  // The scheduler reads the latest settings from here, so changes apply from the next click.
  const settings = useRef();
  settings.current = { bpm, meter, sub, sound, levels: accents[meter] };
  const arm = useRef(null);
  const audio = useRef({ ctx: null, out: null, timer: null, frame: null, next: null, queue: [] });

  const stop = () => {
    const a = audio.current;
    if (arm.current) arm.current.style.transform = "rotate(0deg)";
    clearInterval(a.timer);
    cancelAnimationFrame(a.frame);
    a.timer = null;
    a.queue = [];
    setRunning(false);
    setBeat(null);
  };

  const start = () => {
    const a = audio.current;
    try {
      if (!a.ctx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        a.ctx = new AudioContext();
        a.out = a.ctx.createGain();
        a.out.gain.value = 0.9;
        a.out.connect(a.ctx.createDynamicsCompressor()).connect(outlet(a.ctx));
      }
      a.ctx.resume();
    } catch {
      return;
    }
    a.next = { time: a.ctx.currentTime + Math.max(0.08, 30 / settings.current.bpm), beat: 0, sub: 0, count: 0 };
    a.started = a.ctx.currentTime;
    a.first = a.next.time;
    a.last = null;
    a.queue = [];
    const schedule = () => {
      const { bpm: speed, sub: parts, sound: kind, levels } = settings.current;
      while (a.next.time < a.ctx.currentTime + 0.12) {
        const n = a.next;
        const index = n.beat % levels.length;
        const level = levels[index];
        if (level > 0) voice(a.ctx, a.out, kind, n.sub === 0 ? level : 0.5, n.time);
        if (n.sub === 0) a.queue.push({ time: n.time, beat: index, count: n.count });
        n.time += 60 / speed / parts;
        n.sub += 1;
        if (n.sub >= parts) {
          n.sub = 0;
          n.beat = (index + 1) % levels.length;
          n.count += 1;
        }
      }
    };
    const draw = () => {
      const now = a.ctx.currentTime;
      while (a.queue.length && a.queue[0].time <= now) {
        a.last = a.queue.shift();
        setBeat(a.last.beat);
      }
      // The arm reaches the end of its swing on every beat, one side then the other.
      let angle;
      if (a.last) {
        const phase = Math.min(1, (now - a.last.time) / (60 / settings.current.bpm));
        angle = (a.last.count % 2 ? -1 : 1) * SWING * Math.cos(Math.PI * phase);
      } else {
        angle = SWING * Math.sin((Math.PI / 2) * Math.max(0, Math.min(1, (now - a.started) / (a.first - a.started))));
      }
      if (arm.current) arm.current.style.transform = `rotate(${angle}deg)`;
      a.frame = requestAnimationFrame(draw);
    };
    schedule();
    a.timer = setInterval(schedule, 25);
    a.frame = requestAnimationFrame(draw);
    setRunning(true);
  };

  useEffect(() => () => {
    const a = audio.current;
    clearInterval(a.timer);
    cancelAnimationFrame(a.frame);
    a.ctx?.close?.();
  }, []);
  useShare("tool:metronome", { bpm, meter, sub, sound, accents, running }, {
    bpm: setBpm, meter: setMeter, sub: setSub, sound: setSound, accents: setAccents,
    // A browser may keep a device silent until it has been touched once.
    running: (on) => {
      if (on && !audio.current.timer) start();
      if (!on && audio.current.timer) stop();
    },
  });

  // Tap along: the average of the last few gaps sets the speed.
  const taps = useRef([]);
  const tap = () => {
    const now = performance.now();
    const list = taps.current.filter((time) => now - time < 2500);
    list.push(now);
    taps.current = list.slice(-5);
    if (taps.current.length >= 2) {
      const gaps = taps.current.slice(1).map((time, i) => time - taps.current[i]);
      setBpm(clamp(60000 / (gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length)));
    }
  };

  const cycle = (index) => setAccents((all) => ({
    ...all,
    [meter]: all[meter].map((level, i) => (i === index ? (level === 2 ? 1 : level === 1 ? 0 : 2) : level)),
  }));
  const levelName = { 2: t("mt.accent"), 1: t("mt.normal"), 0: t("mt.mute") };

  return (
    <div className="tool-stack">
      <div className="metro-case" data-running={running}>
        <MetronomeBody bpm={bpm} arm={arm} onTempo={setBpm} label={t("mt.weight")} />
        <p className="metro-readout">
          <span className="metro-bpm">{bpm}</span>
          <span className="metro-unit">BPM · {marking(bpm)}</span>
        </p>
      </div>

      <div className="metro-beats" role="group" aria-label={t("mt.beats")} style={{ "--beats": accents[meter].length }}>
        {accents[meter].map((level, index) => (
          <button key={index} type="button" className="metro-beat" data-level={level} data-now={beat === index}
            aria-label={t("mt.beatLevel", { n: index + 1, level: levelName[level] })} title={levelName[level]}
            onClick={() => cycle(index)}>
            <span aria-hidden="true">{index + 1}</span>
          </button>
        ))}
      </div>
      <p className="tool-hint text-center">{t("mt.beatsHint")}</p>

      <div className="tool-control flex items-center gap-2">
        <button type="button" className="secondary-button px-3" aria-label={t("mt.slower")} title={t("mt.slower")}
          disabled={bpm <= MIN} onClick={() => setBpm((value) => clamp(value - 1))}>
          <PiMinusBold aria-hidden="true" />
        </button>
        <input type="range" className="min-w-0 flex-1 accent-brand-600" min={MIN} max={MAX} value={bpm}
          aria-label={t("mt.tempo")} onChange={(event) => setBpm(clamp(Number(event.target.value)))} />
        <button type="button" className="secondary-button px-3" aria-label={t("mt.faster")} title={t("mt.faster")}
          disabled={bpm >= MAX} onClick={() => setBpm((value) => clamp(value + 1))}>
          <PiPlusBold aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <div className="flex gap-1.5" role="group" aria-label={t("mt.beats")}>
          {Object.keys(meters).map((id) => (
            <button key={id} type="button" className="chip" aria-pressed={meter === id} onClick={() => setMeter(id)}>{id}</button>
          ))}
        </div>
        <span className="mx-1 h-6 w-px bg-slate-200" aria-hidden="true" />
        <div className="flex gap-1.5" role="group" aria-label={t("mt.rhythm")}>
          {subdivisions.map(({ id, symbol }) => (
            <button key={id} type="button" className="chip metro-note" aria-pressed={sub === id}
              aria-label={t(`mt.sub${id}`)} title={t(`mt.sub${id}`)} onClick={() => setSub(id)}>
              {symbol}
            </button>
          ))}
        </div>
      </div>

      <fieldset className="segmented">
        <legend className="sr-only">{t("mt.sound")}</legend>
        {sounds.map((id) => (
          <label key={id}>
            <input type="radio" name="metronome-sound" className="peer sr-only" checked={sound === id} onChange={() => setSound(id)} />
            <span className="segmented-option">{t(`mt.${id}`)}</span>
          </label>
        ))}
      </fieldset>

      <div className="tool-actions">
        <button type="button" className="primary-button" onClick={running ? stop : start}>
          {running ? <PiStopFill aria-hidden="true" /> : <PiPlayFill aria-hidden="true" />}
          {running ? t("common.stop") : t("common.start")}
        </button>
        <button type="button" className="secondary-button" onClick={tap}>
          <PiHandTapBold aria-hidden="true" />
          {t("mt.tap")}
        </button>
        <SoundOutput />
      </div>
    </div>
  );
}
