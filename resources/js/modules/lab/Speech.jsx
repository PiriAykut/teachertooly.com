/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useRef, useState } from "react";
import { PiArrowLeftBold, PiArrowRightBold, PiEarDuotone, PiMicrophoneBold, PiMicrophoneDuotone, PiPencilSimpleBold, PiPlayBold, PiPlusBold, PiSpeakerHighBold, PiSpeakerSlashDuotone, PiStopBold } from "react-icons/pi";
import "./language.css";
import Modal from "../../components/Modal";
import { serverNow } from "../../pair";
import { Field, Stage, TextField } from "../kit/ui";
import useTool from "../kit/useTool";
import { heardWords, isWhole, linesOf, text } from "./language";
import { canListen, hush, listen, speak, useVoice, voicesFor } from "./voice";

const words = {
  say: ["Cümleyi Seslendir", "Read This Sentence"], all: ["Hepsini Oku", "Read Everything"], stop: ["Sustur", "Stop"], next: ["Sonraki Cümle", "Next Sentence"], prev: ["Önceki Cümle", "Previous Sentence"], rate: ["Okuma Hızı", "Reading Speed"], slow: ["Yavaş", "Slow"], normal: ["Normal", "Normal"], fast: ["Hızlı", "Fast"],
  language: ["Metnin Dili", "Language Of The Text"], voice: ["Ses", "Voice"], edit: ["Metni Düzenle", "Edit Text"], passage: ["Metin", "Text"], count: ["{a} / {b}", "{a} / {b}"],
  repeat: ["Sıra Sende", "Your Turn"], listening: ["Dinliyorum…", "Listening…"], done: ["Bitirdim", "I Have Finished"], heard: ["Tarayıcının Duyduğu", "What The Browser Heard"], nothing: ["Bir şey duyulmadı. Mikrofona biraz daha yakın konuşup yeniden deneyin.", "Nothing was heard. Speak a little closer to the microphone and try again."],
  marks: ["Altı çizili kelimeler duyuldu. Bu bir not değildir: Tarayıcı doğru söylenen bir kelimeyi de yanlış anlayabilir.", "The underlined words were heard. This is not a mark: the browser can mishear a word that was said well."],
  add: ["Metne Ekle", "Add To The Text"], blocked: ["Mikrofona izin verilmedi. Tarayıcının adres çubuğundan izin verebilirsiniz.", "The microphone is not allowed. You can allow it from the browser's address bar."], noNet: ["Konuşma tanıma hizmetine ulaşılamadı. İnternet bağlantısını kontrol edin.", "The speech service could not be reached. Check the internet connection."], failed: ["Konuşma tanıma şu an çalışmıyor.", "Speech recognition is not working right now."],
  cannot: ["Bu tarayıcıda konuşma tanıma yok. Dinleyip birlikte tekrar edebilirsiniz; Chrome, Edge ya da Safari’de bu bölüm de açılır.", "This browser has no speech recognition. You can still listen and repeat; it works in Chrome, Edge or Safari."],
  askTitle: ["Mikrofon Hakkında", "About The Microphone"], ask: ["Konuşmayı yazıya tarayıcınız çevirir. Birçok tarayıcı bunun için sesi kendi üreticisinin (örneğin Google, Microsoft ya da Apple) sunucularına gönderir. TeacherTooly sesi kaydetmez, saklamaz ve almaz; duyulan yazı da bu ekran kapanınca silinir. Mikrofon yalnız düğmeye bastığınızda açılır.", "Your browser turns speech into text. Many browsers send the sound to their maker's servers (Google, Microsoft or Apple, for example) to do this. TeacherTooly does not record, keep or receive the sound, and the text that was heard is gone when this screen closes. The microphone opens only when you press the button."],
  agree: ["Anladım, Mikrofonu Aç", "I Understand, Open The Microphone"], cancel: ["Vazgeç", "Cancel"], noVoice: ["Bu cihazda bu dil için ses yok. Cihaz ayarlarından dil sesini ekleyebilir ya da metni siz okuyabilirsiniz.", "This device has no voice for this language. You can add one in the device settings, or read the text yourself."], noSpeech: ["Bu tarayıcı sesli okuyamıyor. Metni siz okuyabilirsiniz.", "This browser cannot read aloud. You can read the text yourself."], auto: ["Otomatik", "Automatic"], online: ["İnternet gerekir", "needs internet"],
  tap: ["Bir cümleye dokununca o cümle okunur.", "Tap a sentence to hear it."],
};
const languages = [["tr-TR", "Türkçe"], ["en-GB", "English (UK)"], ["en-US", "English (US)"], ["de-DE", "Deutsch"], ["fr-FR", "Français"], ["es-ES", "Español"], ["it-IT", "Italiano"], ["ar-SA", "العربية"], ["ru-RU", "Русский"]];
const rates = { slow: 0.65, normal: 0.9, fast: 1.15 };
const examples = {
  tr: "Bir berber bir berbere gel beraber bir berber dükkânı açalım demiş.\nDal sarkar kartal kalkar, kartal kalkar dal sarkar.\nBugün hava çok güzel. Birlikte bahçeye çıkalım mı?",
  en: "She sells sea shells on the sea shore.\nPeter Piper picked a peck of pickled peppers.\nIt is a lovely day. Shall we go out to the garden together?",
};
const MAX = 4000;

