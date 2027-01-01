import { onCue, outlet, relay } from "../sound";
import { echoes } from "../soundTarget";

// Classroom sound effects, made on the spot with the Web Audio API: no sound files to
// download, so they work offline and start the instant a button is touched.
// Each effect schedules its notes on `out` starting at time `at` and returns how long it lasts.

const noiseOf = (ctx) => {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  return buffer;
};

// One note: quick attack, optional hold, then it fades. `to` slides the pitch (a kick drum).
const tone = (ctx, out, { type = "sine", freq, to, at, attack = 0.005, hold = 0, decay, gain }) => {
  const oscillator = ctx.createOscillator();
  const level = ctx.createGain();
  const end = at + attack + hold + decay;
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(freq, at);
  if (to) oscillator.frequency.exponentialRampToValueAtTime(to, end);
  level.gain.setValueAtTime(0.0001, at);
  level.gain.exponentialRampToValueAtTime(gain, at + attack);
  level.gain.setValueAtTime(gain, at + attack + hold);
  level.gain.exponentialRampToValueAtTime(0.0001, end);
  oscillator.connect(level).connect(out);
  oscillator.start(at);
  oscillator.stop(end + 0.05);
};

// A short burst of filtered noise: a clap, a snare hit, a cymbal.
const burst = (ctx, out, noise, { at, decay, gain, filter = "bandpass", freq, q = 1 }) => {
  const source = ctx.createBufferSource();
  const shape = ctx.createBiquadFilter();
  const level = ctx.createGain();
  source.buffer = noise;
  shape.type = filter;
  shape.frequency.value = freq;
  shape.Q.value = q;
  level.gain.setValueAtTime(gain, at);
  level.gain.exponentialRampToValueAtTime(0.0001, at + decay);
  source.connect(shape).connect(level).connect(out);
  source.start(at, Math.random() * (noise.duration - decay - 0.1));
  source.stop(at + decay + 0.02);
};

// Softens buzzy waves (saw, square) so they sound like a horn or a buzzer, not a modem.
const through = (ctx, out, cutoff) => {
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = cutoff;
  filter.connect(out);
  return filter;
};

