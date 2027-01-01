/* eslint-disable react-refresh/only-export-components */
import "./studioarts.css";
import { useEffect, useReducer } from "react";
import { PiArrowCounterClockwiseBold, PiEraserBold, PiGraduationCapBold, PiPlayBold, PiRecordFill, PiStopBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import { playNote, useCue, useSpeaker } from "./artsSound";
import { hzOf, isBlack, nameOf, songs, stepOf, timesOf } from "./music.logic";
import { colorOf, Keyboard, Note, Staff } from "./musicParts";
import { flag, oneOf, range, settings, within } from "./science.logic";
import { Lab, useNarrow, useRedraw } from "./scienceParts";

const words = {
  voice: ["Ses", "Sound"], piano: ["Piyano", "Piano"], organ: ["Org", "Organ"], flute: ["Flüt", "Flute"], xylophone: ["Ksilofon", "Xylophone"], names: ["Nota Adları", "Note Names"], bpm: ["Hız (Dakikada Vuruş)", "Speed (Beats A Minute)"], high: ["Dar Ekranda İnce Sekizli", "Higher Octave On Small Screens"],
  song: ["Şarkı", "Song"], star: ["Daha Dün Annemizin", "Twinkle Twinkle"], joy: ["Neşeye Övgü", "Ode To Joy"], brother: ["Tembel Çocuk", "Frère Jacques"], lamb: ["Küçük Kuzu", "Mary Had A Little Lamb"],
  listen: ["Şarkıyı Dinle", "Hear The Song"], learn: ["Birlikte Çal", "Play Along"], free: ["Serbest Çal", "Play Freely"], stop: ["Durdur", "Stop"], record: ["Kaydet", "Record"], endRecord: ["Kaydı Bitir", "End Recording"], replay: ["Kaydımı Çal", "Play My Recording"], clear: ["Temizle", "Clear"], hit: ["Nota Çal", "Play A Note"], pick: ["Nota Seçin", "Choose A Note"],
  say: ["Bir tuşa basın", "Press a key"], sayText: ["Çaldığınız notalar porte üzerinde yazılır.", "The notes you play are written on the staff."], now: ["{name}", "{name}"], nowText: ["{hz} Hz", "{hz} Hz"], along: ["Sıradaki nota: {name}", "Next note: {name}"], alongText: ["Turuncu işaretli tuşa basın. {n} / {all}", "Press the key with the orange mark. {n} / {all}"], done: ["Şarkıyı çaldınız!", "You played the song!"], doneText: ["Şimdi kendiniz bir ezgi kaydedin.", "Now record a tune of your own."], recording: ["Kayıt yapılıyor", "Recording"], recordingText: ["{n} nota çalındı.", "{n} notes played."], playing: ["Çalıyor", "Playing"], scene: ["Porte ve çalınan notalar", "Staff with the notes played"], keys: ["Piyano klavyesi", "Piano keyboard"],
  note: ["Klavyede orta do'dan iki sekizli yukarıya 25 tuş vardır. Siyah tuşlar burada diyez (♯) olarak yazılır; aynı tuş bir sonraki notanın bemolüdür. Bilgisayar klavyesinde A S D F G H J K beyaz, W E T Y U siyah tuşlardır. Birlikte çalarken süreler denetlenmez. Ses tarayıcıda üretilir, gerçek çalgının kaydı değildir.", "The keyboard has 25 keys, two octaves up from middle C. Black keys are written as sharps here; each is also the flat of the note above. On a computer keyboard A S D F G H J K are white keys and W E T Y U black ones. Playing along does not check how long you hold. The sound is made by the browser, not recorded from an instrument."],
};
const [LOW, HIGH, KEEP] = [60, 84, 14];
const fields = settings({ voice: oneOf("piano", "organ", "flute", "xylophone"), names: flag, song: oneOf(...Object.keys(songs)), bpm: range(50, 180, 5), high: flag });
const keyed = { a: 60, w: 61, s: 62, e: 63, d: 64, f: 65, t: 66, g: 67, y: 68, h: 69, u: 70, j: 71, k: 72 };
const isKey = (midi) => Number.isInteger(midi) && midi >= LOW && midi <= HIGH;
const notesOf = (s) => (s.play?.what === "rec" ? s.rec.map(([midi, at]) => ({ midi, at, long: 0.4 })) : timesOf(songs[s.song], s.bpm));
const sounding = (s, now) => { if (!s.play) return false; const last = notesOf(s).at(-1); return now - s.play.since < (last.at + last.long + 0.3) * 1000 && now - s.play.since > -5000; };
export const def = {
  id: "piano",
  words,
  quiet: ["hit", "listen", "replay", "stop"],
  initial: () => ({ voice: "piano", names: true, high: false, song: "star", bpm: 100, last: [60, 62, 64, 65, 67, 69, 71, 72], hit: null, step: null, rec: [], recording: null, play: null }),
  check: (s) => (fields.check(s) && Array.isArray(s.last) && s.last.length <= KEEP && s.last.every(isKey) && (s.hit === null || (isKey(s.hit.midi) && within(s.hit.at, 0, 1e15))) && (s.step === null || (Number.isInteger(s.step) && within(s.step, 0, songs[s.song].length)))
    && Array.isArray(s.rec) && s.rec.length <= 300 && s.rec.every((one) => Array.isArray(one) && isKey(one[0]) && within(one[1], 0, 3600)) && (s.recording === null || within(s.recording, 0, 1e15)) && (s.play === null || (["song", "rec"].includes(s.play.what) && within(s.play.since, 0, 1e15) && (s.play.what === "song" || s.rec.length))) ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    switch (action) {
      case "hit": {
        if (!isKey(value)) return s;
        const next = { ...s, play: null, hit: { midi: value, at: now }, last: [...s.last, value].slice(-KEEP) };
        if (s.recording !== null && s.rec.length < 300 && now - s.recording < 600000) next.rec = [...s.rec, [value, Math.max(0, now - s.recording) / 1000]];
        if (s.step !== null && songs[s.song][s.step]?.[0] === value) next.step = s.step + 1;
        return next;
      }
      case "listen": return { ...s, play: { what: "song", since: now }, recording: null };
      case "replay": return s.rec.length ? { ...s, play: { what: "rec", since: now }, recording: null } : s;
      case "stop": return s.play ? { ...s, play: null } : s;
      case "learn": return { ...s, step: 0, play: null, recording: null };
      case "free": return s.step === null ? s : { ...s, step: null, play: null };
      case "record": return { ...s, rec: [], recording: now, step: null, play: null, last: [] };
      // The silence before the first note is left out.
      case "endRecord": return s.recording === null ? s : { ...s, recording: null, rec: s.rec.map(([midi, at]) => [midi, Number((at - s.rec[0][1]).toFixed(3))]) };
      case "clear": return s.last.length || s.hit ? { ...s, last: [], hit: null } : s;
      case "song": { const next = fields.put(s, action, value); return next === s ? s : { ...next, step: s.step === null ? null : 0, play: null }; }
      default: { const next = fields.put(s, action, value); return next !== s && action === "bpm" ? { ...next, play: null } : next; }
    }
  },
  controls: (s, w) => [
    sounding(s, serverNow()) ? { id: "stop", type: "button", label: w("stop"), icon: PiStopBold, main: true } : { id: "listen", type: "button", label: w("listen"), icon: PiPlayBold, main: true },
    s.step === null ? { id: "learn", type: "button", label: w("learn"), icon: PiGraduationCapBold } : { id: "free", type: "button", label: w("free"), icon: PiArrowCounterClockwiseBold },
    s.recording === null ? { id: "record", type: "button", label: w("record"), icon: PiRecordFill } : { id: "endRecord", type: "button", label: w("endRecord"), icon: PiStopBold },
    { id: "replay", type: "button", label: w("replay"), icon: PiPlayBold, disabled: !s.rec.length || s.recording !== null },
    { id: "clear", type: "button", label: w("clear"), icon: PiEraserBold, disabled: !s.last.length && !s.hit },
    ...fields.controls(s, w, ["song", "voice", "names", "high", "bpm"]),
    { id: "hit", type: "choice", label: w("hit"), value: "", options: [{ id: "", label: w("pick") }, ...Array.from({ length: HIGH - LOW + 1 }, (_, n) => ({ id: LOW + n, label: `${nameOf(LOW + n, w.lang === "tr" ? "tr" : "en")} ${4 + Math.floor(n / 12)}` }))] },
  ],
};

export default function Piano() {
  const tool = useTool(def);
  const { state: s, act, w, watching } = tool;
  const lang = tool.lang === "tr" ? "tr" : "en";
  const speaker = useSpeaker();
  const [box, narrow] = useNarrow(620);
  const [, draw] = useReducer((n) => n + 1, 0);
  const now = serverNow();
  const on = sounding(s, now);
  useRedraw(on);
  const at = on ? (now - s.play.since) / 1000 - 0.1 : 0;
  useCue(s.hit?.at ?? null, () => { const sound = speaker.open(); if (sound) playNote(sound, hzOf(s.hit.midi), sound.ctx.currentTime + 0.003, 0.5, s.voice); });
  useCue(s.play?.since ?? null, () => {
    speaker.hush();
    const sound = speaker.open();
    if (sound) notesOf(s).forEach((one) => playNote(sound, hzOf(one.midi), sound.ctx.currentTime + 0.1 + one.at, one.long * 0.92, s.voice));
  }, speaker.hush);
  // A key that was pressed stays lit for a moment.
  const fresh = Boolean(s.hit) && now - s.hit.at < 420 && now - s.hit.at > -2000;
  useEffect(() => { if (!s.hit) return undefined; const timer = setTimeout(draw, 440); return () => clearTimeout(timer); }, [s.hit]);
  const live = on ? notesOf(s).filter((one) => at >= one.at && at < one.at + Math.max(0.18, one.long * 0.92)).map((one) => one.midi) : fresh ? [s.hit.midi] : [];
  // What stands on the staff: the song with its place in it, or the last notes played.
  const song = songs[s.song];
  const following = s.step !== null || (on && s.play.what === "song");
  const step = on ? Math.max(0, notesOf(s).filter((one) => at >= one.at).length - 1) : s.step ?? 0;
  const fit = narrow ? 8 : KEEP;
  const from = following ? Math.max(0, Math.min(song.length - fit, Math.floor(step / (fit - 2)) * (fit - 2))) : 0;
  const shown = following ? song.slice(from, from + fit).map(([midi, beats], n) => ({ midi, beats, color: from + n === step && !(s.step === song.length) ? "#ea580c" : from + n < step || s.step === song.length ? "#16a34a" : "#1e293b" })) : s.last.slice(-fit).map((midi) => ({ midi, beats: 1, color: colorOf(stepOf(midi)) }));
  const width = narrow ? 480 : 828;
  const gap = 13;
  const bottom = 116;
  const spread = (width - 96) / fit;
  const want = s.step !== null && !on ? song[s.step]?.[0] : null;
  const first = narrow && (want ? want > 72 : s.high) ? 35 : 28;
  const say = on ? "playing" : s.recording !== null ? "recording" : s.step !== null ? (want ? "along" : "done") : s.hit ? "now" : "say";
  const name = say === "along" ? nameOf(want, lang) : s.hit ? nameOf(s.hit.midi, lang) : "";
  return (
    <Lab tool={tool} more={["voice", "names", narrow && "high", "bpm"]} without={narrow ? ["hit"] : ["hit", "high"]} note={w("note")}>
      <p className="lab-sc-say" role="status" data-tone={say === "done" ? "good" : undefined}><b>{on ? (s.play.what === "song" ? w(s.song) : w("replay")) : w(say, { name })}</b><span>{on ? w("playing") : w(`${say}Text`, { n: say === "recording" ? s.rec.length : (s.step ?? 0) + 1, all: song.length, hz: s.hit ? Math.round(hzOf(s.hit.midi)) : "" })}</span></p>
      <div ref={box} className="lab-ar-piano" tabIndex={watching ? undefined : 0} role="group" aria-label={w("keys")}
        onKeyDown={(event) => { const midi = keyed[event.key.toLowerCase()]; if (midi && !watching && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) { event.preventDefault(); event.stopPropagation(); act("hit", midi); } }}>
        <Canvas width={width} height={170} label={w("scene")}>
          <Staff x={12} bottom={bottom} width={width - 24} gap={gap} clef="treble" />
          {shown.map(({ midi, beats, color }, n) => <g key={following ? from + n : n}><Note x={84 + spread * (n + 0.5)} step={stepOf(midi)} sharp={isBlack(midi)} clef="treble" bottom={bottom} gap={gap} beats={beats} color={color} label={s.names ? nameOf(midi, lang) : null} labelY={162} size={narrow ? 19 : 17} /></g>)}
        </Canvas>
        <svg viewBox={`-6 -9 ${width + 12} ${narrow ? 232 : 222}`} className="lab-ar-keys" aria-label={w("keys")}>
          <Keyboard from={first} count={narrow ? 8 : 15} width={width} height={narrow ? 215 : 205} lang={lang} names={s.names} size={narrow ? 23 : 20} mark={want} onPress={watching ? null : (midi) => act("hit", midi)} lit={(midi) => (live.includes(midi) ? colorOf(stepOf(midi)) : null)} />
        </svg>
      </div>
    </Lab>
  );
}
