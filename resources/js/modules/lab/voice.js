import { useEffect, useReducer } from "react";
import { onCue, onSound, relay, soundHere } from "../../sound";

// Reading aloud and listening, with what the browser itself has. Nothing is recorded or kept.

const synth = () => (typeof speechSynthesis === "undefined" || typeof SpeechSynthesisUtterance === "undefined" ? null : speechSynthesis);

export const voicesFor = (lang) => (synth()?.getVoices() ?? []).filter((voice) => voice.lang.toLowerCase().replace("_", "-").startsWith(lang.slice(0, 2).toLowerCase()));

// "none": this browser cannot speak; "missing": it has no voice of this language; "ready".
export function useVoice(lang) {
  const [, draw] = useReducer((n) => n + 1, 0);
  useEffect(() => {
    const all = synth();
    if (!all) return undefined;
    // The list of voices arrives a little after the page.
    all.addEventListener?.("voiceschanged", draw);
    const timer = setTimeout(draw, 800);
    return () => {
      all.removeEventListener?.("voiceschanged", draw);
      clearTimeout(timer);
      hush();
    };
  }, []);
  if (!synth()) return "none";
  return voicesFor(lang).length ? "ready" : "missing";
}

// What is being said: { words, lang, options, base, at, since }; `at` is the last word begun.
// With the sound on another paired device it is said there, and here without a sound, so the
// words still light up as they go and the tool learns when it ends.
let current = null;
function utter(one) {
  const all = synth();
  const { lang, options: { rate = 0.9, voice = null, onWord = null, onEnd = null } } = one;
  // The line before it, if any, has been dropped: what it reports from now on is old.
  const turn = {};
  one.turn = turn;
  one.base = one.at;
  const line = new SpeechSynthesisUtterance(one.words.slice(one.base));
  const voices = voicesFor(lang);
  line.lang = lang;
  line.rate = rate;
  line.volume = soundHere() ? 1 : 0;
  line.voice = voices.find((found) => found.voiceURI === voice) ?? voices.find((found) => found.lang.replace("_", "-") === lang) ?? voices[0] ?? null;
  line.onboundary = (event) => {
    if (one.turn !== turn || (event.name && event.name !== "word")) return;
    one.at = one.base + event.charIndex;
    onWord?.(one.at);
  };
  const end = (well, error) => {
    if (one.turn !== turn) return;
    if (current === one) current = null;
    onEnd?.(well, error);
  };
  line.onend = () => end(true);
  line.onerror = (event) => end(false, event.error);
  all.speak(line);
}

export function hush() {
  if (current) relay("hush", true);
  current = null;
  synth()?.cancel();
}

// Says it now, instead of whatever was being said.
export function speak(words, lang, options = {}) {
  const all = synth();
  if (!all || !words.trim()) return false;
  all.cancel();
  current = { words, lang, options, at: 0, since: Date.now() };
  utter(current);
  relay("say", { words, lang, rate: options.rate });
  return true;
}

onCue("say", ({ words, lang, rate }) => {
  // Said here already: every screen reads it by itself, or it was told by two of them.
  if (!synth() || typeof words !== "string" || !words.trim() || (current?.words.endsWith(words) && Date.now() - current.since < 60000)) return;
  synth().cancel();
  current = { words, lang: String(lang), options: { rate }, at: 0, since: Date.now() };
  utter(current);
});
onCue("hush", () => {
  current = null;
  synth()?.cancel();
});
// The sound went to another device, or came here, in the middle of a line: it goes on there.
onSound(() => {
  if (!current) return;
  const { lang, options: { rate } } = current;
  current.turn = null;
  synth().cancel();
  relay("say", { words: current.words.slice(current.at), lang, rate });
  utter(current);
});

const Recognition = () => (typeof window === "undefined" ? null : window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null);
export const canListen = () => Boolean(Recognition());
// Listens once. `done(text | null, error)` is called a single time.
export function listen(lang, done, onPart) {
  const ear = new (Recognition())();
  let result = "";
  let error = null;
  ear.lang = lang;
  ear.interimResults = true;
  ear.onresult = (event) => {
    result = [...event.results].map((one) => one[0].transcript).join(" ");
    onPart?.(result);
  };
  ear.onerror = (event) => { error = event.error; };
  ear.onend = () => done(result.trim() || null, error);
  ear.start();
  return { stop: () => ear.stop(), drop: () => { ear.onend = null; ear.abort(); } };
}