export const def = {
  id: "speech",
  words,
  initial: (lang) => ({ lang: lang === "tr" ? "tr-TR" : "en-GB", text: examples[lang === "tr" ? "tr" : "en"], rate: "normal", at: 0, order: null }),
  check: (s) => (languages.some(([id]) => id === s.lang) && typeof s.text === "string" && s.text.length <= MAX && s.rate in rates && isWhole(s.at, 0, Math.max(0, linesOf(s.text).length - 1))
    && (s.order === null || (["say", "all", "stop"].includes(s.order.what) && Number.isFinite(s.order.at))) ? s : null),
  quiet: ["say", "all", "stop", "go", "line"],
  reduce(s, action, value) {
    const size = linesOf(s.text).length;
    // What to do now and since when: so that a phone can make the board speak.
    const order = (what) => ({ what, at: serverNow() });
    switch (action) {
      case "say": case "all": return size ? { ...s, order: order(action) } : s;
      case "stop": return { ...s, order: order("stop") };
      case "next": return s.at < size - 1 ? { ...s, at: s.at + 1, order: null } : s;
      case "prev": return s.at ? { ...s, at: s.at - 1, order: null } : s;
      case "line": return isWhole(value, 0, size - 1) ? { ...s, at: value, order: order("say") } : s;
      // Reading everything has come to the next sentence.
      case "go": return isWhole(value, 0, size - 1) && value !== s.at ? { ...s, at: value } : s;
      case "rate": return value in rates ? { ...s, rate: value } : s;
      case "lang": return languages.some(([id]) => id === value) ? { ...s, lang: value, order: null } : s;
      case "text": {
        const next = text(value, MAX);
        return { ...s, text: next, at: Math.min(s.at, Math.max(0, linesOf(next).length - 1)), order: null };
      }
      default: return s;
    }
  },
  controls: (s, w) => {
    const size = linesOf(s.text).length;
    return [
      { id: "say", type: "button", label: w("say"), icon: PiSpeakerHighBold, main: true, disabled: !size },
      { id: "all", type: "button", label: w("all"), icon: PiPlayBold, disabled: !size },
      { id: "stop", type: "button", label: w("stop"), icon: PiStopBold },
      { id: "prev", type: "button", label: w("prev"), icon: PiArrowLeftBold, disabled: !s.at },
      { id: "next", type: "button", label: w("next"), icon: PiArrowRightBold, disabled: s.at >= size - 1 },
      { id: "rate", type: "choice", label: w("rate"), value: s.rate, options: Object.keys(rates).map((id) => ({ id, label: w(id) })) },
      { id: "lang", type: "choice", label: w("language"), value: s.lang, options: languages.map(([id, label]) => ({ id, label })) },
    ];
  },
};

// The teacher has read where the sound goes; asked once on each device.
const AGREED = "ftt-speech-agreed";
const agreed = () => {
  try {
    return localStorage.getItem(AGREED) === "1";
  } catch {
    return false;
  }
};

