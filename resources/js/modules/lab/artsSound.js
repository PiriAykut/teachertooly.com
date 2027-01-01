import { useEffect, useMemo, useRef } from "react";
import { serverNow } from "../../pair";
import { onCue, outlet } from "../../sound";

// Sound for the music and Morse tools, made by the browser itself. It is heard from
// one of the paired screens (../../sound.js).

// { open() → { ctx, out } or null, hush() }: the sound starts with a press, and hush() stops what was planned.
export function useSpeaker() {
  const box = useRef(null);
  const speaker = useMemo(() => {
    const hush = () => {
      const now = box.current;
      if (!now?.out) return;
      const { out } = now;
      now.out = null;
      out.gain.setTargetAtTime(0, now.ctx.currentTime, 0.015);
      setTimeout(() => out.disconnect(), 200);
    };
    const open = () => {
      const Context = window.AudioContext ?? window.webkitAudioContext;
      if (!Context) return null;
      if (!box.current) {
        const ctx = new Context();
        const end = ctx.createDynamicsCompressor();
        end.connect(outlet(ctx));
        box.current = { ctx, end, out: null };
      }
      const now = box.current;
      now.ctx.resume?.().catch(() => {});
      if (!now.out) {
        now.out = now.ctx.createGain();
        now.out.gain.value = 0.7;
        now.out.connect(now.end);
      }
      return now;
    };
    return { open, hush };
  }, []);
  useEffect(() => () => { const now = box.current; box.current = null; now?.ctx.close().catch(() => {}); }, [speaker]);
  return speaker;
}

// Runs `play` when a stamp from serverNow() changes, but only for a press made while the tool is
// open: a saved or undone "playing" stays silent. 0 or null runs `stop`.
export function useCue(stamp, play, stop) {
  const first = useRef(stamp);
  const latest = useRef({});
  latest.current = { play, stop };
  useEffect(() => {
    if (stamp === first.current) return;
    first.current = stamp;
    if (!stamp) latest.current.stop?.();
    else if (Math.abs(serverNow() - stamp) < 3000) latest.current.play();
  }, [stamp]);
}

const envelope = (ctx, out, at, level, rise, fall) => {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(level, at + rise);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + rise + fall);
  gain.connect(out);
  return gain;
};
const tone = (ctx, to, type, hz, at, long, level = 1) => {
  const source = ctx.createOscillator();
  const gain = ctx.createGain();
  source.type = type;
  source.frequency.setValueAtTime(hz, at);
  gain.gain.value = level;
  source.connect(gain).connect(to);
  source.start(at);
  source.stop(at + long);
  return source;
};
// The overtones of each voice: [times the pitch, level, how long it rings].
const voices = {
  piano: { rise: 0.004, parts: [[1, 0.5, 1.9], [2, 0.24, 1.3], [3, 0.12, 0.9], [4, 0.06, 0.6], [5, 0.03, 0.4]] },
  xylophone: { rise: 0.002, parts: [[1, 0.6, 0.5], [3, 0.22, 0.18], [6, 0.06, 0.07]] },
};
export function playNote({ ctx, out }, hz, at, length = 0.6, voice = "piano", level = 0.5) {
  if (voices[voice]) {
    const { rise, parts } = voices[voice];
    // High strings ring for a shorter time.
    const short = Math.min(1.2, (400 / hz) ** 0.45);
    for (const [times, loud, ring] of parts) if (hz * times < 9000) tone(ctx, envelope(ctx, out, at, loud * level, rise, ring * short), "sine", hz * times, at, rise + ring * short + 0.03);
    return;
  }
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(level * 0.55, at + 0.04);
  gain.gain.setValueAtTime(level * 0.5, at + Math.max(0.05, length - 0.05));
  gain.gain.linearRampToValueAtTime(0, at + length + 0.05);
  gain.connect(out);
  if (voice === "flute") { tone(ctx, gain, "sine", hz, at, length + 0.08); tone(ctx, gain, "triangle", hz * 2, at, length + 0.08, 0.12); } else [[1, 0.6], [2, 0.35], [4, 0.2]].forEach(([times, loud]) => tone(ctx, gain, "sine", hz * times, at, length + 0.08, loud));
}
// The steady tone of a Morse key.
export function playBeep({ ctx, out }, at, length) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(0.35, at + 0.006);
  gain.gain.setValueAtTime(0.35, at + length - 0.006);
  gain.gain.linearRampToValueAtTime(0, at + length);
  gain.connect(out);
  tone(ctx, gain, "sine", 620, at, length + 0.01);
}

// What one hand plays on this screen alone (a drum tapped on the grid, the Morse key) is heard
// on the paired device that has the sound.
let passed = null;
const given = (play) => (value) => {
  const Context = window.AudioContext ?? window.webkitAudioContext;
  if (!Context) return;
  if (!passed) {
    const ctx = new Context();
    passed = { ctx, out: ctx.createGain() };
    passed.out.gain.value = 0.7;
    passed.out.connect(outlet(ctx));
  }
  passed.ctx.resume?.().catch(() => {});
  play(passed, value, passed.ctx.currentTime + 0.01);
};
onCue("drum", given((sound, id, at) => playDrum(sound, id, at)));
onCue("beep", given((sound, length, at) => playBeep(sound, at, Math.min(3, Math.max(0.05, Number(length) || 0)))));

let noise = null;
const hiss = (ctx, out, at, { type, hz, q = 1, level, fall, rise = 0.002 }) => {
  if (noise?.sampleRate !== ctx.sampleRate) {
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let n = 0; n < data.length; n += 1) data[n] = Math.random() * 2 - 1;
  }
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  source.buffer = noise;
  filter.type = type;
  filter.frequency.value = hz;
  filter.Q.value = q;
  source.connect(filter).connect(envelope(ctx, out, at, level, rise, fall));
  source.start(at, Math.random() * 0.4);
  source.stop(at + rise + fall + 0.02);
};
export function playDrum({ ctx, out }, id, at) {
  if (id === "bass") { const drum = tone(ctx, envelope(ctx, out, at, 1, 0.003, 0.34), "sine", 150, at, 0.4); drum.frequency.exponentialRampToValueAtTime(46, at + 0.13); } else if (id === "snare") { hiss(ctx, out, at, { type: "highpass", hz: 1600, level: 0.5, fall: 0.17 }); tone(ctx, envelope(ctx, out, at, 0.4, 0.002, 0.1), "triangle", 190, at, 0.14); } else if (id === "cymbal") hiss(ctx, out, at, { type: "highpass", hz: 7500, level: 0.28, fall: 0.07 });
  else if (id === "clap") [0, 0.012, 0.026].forEach((late) => hiss(ctx, out, at + late, { type: "bandpass", hz: 1400, q: 1.6, level: 0.7, fall: late ? 0.13 : 0.02 }));
  else if (id === "triangle") [[2489, 0.16, 0.9], [5230, 0.1, 0.6], [7460, 0.05, 0.4]].forEach(([hz, level, fall]) => tone(ctx, envelope(ctx, out, at, level, 0.002, fall), "sine", hz, at, fall + 0.05));
  else if (id === "maracas") hiss(ctx, out, at, { type: "bandpass", hz: 5600, q: 1.4, level: 0.32, rise: 0.022, fall: 0.06 });
  else if (id === "darbuka") { const drum = tone(ctx, envelope(ctx, out, at, 0.6, 0.002, 0.16), "sine", 420, at, 0.2); drum.frequency.exponentialRampToValueAtTime(300, at + 0.06); hiss(ctx, out, at, { type: "bandpass", hz: 2600, q: 1, level: 0.22, fall: 0.04 }); }
}
