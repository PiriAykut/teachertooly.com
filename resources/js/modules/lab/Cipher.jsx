/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./studioarts.css";
import { useEffect, useRef, useState } from "react";
import { PiArrowRightBold, PiBackspaceBold, PiCheckCircleFill, PiEyeBold, PiEyeSlashBold, PiHandTapBold, PiKeyBold, PiPlayBold, PiSpeakerHighBold, PiStopBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas, Handle, TextField } from "../kit/ui";
import useTool from "../kit/useTool";
import { playBeep, useCue, useSpeaker } from "./artsSound";
import { relay } from "../../sound";
import { alphabets, caesar, codes, fromMorse, morseTimes, phrases, signals, toMorse } from "./cipher.logic";
import { flag, oneOf, settings, within } from "./science.logic";
import { Lab, useRedraw } from "./scienceParts";

const words = {
  mode: ["Şifre", "Code"], caesar: ["Sezar Tekerleği", "Caesar Wheel"], morse: ["Mors Alfabesi", "Morse Code"], lang: ["Alfabe", "Alphabet"], tr: ["Türkçe (29 Harf)", "Turkish (29 Letters)"], en: ["İngilizce (26 Harf)", "English (26 Letters)"],
  way: ["İşlem", "Direction"], hide: ["Şifrele", "Encode"], read: ["Çöz", "Decode"], shift: ["Kaydırma (Anahtar)", "Shift (Key)"], message: ["Mesaj", "Message"], secret: ["Şifreli Mesaj", "Secret Message"],
  play: ["Harf Harf Göster", "Show Letter By Letter"], listen: ["Mesajı Çal", "Play The Message"], stop: ["Durdur", "Stop"], quest: ["Gizli Mesaj Ver", "Give A Secret Message"], reveal: ["Mesajı Göster", "Show The Message"], veil: ["Mesajı Gizle", "Hide The Message"], speed: ["Hız", "Speed"], slow: ["Yavaş", "Slow"], normal: ["Orta", "Medium"], fast: ["Hızlı", "Fast"], table: ["Mors Tablosu", "Morse Table"],
  rule: ["{a} harfi {b} olur", "{a} becomes {b}"], ruleText: ["Her harf alfabede {n} harf ileri kaydırılır.", "Every letter moves {n} places on in the alphabet."], ruleBack: ["Her harf alfabede {n} harf geri kaydırılır.", "Every letter moves {n} places back in the alphabet."],
  crack: ["Anahtarı bulun", "Find the key"], crackText: ["İç tekerleği anlamlı bir mesaj çıkana kadar çevirin. Denenecek yalnızca {n} anahtar var.", "Turn the inner wheel until the message makes sense. There are only {n} keys to try."], solved: ["Şifreyi kırdınız!", "You cracked it!"], solvedText: ["Anahtar {n} imiş. Sezar şifresi bu yüzden güvenli değildir.", "The key was {n}. That is why Caesar's cipher is not safe."],
  morseText: ["Nokta kısa, çizgi üç kat uzun sestir.", "A dot is a short sound, a dash three times as long."], morseQuest: ["Dinleyin ve yazın: hangi kelime?", "Listen and write: which word?"],
  wheel: ["Dışta açık harfler, içte şifreli harfler", "Plain letters outside, code letters inside"], turn: ["İç tekerlek, kaydırma {n}", "Inner wheel, shift {n}"], key: ["Mors Anahtarı", "Morse Key"], keyText: ["Kısa basın: nokta. Uzun basın: çizgi. Bırakıp bekleyin: harf biter.", "Short press: dot. Long press: dash. Let go and wait: the letter ends."], dot: ["Nokta", "Dot"], dash: ["Çizgi", "Dash"], letter: ["Harfi Bitir", "End The Letter"], wipe: ["Yazdığını Sil", "Clear What Was Keyed"], keyed: ["Yazdığınız burada görünür.", "What you key appears here."],
  hint: ["İç tekerleği sürükleyin veya kaydırıcıyı kullanın. Açık harf dışta, şifreli harf içtedir.", "Drag the inner wheel or use the slider. The plain letter is outside, its code inside."], note: ["Sezar şifresini Jül Sezar'ın üç harf kaydırarak kullandığı aktarılır. Bugün gizli bilgileri korumaya yetmez; günümüzde çok daha güçlü yöntemler kullanılır. Alfabede bulunmayan işaretler değişmeden kalır. Ç, Ğ, İ, Ö, Ş ve Ü için Türkçede kullanılan Mors kodları verilmiştir.", "Julius Caesar is said to have used a shift of three. Today it protects nothing; far stronger methods are used. Signs that are not in the alphabet stay as they are."],
};
const SPEEDS = { slow: 0.22, normal: 0.13, fast: 0.08 }; // seconds for a dot
const EACH = 0.9; // seconds for a letter
const fields = settings({ mode: oneOf("caesar", "morse"), way: oneOf("hide", "read"), speed: oneOf(...Object.keys(SPEEDS)), veil: flag });
const initial = (lang) => ({ lang: lang === "tr" ? "tr" : "en", mode: "caesar", way: "hide", shift: 3, text: lang === "tr" ? "MERHABA ÇOCUKLAR" : "HELLO EVERYONE", quest: false, run: 0, signal: "SOS", sound: 0, speed: "normal", veil: false, keyed: "" });
const size = (s) => alphabets[s.lang].length;
const clean = (text, max) => text.replace(/[\n\r]/g, " ").slice(0, max);
const lasts = (s) => (s.mode === "caesar" ? [...s.text].length * EACH : morseTimes(s.signal, s.lang).long * SPEEDS[s.speed] + 0.3) * 1000;
const going = (s, now = serverNow()) => { const since = s.mode === "caesar" ? s.run : s.sound; return since > 0 && now - since < lasts(s) && now - since > -5000; };
const pick = (list, not) => { const rest = list.filter((one) => one !== not); return rest[Math.floor(Math.random() * rest.length)]; };
export const def = {
  id: "cipher",
  words,
  quiet: ["play", "stop", "dot", "dash", "letter"],
  initial,
  check: (s) => (fields.check(s) && ["tr", "en"].includes(s.lang) && Number.isInteger(s.shift) && within(s.shift, 0, size(s) - 1) && typeof s.text === "string" && s.text.length <= 60 && typeof s.signal === "string" && s.signal.length <= 24 && typeof s.quest === "boolean" && within(s.run, 0, 1e15) && within(s.sound, 0, 1e15) && typeof s.keyed === "string" && /^[.\- ]{0,120}$/.test(s.keyed) ? s : null),
  reduce(s, action, value) {
    switch (action) {
      case "play": return s.mode === "caesar" ? { ...s, run: serverNow() } : { ...s, sound: serverNow() };
      case "stop": return s.run || s.sound ? { ...s, run: 0, sound: 0 } : s;
      case "text": return typeof value === "string" && clean(value, 60) !== s.text ? { ...s, text: clean(value, 60), quest: false, run: 0 } : s;
      case "signal": return typeof value === "string" && clean(value, 24) !== s.signal ? { ...s, signal: clean(value, 24), sound: 0 } : s;
      case "shift": return Number.isFinite(value) ? { ...s, shift: ((Math.round(value) % size(s)) + size(s)) % size(s) } : s;
      case "quest": {
        if (s.mode === "morse") return { ...s, signal: pick(signals[s.lang], s.signal), veil: true, sound: 0 };
        return { ...s, text: caesar(pick(phrases[s.lang]), 2 + Math.floor(Math.random() * (size(s) - 3)), s.lang), way: "read", shift: 0, quest: true, run: 0 };
      }
      case "dot": case "dash": { const last = s.keyed.split(" ").at(-1); return s.keyed.length < 110 && last.length < 7 ? { ...s, keyed: s.keyed + (action === "dot" ? "." : "-") } : s; }
      case "letter": return s.keyed && !s.keyed.endsWith(" ") ? { ...s, keyed: `${s.keyed} ` } : s;
      case "wipe": return s.keyed ? { ...s, keyed: "" } : s;
      case "lang": return ["tr", "en"].includes(value) && value !== s.lang ? { ...initial(value), mode: s.mode, speed: s.speed } : s;
      case "mode": { const next = fields.put(s, action, value); return next === s ? s : { ...next, run: 0, sound: 0 }; }
      case "way": { const next = fields.put(s, action, value); return next === s ? s : { ...next, text: caesar(s.text, s.way === "hide" ? s.shift : -s.shift, s.lang), quest: false, run: 0 }; }
      default: return fields.put(s, action, value);
    }
  },
  controls(s, w) {
    const on = going(s);
    const roman = s.mode === "caesar";
    return [
      on ? { id: "stop", type: "button", label: w("stop"), icon: PiStopBold, main: true } : { id: "play", type: "button", label: w(roman ? "play" : "listen"), icon: roman ? PiPlayBold : PiSpeakerHighBold, main: true },
      { id: "quest", type: "button", label: w("quest"), icon: PiKeyBold },
      ...fields.controls(s, w, ["mode", roman ? "way" : "speed"]),
      !roman && { id: "veil", type: "toggle", label: w("veil"), value: s.veil },
      !roman && { id: "dot", type: "button", label: w("dot") }, !roman && { id: "dash", type: "button", label: w("dash") }, !roman && { id: "letter", type: "button", label: w("letter"), icon: PiArrowRightBold }, !roman && { id: "wipe", type: "button", label: w("wipe"), icon: PiBackspaceBold, disabled: !s.keyed },
      { id: "lang", type: "choice", label: w("lang"), value: s.lang, options: ["tr", "en"].map((id) => ({ id, label: w(id) })) },
      roman && { id: "shift", type: "step", label: w("shift"), value: s.shift, min: 0, max: size(s) - 1, step: 1 },
      roman ? { id: "text", type: "text", label: w(s.way === "hide" ? "message" : "secret"), value: s.text, max: 60 } : !s.veil && { id: "signal", type: "text", label: w("message"), value: s.signal, max: 24 },
    ];
  },
};