export const effects = {
  // A room clapping: a couple of hundred single claps that swell and die away.
  applause(ctx, out, at) {
    const noise = noiseOf(ctx);
    const length = 2.6;
    for (let i = 0; i < 180; i += 1) {
      const when = Math.random() * (length - 0.2);
      const swell = Math.min(1, when / 0.25) * Math.min(1, (length - when) / 0.9);
      burst(ctx, out, noise, { at: at + when, decay: 0.05 + Math.random() * 0.04, gain: (0.3 + Math.random() * 0.5) * swell, freq: 900 + Math.random() * 1700, q: 0.8 + Math.random() * 1.2 });
    }
    return length;
  },

  // A hand bell struck three times; the last one rings out.
  bell(ctx, out, at) {
    [0, 0.25, 0.5].forEach((delay, index) => {
      const ring = index === 2 ? 1 : 0.35;
      [[1, 0.28, 1.3], [2.76, 0.12, 0.8], [5.4, 0.05, 0.4]].forEach(([ratio, gain, decay]) => {
        tone(ctx, out, { freq: 1760 * ratio, at: at + delay, decay: decay * ring, gain });
      });
    });
    return 2;
  },

  // A snare roll that builds, then one big hit with a cymbal.
  drumroll(ctx, out, at) {
    const noise = noiseOf(ctx);
    for (let when = 0; when < 1.5; when += 0.05) {
      const build = 0.1 + 0.2 * (when / 1.5);
      const hit = at + when + Math.random() * 0.008;
      burst(ctx, out, noise, { at: hit, decay: 0.06, gain: build * 1.6, filter: "highpass", freq: 1800 });
      tone(ctx, out, { type: "triangle", freq: 190, at: hit, decay: 0.05, gain: build * 0.5 });
    }
    const end = at + 1.6;
    burst(ctx, out, noise, { at: end, decay: 0.25, gain: 0.5, freq: 2500, q: 0.7 });
    burst(ctx, out, noise, { at: end, decay: 1.2, gain: 0.22, filter: "highpass", freq: 7000 });
    tone(ctx, out, { freq: 130, to: 45, at: end, decay: 0.3, gain: 0.6 });
    return 2.9;
  },

  // Three quick rising notes.
  correct(ctx, out, at) {
    [[784, 0, 0.18], [1047, 0.09, 0.18], [1319, 0.18, 0.55]].forEach(([freq, delay, decay]) => {
      tone(ctx, out, { type: "triangle", freq, at: at + delay, decay, gain: 0.28 });
      tone(ctx, out, { freq: freq * 2, at: at + delay, decay: decay * 0.6, gain: 0.06 });
    });
    return 0.8;
  },

  // A low double buzz.
  wrong(ctx, out, at) {
    const soft = through(ctx, out, 1200);
    [[0, 0.18], [0.28, 0.34]].forEach(([delay, hold]) => {
      tone(ctx, soft, { type: "sawtooth", freq: 147, at: at + delay, hold, decay: 0.05, gain: 0.22 });
      tone(ctx, soft, { type: "sawtooth", freq: 139, at: at + delay, hold, decay: 0.05, gain: 0.22 });
    });
    return 0.75;
  },

  // "Ta-da!": two pick-up notes and a bright chord.
  fanfare(ctx, out, at) {
    const brass = through(ctx, out, 2400);
    [0, 0.14].forEach((delay) => tone(ctx, brass, { type: "sawtooth", freq: 392, at: at + delay, hold: 0.07, decay: 0.05, gain: 0.2 }));
    [523, 659, 784, 1047].forEach((freq) => tone(ctx, brass, { type: "sawtooth", freq, at: at + 0.28, attack: 0.02, hold: 0.65, decay: 0.55, gain: 0.13 }));
    return 1.6;
  },

  // The three rising chimes of a public announcement.
  attention(ctx, out, at) {
    [523, 659, 784].forEach((freq, index) => {
      tone(ctx, out, { freq, at: at + index * 0.32, decay: 1, gain: 0.3 });
      tone(ctx, out, { freq: freq * 2, at: at + index * 0.32, decay: 0.5, gain: 0.07 });
    });
    return 1.8;
  },

  // The classic electric school bell ("zırr"): a hammer striking a metal dome over and
  // over, about twenty times a second, for two seconds.
  ring(ctx, out, at) {
    const noise = noiseOf(ctx);
    const length = 2.3;
    const strikes = Math.round(length * 21);
    for (let i = 0; i < strikes; i += 1) {
      const when = at + i / 21 + (Math.random() - 0.5) * 0.004;
      const swell = Math.min(1, (i + 1) / 3) * (i > strikes - 4 ? (strikes - i) / 4 : 1);
      // A bell dome's partials are not in tune with each other; that gives the metal its clang.
      [[1180, 0.18], [2530, 0.11], [3410, 0.07], [4720, 0.045]].forEach(([freq, gain]) => {
        tone(ctx, out, { type: "triangle", freq: freq * (1 + (Math.random() - 0.5) * 0.004), at: when, attack: 0.002, decay: 0.09, gain: gain * swell });
      });
      burst(ctx, out, noise, { at: when, decay: 0.015, gain: 0.08 * swell, freq: 5200, q: 1.5 });
    }
    return length;
  },

  // A doorbell's two notes, high then low.
  dingdong(ctx, out, at) {
    [[659, 0], [523, 0.55]].forEach(([freq, delay]) => {
      tone(ctx, out, { freq, at: at + delay, decay: 1.6, gain: 0.32 });
      tone(ctx, out, { freq: freq * 2.01, at: at + delay, decay: 0.7, gain: 0.07 });
      tone(ctx, out, { freq: freq * 3, at: at + delay, decay: 0.35, gain: 0.03 });
    });
    return 2.3;
  },

  // The Westminster chimes of a clock tower: two four-note phrases on tubular bells.
  westminster(ctx, out, at) {
    const notes = [415.3, 370, 329.6, 246.9, 329.6, 370, 415.3, 329.6];
    notes.forEach((freq, index) => {
      const when = at + index * 0.62 + (index >= 4 ? 0.45 : 0);
      const last = index === 3 || index === 7;
      tone(ctx, out, { freq, at: when, decay: last ? 2.4 : 1.3, gain: 0.26 });
      tone(ctx, out, { freq: freq * 2.76, at: when, decay: 0.5, gain: 0.05 });
      tone(ctx, out, { freq: freq * 5.4, at: when, decay: 0.2, gain: 0.025 });
    });
    return 6.6;
  },

  // A gong: one deep stroke that swells a little and rings on for a long time.
  gong(ctx, out, at) {
    const noise = noiseOf(ctx);
    [[98, 0.3, 4.5], [147, 0.14, 3.6], [211, 0.1, 3], [297, 0.07, 2.2], [419, 0.05, 1.6]].forEach(([freq, gain, decay]) => {
      tone(ctx, out, { freq, to: freq * 0.985, at, attack: 0.03, decay, gain });
    });
    burst(ctx, out, noise, { at, decay: 0.35, gain: 0.12, freq: 500, q: 0.7 });
    return 4.6;
  },

  // A referee's whistle: a short blast and a long one, with the trill of the pea inside.
  whistle(ctx, out, at) {
    const noise = noiseOf(ctx);
    [[0, 0.22], [0.36, 0.7]].forEach(([delay, length]) => {
      const start = at + delay;
      const end = start + length;
      const oscillator = ctx.createOscillator();
      const trill = ctx.createOscillator();
      const depth = ctx.createGain();
      const level = ctx.createGain();
      oscillator.frequency.value = 2850;
      trill.frequency.value = 38;
      depth.gain.value = 180;
      trill.connect(depth).connect(oscillator.frequency);
      level.gain.setValueAtTime(0.0001, start);
      level.gain.exponentialRampToValueAtTime(0.16, start + 0.02);
      level.gain.setValueAtTime(0.16, end - 0.04);
      level.gain.exponentialRampToValueAtTime(0.0001, end);
      oscillator.connect(level).connect(out);
      oscillator.start(start);
      trill.start(start);
      oscillator.stop(end + 0.05);
      trill.stop(end + 0.05);
      burst(ctx, out, noise, { at: start, decay: length, gain: 0.05, freq: 3000, q: 2 });
    });
    return 1.1;
  },

  // An alarm clock: two groups of four beeps.
  timeup(ctx, out, at) {
    const soft = through(ctx, out, 3000);
    for (let group = 0; group < 2; group += 1) {
      for (let beep = 0; beep < 4; beep += 1) {
        tone(ctx, soft, { type: "square", freq: 1175, at: at + group * 0.9 + beep * 0.16, hold: 0.08, decay: 0.03, gain: 0.15 });
      }
    }
    return 1.7;
  },
};

