import { useEffect, useRef } from "react";
import { serverNow } from "../../pair";
import { stillness, useFrame } from "../kit/ui";
import { levelOf, processes, processesOf } from "./anatomy.logic";
import { useSpeaker } from "./artsSound";

// What the body sounds like, made from the movement itself: heart, breath and bowels are heard
// together when they are shown together, by themselves or under the hand on a slider.
const heard = ["heart", "lungs", "bowel"];
export const soundsOf = (list) => processesOf(list).filter((id) => heard.includes(id));

// A dull knock: a falling tone and a little noise, so that small speakers give it back as well.
function knock({ ctx, out }, noise, { at, from, to, long, gain }) {
  const tone = ctx.createOscillator(), level = ctx.createGain();
  tone.type = "triangle";
  tone.frequency.setValueAtTime(from, at);
  tone.frequency.exponentialRampToValueAtTime(to, at + long);
  level.gain.setValueAtTime(0.0001, at);
  level.gain.exponentialRampToValueAtTime(gain, at + 0.012);
  level.gain.exponentialRampToValueAtTime(0.0001, at + long);
  tone.connect(level).connect(out);
  tone.start(at);
  tone.stop(at + long + 0.02);
  if (!noise) return;
  const thud = ctx.createBufferSource(), low = ctx.createBiquadFilter(), soft = ctx.createGain();
  thud.buffer = noise;
  low.type = "lowpass";
  low.frequency.value = from * 2.4;
  soft.gain.setValueAtTime(gain * 0.7, at);
  soft.gain.exponentialRampToValueAtTime(0.0001, at + long * 0.7);
  thud.connect(low).connect(soft).connect(out);
  thud.start(at, Math.random());
  thud.stop(at + long);
}
const noiseOf = (ctx) => {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), data = buffer.getChannelData(0);
  for (let n = 0; n < data.length; n += 1) data[n] = Math.random() * 2 - 1;
  return buffer;
};

export default function useBodySound({ systems, held, sound }) {
  const speaker = useSpeaker();
  const ids = soundsOf(systems);
  const on = sound && ids.length > 0;
  const live = useRef(null);
  useEffect(() => {
    if (!on) return undefined;
    const was = {};
    const begin = () => {
      const now = speaker.open();
      if (!now || live.current?.out === now.out) return;
      const noise = noiseOf(now.ctx), wind = now.ctx.createBufferSource(), shape = now.ctx.createBiquadFilter(), breath = now.ctx.createGain();
      wind.buffer = noise;
      wind.loop = true;
      shape.type = "bandpass";
      shape.Q.value = 0.8;
      breath.gain.value = 0;
      wind.connect(shape).connect(breath).connect(now.out);
      wind.start();
      live.current = { ...now, noise, wind, shape, breath, was };
    };
    begin();
    // A page just opened may only sound after the first press on it.
    window.addEventListener("pointerdown", begin);
    return () => { window.removeEventListener("pointerdown", begin); live.current?.wind.stop(live.current.ctx.currentTime + 0.15); live.current = null; speaker.hush(); };
  }, [on, speaker]);
  useFrame(on, (dt) => {
    const now = live.current;
    if (!now || now.ctx.state !== "running" || !dt) return;
    const at = now.ctx.currentTime, still = stillness();
    const step = (id) => { const level = ids.includes(id) ? levelOf(held, id, serverNow(), still) : processes[id].rest, before = now.was[id] ?? level; now.was[id] = level; return [before, level]; };
    // The valves: "lub" as the heart draws in, "dub" as it lets go.
    const [a, b] = step("heart");
    if (a < 0.5 && b >= 0.5) knock(now, now.noise, { at, from: 92, to: 46, long: 0.17, gain: 0.9 });
    if (a >= 0.5 && b < 0.5) knock(now, now.noise, { at: at + 0.12, from: 128, to: 70, long: 0.11, gain: 0.6 });
    // Air: louder the faster it flows, brighter on its way in. It dies away by itself when no more frames come.
    const [c, d] = step("lungs");
    const flow = (d - c) / dt;
    now.shape.frequency.setTargetAtTime(flow > 0 ? 950 : 520, at, 0.08);
    now.breath.gain.cancelScheduledValues(at);
    now.breath.gain.setTargetAtTime(Math.min(1, Math.abs(flow) / 0.75) * 0.3, at, 0.07);
    now.breath.gain.setTargetAtTime(0, at + 0.25, 0.1);
    const [e, f] = step("bowel");
    if (e !== f && Math.random() < dt * 1.5) { const from = 90 + Math.random() * 90; knock(now, null, { at, from, to: from * (1.4 + Math.random()), long: 0.1 + Math.random() * 0.14, gain: 0.16 }); }
  });
}