function Wheel({ s, w, act, watching, at }) {
  const letters = alphabets[s.lang];
  const n = letters.length;
  const step = 360 / n;
  const grip = useRef(null);
  // The wheel keeps turning the same way past the end of the alphabet.
  const turn = useRef(s.shift);
  turn.current += ((((s.shift - turn.current) % n) + n * 1.5) % n) - n / 2;
  const turned = Math.round(turn.current);
  turn.current = turned;
  const angleAt = (p) => (Math.atan2(p.y - 190, p.x - 190) * 180) / Math.PI;
  const drag = (kind, p) => {
    if (kind === "down") { const far = Math.hypot(p.x - 190, p.y - 190); if (far > 142 || far < 20) return false; grip.current = { from: angleAt(p), shift: s.shift }; } else if (kind === "move") act("shift", grip.current.shift - Math.round((angleAt(p) - grip.current.from) / step));
    return undefined;
  };
  const wedge = (r1, r2, n2) => { const a = ((n2 - 0.5) * step - 90) * (Math.PI / 180); const b = ((n2 + 0.5) * step - 90) * (Math.PI / 180); return `M${r1 * Math.cos(a)} ${r1 * Math.sin(a)}L${r2 * Math.cos(a)} ${r2 * Math.sin(a)}A${r2} ${r2} 0 0 1 ${r2 * Math.cos(b)} ${r2 * Math.sin(b)}L${r1 * Math.cos(b)} ${r1 * Math.sin(b)}A${r1} ${r1} 0 0 0 ${r1 * Math.cos(a)} ${r1 * Math.sin(a)}Z`; };
  return (
    <Canvas width={380} height={380} label={w("wheel")} onPoint={watching ? undefined : drag} style={{ background: "none", boxShadow: "none" }}>
      <g transform="translate(190 190)">
        <circle r="184" fill="#1d4ed8" />
        {letters.map((letter, k) => <g key={letter}><path d={wedge(143, 180, k)} fill={k === at ? "#fde047" : k % 2 ? "#dbeafe" : "#eff6ff"} /><text transform={`rotate(${k * step}) translate(0 -154)`} textAnchor="middle" style={{ fontSize: 21, fontWeight: 800, fill: "#1e3a8a" }}>{letter}</text></g>)}
        <g className={grip.current ? "" : "lab-ar-move"} style={{ transform: `rotate(${-turned * step}deg)`, cursor: watching ? undefined : "grab" }}>
          <circle r="142" fill="#be123c" />
          {letters.map((letter, k) => <g key={letter}><path d={wedge(102, 139, k)} fill={at !== null && k === (at + s.shift) % n ? "#fde047" : k % 2 ? "#ffe4e6" : "#fff1f2"} /><text transform={`rotate(${k * step}) translate(0 -113)`} textAnchor="middle" style={{ fontSize: 20, fontWeight: 800, fill: "#881337" }}>{letter}</text></g>)}
        </g>
        <circle r="101" fill="#fff" stroke="#be123c" strokeWidth="3" />
        {at === null ? <><text y="2" textAnchor="middle" style={{ fontSize: 46, fontWeight: 800 }}>{s.shift}</text><text y="32" textAnchor="middle" data-soft="" style={{ fontSize: 17 }}>{w("shift").split(" ")[0]}</text></>
          : <>{[[s.way === "hide" ? letters[at] : letters[(at + s.shift) % n], -52, s.way === "hide" ? "#1d4ed8" : "#be123c"], [s.way === "hide" ? letters[(at + s.shift) % n] : letters[at], 52, s.way === "hide" ? "#be123c" : "#1d4ed8"]].map(([letter, x, color]) => <text key={x} x={x} y="18" textAnchor="middle" style={{ fontSize: 56, fontWeight: 800, fill: color }}>{letter}</text>)}<path d="M-16 0H12M4 -9L14 0L4 9" fill="none" stroke="#475569" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></>}
        {!watching && <Handle x={0} y={-82} label={w("turn", { n: s.shift })} onKey={(dx, dy) => act("shift", s.shift - dx - dy)}><path d="M0 -12L9 4H-9Z" fill="#be123c" /></Handle>}
      </g>
    </Canvas>
  );
}