let context;
let output;
// For an effect that is already being heard: it takes its time, without a sound.
let silence;
const heard = echoes();

const ready = () => {
  if (!context) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    context = new AudioContext();
    // A limiter, so effects played on top of each other never crackle.
    const limiter = context.createDynamicsCompressor();
    output = context.createGain();
    output.gain.value = 0.9;
    output.connect(limiter).connect(outlet(context));
    silence = context.createGain();
    silence.gain.value = 0;
    silence.connect(context.destination);
  }
  if (context.state === "suspended") context.resume();
};

// Plays an effect now and returns its length in seconds, or 0 when the browser has no sound.
// With the sound on another paired device, it is played there.
export function playEffect(id) {
  try {
    ready();
    const again = heard.own(id);
    relay("effect", id);
    return effects[id](context, again ? silence : output, context.currentTime + 0.03);
  } catch {
    return 0;
  }
}

onCue("effect", (id, from) => {
  if (!Object.hasOwn(effects, id) || heard.given(id, from)) return;
  try {
    ready();
    effects[id](context, output, context.currentTime + 0.03);
  } catch {
    // No sound in this browser.
  }
});

// Like playEffect, but the sound can be cut off mid-way: returns { length, stop }.
export function startEffect(id) {
  try {
    ready();
    const gate = context.createGain();
    gate.connect(heard.own(id) ? silence : output);
    relay("effect", id);
    const length = effects[id](context, gate, context.currentTime + 0.03);
    return {
      length,
      stop: () => {
        const now = context.currentTime;
        gate.gain.setValueAtTime(gate.gain.value, now);
        gate.gain.linearRampToValueAtTime(0, now + 0.08);
        setTimeout(() => gate.disconnect(), 200);
      },
    };
  } catch {
    return { length: 0, stop: () => {} };
  }
}