export default function Speech() {
  const tool = useTool(def);
  const { state: s, act, w, watching } = tool;
  const status = useVoice(s.lang);
  const lines = useMemo(() => linesOf(s.text), [s.text]);
  const [speaking, setSpeaking] = useState(null);
  const [voice, setVoice] = useState(null);
  const [editing, setEditing] = useState(false);
  const [asking, setAsking] = useState(false);
  const [ear, setEar] = useState({ on: false, text: "", error: null, line: null });
  const open = useRef(null);
  const current = lines[s.at] ?? "";
  const voices = voicesFor(s.lang);
  const ears = canListen();

  // Carries out an order given a moment ago, here or on the phone; an old one stays unsaid.
  const live = useRef(null);
  live.current = { s, lines, voice, act, status };
  const done = useRef(s.order?.at ?? 0);
  useEffect(() => {
    const { order } = s;
    if (watching || !order || order.at <= done.current || serverNow() - order.at > 5000) return;
    done.current = order.at;
    if (order.what === "stop") {
      hush();
      setSpeaking(null);
      return;
    }
    const say = (n) => {
      const now = live.current;
      const line = now.lines[n];
      if (!line || now.status !== "ready") return;
      const going = speak(line, now.s.lang, {
        rate: rates[now.s.rate], voice: now.voice,
        onWord: (from) => setSpeaking({ n, from }),
        onEnd: (well) => {
          // Another order has taken its place: that one goes on.
          if (done.current !== order.at) return;
          if (well && order.what === "all" && n < live.current.lines.length - 1) {
            live.current.act("go", n + 1);
            say(n + 1);
          } else setSpeaking(null);
        },
      });
      if (going) setSpeaking({ n, from: 0 });
    };
    say(order.what === "all" ? 0 : s.at);
    if (order.what === "all") act("go", 0);
  }, [s, watching, act]);
  useEffect(() => () => {
    hush();
    open.current?.drop();
  }, []);

  const start = () => {
    hush();
    setSpeaking(null);
    const line = current;
    setEar({ on: true, text: "", error: null, line });
    try {
      open.current = listen(s.lang, (result, error) => {
        open.current = null;
        const kind = result ? null : ["not-allowed", "service-not-allowed"].includes(error) ? "blocked" : error === "network" ? "noNet" : error && !["no-speech", "aborted"].includes(error) ? "failed" : "nothing";
        setEar({ on: false, text: result ?? "", error: kind, line });
      }, (part) => setEar((old) => ({ ...old, text: part })));
    } catch {
      setEar({ on: false, text: "", error: "failed", line });
    }
  };
  const agree = () => {
    setAsking(false);
    try {
      localStorage.setItem(AGREED, "1");
    } catch {
      // Asked again next time.
    }
    start();
  };
  const hits = ear.line === current && ear.text && !ear.on ? heardWords(current, ear.text, s.lang) : null;
  // The word being said: found by how many letters in the browser has got.
  let passed = 0;
  let nth = -1;
  const big = current.split(/(\s+)/).filter(Boolean).map((piece, key) => {
    const from = passed;
    passed += piece.length;
    if (!/[\p{L}\p{N}]/u.test(piece)) return <span key={key}>{piece}</span>;
    nth += 1;
    const saying = speaking?.n === s.at && speaking.from >= from && speaking.from < passed;
    return <span key={key} data-saying={saying || undefined} data-heard={hits?.[nth] || undefined}>{piece}</span>;
  });
  return (
    <Stage tool={tool} title={w("passage")} controls={["lang"]}
      extra={<button type="button" className="chip" aria-pressed={editing} onClick={() => setEditing(!editing)}><PiPencilSimpleBold aria-hidden="true" />{w("edit")}</button>}
      aside={editing && (
        <div className="kit-card ln-fold">
          <TextField label={w("passage")} area rows={5} max={MAX} value={s.text} onChange={(next) => act("text", next)} />
          <Field label={w("language")}><select className="tool-input" value={s.lang} onChange={(event) => act("lang", event.target.value)}>{languages.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></Field>
          {voices.length > 1 && <Field label={w("voice")}><select className="tool-input" value={voice ?? ""} onChange={(event) => setVoice(event.target.value || null)}><option value="">{w("auto")}</option>{voices.map((one) => <option key={one.voiceURI} value={one.voiceURI}>{one.name}{one.localService ? "" : ` (${w("online")})`}</option>)}</select></Field>}
        </div>
      )}>
      <section className="ln-board ln-speech">
        {lines.length > 1 && <span className="ln-count">{w("count", { a: s.at + 1, b: lines.length })}</span>}
        <p className="ln-said" dir="auto" lang={s.lang.slice(0, 2)}>{big}</p>
        {status !== "ready" && <p className="ln-warn"><PiSpeakerSlashDuotone aria-hidden="true" />{w(status === "none" ? "noSpeech" : "noVoice")}</p>}
        {!watching && ears && (
          <div className="ln-ear" data-on={ear.on || undefined}>
            {ear.on ? <button type="button" className="secondary-button" onClick={() => open.current?.stop()}><PiStopBold aria-hidden="true" />{w("done")}</button>
              : <button type="button" className="secondary-button" disabled={!current} onClick={() => (agreed() ? start() : setAsking(true))}><PiMicrophoneBold aria-hidden="true" />{w("repeat")}</button>}
            {ear.on && <span role="status"><PiMicrophoneDuotone aria-hidden="true" />{w("listening")}</span>}
          </div>
        )}
        {(ear.text || ear.error) && !watching && (
          <div className="ln-heard" role="status">
            {ear.text && <><small><PiEarDuotone aria-hidden="true" />{w("heard")}</small><p dir="auto">{ear.text}</p></>}
            {ear.error && <p>{w(ear.error)}</p>}
            {hits && <small>{w("marks")}</small>}
            {ear.text && !ear.on && <button type="button" className="chip" onClick={() => act("text", `${s.text}\n${ear.text}`)}><PiPlusBold aria-hidden="true" />{w("add")}</button>}
          </div>
        )}
      </section>
      {lines.length > 1 && (
        <ol className="ln-lines" dir="auto">
          {lines.map((line, n) => <li key={n}><button type="button" aria-pressed={n === s.at} disabled={watching} onClick={() => act("line", n)}><PiSpeakerHighBold aria-hidden="true" /><span>{line}</span></button></li>)}
        </ol>
      )}
      {!watching && <p className="tool-hint">{w(ears ? "tap" : "cannot")}</p>}
      {asking && (
        <Modal title={w("askTitle")} onClose={() => setAsking(false)}>
          <p className="kit-ask">{w("ask")}</p>
          <div className="adm-dialog-foot">
            <button type="button" className="secondary-button" onClick={() => setAsking(false)}>{w("cancel")}</button>
            <button type="button" className="primary-button" onClick={agree}><PiMicrophoneBold aria-hidden="true" />{w("agree")}</button>
          </div>
        </Modal>
      )}
    </Stage>
  );
}