const Code = ({ code, on = null }) => <span className="lab-ar-code">{[...code].map((sign, n) => <i key={n} data-long={sign === "-" || undefined} data-on={on === n || undefined} />)}</span>;

function Caesar({ s, w, act, watching }) {
  const now = serverNow();
  const on = going(s, now);
  const given = [...caesar(s.text, 0, s.lang)];
  const made = [...caesar(s.text, s.way === "hide" ? s.shift : -s.shift, s.lang)];
  const at = on ? Math.floor((now - s.run) / 1000 / EACH) : null;
  const letters = alphabets[s.lang];
  const plain = s.way === "hide" ? given : made;
  // At rest the wheel shows the first letter as an example.
  const shown = plain[at ?? plain.findIndex((letter) => letters.includes(letter))];
  const solved = s.quest && phrases[s.lang].includes(made.join(""));
  const sample = letters.indexOf(shown);
  const say = solved ? "solved" : s.quest ? "crack" : null;
  return (
    <>
      <p className="lab-sc-say" role="status" data-tone={solved ? "good" : undefined}>{say ? <><b>{solved && <PiCheckCircleFill aria-hidden="true" className="lab-ar-tick" />}{w(say)}</b><span>{w(`${say}Text`, { n: solved ? s.shift : letters.length - 1 })}</span></> : <><b>{w("rule", s.way === "hide" ? { a: "A", b: letters[s.shift] } : { a: letters[s.shift], b: "A" })}</b><span>{w(s.way === "hide" ? "ruleText" : "ruleBack", { n: s.shift })}</span></>}</p>
      <div className="lab-sc-split" style={{ "--side": "20rem" }}>
        <Wheel s={s} w={w} act={act} watching={watching} at={sample < 0 ? null : sample} />
        <div className="lab-sc-side">
          {!watching && <TextField label={w(s.way === "hide" ? "message" : "secret")} value={s.text} max={60} onChange={(text) => act("text", text)} />}
          <p className="lab-ar-tiles" data-way={s.way} data-solved={solved || undefined} lang={s.lang}>{given.map((letter, n) => (letter === " " ? <span key={n} data-space /> : <span key={n} data-on={n === at || undefined}><small>{letter}</small><b>{on && n > at ? "·" : made[n]}</b></span>))}</p>
        </div>
      </div>
    </>
  );
}

function Morse({ s, w, act, watching, speaker }) {
  const now = serverNow();
  const on = going(s, now);
  const unit = SPEEDS[s.speed];
  const { signs, long } = morseTimes(s.signal, s.lang);
  const t = on ? (now - s.sound) / 1000 / unit - 0.15 / unit : -1;
  const k = signs.findIndex((sign) => t >= sign.at && t < sign.at + sign.long);
  const live = k < 0 ? null : signs[k];
  const list = toMorse(s.signal, s.lang);
  const first = live ? signs.findIndex((sign) => sign.n === live.n) : 0;
  const [down, setDown] = useState(false);
  const [table, setTable] = useState(false);
  const press = useRef({ since: 0, timer: null, tone: null });
  useEffect(() => { const now2 = press.current; return () => clearTimeout(now2.timer); }, []);
  const hold = (begin) => {
    const now2 = press.current;
    if (begin === Boolean(now2.since)) return;
    setDown(begin);
    clearTimeout(now2.timer);
    if (begin) {
      now2.since = performance.now();
      speaker.hush();
      const sound = speaker.open();
      if (sound) playBeep(sound, sound.ctx.currentTime + 0.005, 3);
      return;
    }
    relay("beep", (performance.now() - now2.since) / 1000);
    act(performance.now() - now2.since < 230 ? "dot" : "dash");
    now2.since = 0;
    speaker.hush();
    now2.timer = setTimeout(() => act("letter"), 800);
  };
  const lit = Boolean(live) || down;
  const groups = s.keyed.trim().split(" ").filter(Boolean);
  return (
    <>
      <p className="lab-sc-say" role="status"><b>{w(s.veil ? "morseQuest" : "morse")}</b><span>{w("morseText")}</span></p>
      <div className="lab-ar-lamp">
        <svg viewBox="0 0 150 168" aria-hidden="true">
          {lit && <circle cx="75" cy="70" r="70" fill="#fde047" opacity=".35" />}
          <path d="M75 20a48 48 0 0 1 30 86c-6 5 -8 10 -8 16H53c0 -6 -2 -11 -8 -16a48 48 0 0 1 30 -86Z" fill={lit ? "#fde047" : "#e2e8f0"} stroke={lit ? "#ca8a04" : "#94a3b8"} strokeWidth="4" />
          <path d="M60 100L66 74L75 86L84 74L90 100" fill="none" stroke={lit ? "#b45309" : "#94a3b8"} strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M54 130H96M56 140H94M62 150H88" stroke="#64748b" strokeWidth="7" strokeLinecap="round" />
        </svg>
        <div>
          <p className="lab-ar-morse" lang={s.lang}>{list.map(({ letter, code }, n) => (letter === " " ? <span key={n} data-space /> : <span key={n} data-on={live?.n === n || undefined}><b>{s.veil ? "?" : letter}</b>{code && <Code code={code} on={live?.n === n ? k - first : null} />}</span>))}</p>
          <svg viewBox={`0 0 ${Math.max(1, long)} 2`} preserveAspectRatio="none" className="lab-ar-strip" aria-hidden="true">{signs.map((sign) => <rect key={sign.at} x={sign.at} width={sign.long} height="2" fill={t >= sign.at ? "#d97706" : "#94a3b8"} />)}</svg>
        </div>
      </div>
      <div className="lab-ar-keyer">
        {!watching && <button type="button" aria-label={w("key")} data-down={down || undefined} onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); hold(true); }} onPointerUp={() => hold(false)} onPointerCancel={() => hold(false)} onContextMenu={(event) => event.preventDefault()}
          onKeyDown={(event) => { if ((event.key === " " || event.key === "Enter") && !event.repeat) { event.preventDefault(); hold(true); } }} onKeyUp={(event) => { if (event.key === " " || event.key === "Enter") hold(false); }} onBlur={() => hold(false)}><PiHandTapBold aria-hidden="true" />{w("key")}</button>}
        <div><p>{groups.length ? groups.map((code, n) => <span key={n}><b>{n === groups.length - 1 && !s.keyed.endsWith(" ") ? "…" : fromMorse(code, s.lang)}</b><Code code={code} /></span>) : <small>{w("keyed")}</small>}</p><small>{w("keyText")}</small></div>
      </div>
      {!watching && <button type="button" className="chip lab-ar-start" aria-expanded={table} onClick={() => setTable(!table)}>{table ? <PiEyeSlashBold aria-hidden="true" /> : <PiEyeBold aria-hidden="true" />}{w("table")}</button>}
      {(table || watching) && <div className="lab-ar-table" lang={s.lang}>{[...alphabets[s.lang], ..."1234567890"].map((letter) => <span key={letter}><b>{letter}</b><Code code={codes[s.lang][letter]} /></span>)}</div>}
    </>
  );
}

export default function Cipher() {
  const tool = useTool(def);
  const { state: s, act, w, watching } = tool;
  const speaker = useSpeaker();
  useRedraw(going(s));
  useCue(s.mode === "morse" ? s.sound : 0, () => {
    speaker.hush();
    const sound = speaker.open();
    if (sound) morseTimes(s.signal, s.lang).signs.forEach((sign) => playBeep(sound, sound.ctx.currentTime + 0.15 + sign.at * SPEEDS[s.speed], sign.long * SPEEDS[s.speed]));
  }, speaker.hush);
  const parts = { s, w, act, watching };
  return (
    <Lab tool={tool} more={["lang"]} without={["text", "signal", "dot", "dash", "letter"]} hint={s.mode === "caesar" ? w("hint") : null} note={w("note")}
      top={s.mode === "morse" && !s.veil ? <TextField label={w("message")} value={s.signal} max={24} onChange={(text) => act("signal", text)} /> : null}>
      {s.mode === "caesar" ? <Caesar {...parts} /> : <Morse {...parts} speaker={speaker} />}
    </Lab>
  );
}
