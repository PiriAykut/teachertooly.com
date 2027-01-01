/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useRef, useState } from "react";
import { PiArrowCounterClockwiseBold, PiFloppyDiskBold, PiListBold, PiPencilSimpleBold, PiPlayBold, PiStopBold, PiTrashBold, PiXBold } from "react-icons/pi";
import "./language.css";
import Modal from "../../components/Modal";
import { serverNow } from "../../pair";
import { playEffect } from "../../utils/sounds";
import { AskButton, IconButton, Stage, TextField } from "../kit/ui";
import useTool from "../kit/useTool";
import { countWords, isWhole, newId, text, wordsAMinute } from "./language";

const words = {
  start: ["Okumayı Başlat", "Start Reading"], stop: ["Okumayı Bitir", "Stop Reading"], again: ["Yeniden Oku", "Read Again"], guide: ["Takip", "Guide"], off: ["Kapalı", "Off"], word: ["Kelime", "Word"], line: ["Kelime Grubu", "Word Group"],
  pace: ["Takip Hızı (Kelime / Dk.)", "Guide Speed (Words / Min.)"], limit: ["Süre Sınırı", "Time Limit"], none: ["Yok", "None"], min: ["{n} Dk.", "{n} Min."], size: ["Yazı Boyu", "Text Size"], passage: ["Metin", "Passage"],
  time: ["Süre", "Time"], read: ["Okunan Kelime", "Words Read"], speed: ["Dakikada Kelime", "Words A Minute"], total: ["Metindeki Kelime", "Words In The Text"], tapLast: ["Hepsi okunmadıysa okunan son kelimeye dokunun.", "If not everything was read, tap the last word that was."], hint: ["Başlatın; okuma bitince durdurun.", "Press start, and stop when the reading ends."],
  edit: ["Metni Düzenle", "Edit Text"], title: ["Başlık", "Title"], results: ["Kayıtlar", "Results"], name: ["Öğrenci (İsteğe Bağlı)", "Student (Optional)"], save: ["Sonucu Kaydet", "Save Result"], noName: ["İsimsiz", "No Name"], drop: ["{c}: kaydı sil", "{c}: delete this result"], dropAll: ["Tüm Kayıtları Sil", "Delete All Results"], dropAsk: ["Bütün okuma kayıtları silinsin mi?", "Delete all the reading results?"],
  resultsNote: ["Kayıtlar yalnız bu araçta tutulur, izleme ekranlarına gönderilmez. Hız tek başına iyi okumayı göstermez; anlama ve akıcılıkla birlikte değerlendirin.", "Results stay in this tool and are not sent to screens that only watch. Speed alone does not show good reading; look at understanding and flow, too."], noResults: ["Henüz kayıt yok. Bir okumadan sonra “Sonucu Kaydet” ile ekleyin.", "Nothing saved yet. Add one with “Save Result” after a reading."], row: ["{n} kelime / dk.", "{n} words / min."],
  wipe: ["Sonucu Temizle", "Clear Result"],
  ready1: ["Kısa", "Short"], ready2: ["Orta", "Medium"], ready3: ["Uzun", "Long"],
};
const passages = {
  tr: [
    ["Rüzgârın Mektubu", "Sabah pencereyi açınca içeri sarı bir yaprak girdi. Elif yaprağı eline aldı. Üstünde ince damarlar vardı. “Bu bir mektup,” dedi kardeşine. “Rüzgâr bize sonbaharın geldiğini yazmış.” Kardeşi güldü ve yaprağı defterinin arasına koydu. Kışın defteri açtıklarında o sabahı yeniden hatırladılar."],
    ["Fırıncı Dede", "Mahallenin fırını her sabah herkesten önce uyanırdı. Fırıncı Dede hamuru yoğurur, kapının önündeki kediye de küçük bir parça ekmek ayırırdı. Bir sabah fırının ışığı yanmadı. Kedi kapıda bekledi, sonra evleri tek tek dolaşıp miyavladı. Komşular merak edip fırına geldiler. Dede hastaydı, yatağından kalkamıyordu. Biri çorba pişirdi, biri hamuru yoğurdu, çocuklar da ekmekleri dağıttı. Üç gün sonra dede iyileşti. O günden sonra fırının önünde iki kap durdu: biri kedi için, biri de teşekkür yazıları için."],
    ["Denizin Dibindeki Işık", "Deniz, yazı dedesinin sahil kasabasında geçiriyordu. Dedesi eskiden fener bekçisiydi. Akşamları birlikte kayalıklara oturur, uzaktan geçen gemileri sayarlardı. Bir gece suyun içinde mavi mavi parlayan noktalar gördüler. Deniz korkuyla geri çekildi. Dedesi gülümseyip elini suya daldırdı; parmaklarının çevresi ışıkla doldu. “Bunlar gözle görülemeyecek kadar küçük canlılar,” dedi. “Su hareket edince ışık çıkarırlar.” Deniz de elini suya soktu. Her dokunuşunda küçük yıldızlar yanıp sönüyordu. O gece defterine uzun uzun yazdı. Ertesi yıl okulda en sevdiği konu sorulduğunda hiç düşünmeden cevap verdi: denizin altındaki yaşam. Dedesine bir mektup gönderdi ve mektubun sonuna şunu ekledi: “Sen gemilere yol gösterdin, bana da ne olmak istediğimi.”"],
  ],
  en: [
    ["A Letter From The Wind", "When Lily opened the window, a yellow leaf flew in. She held it in her hand and looked at its thin lines. “This is a letter,” she told her brother. “The wind is telling us that autumn is here.” He laughed and put the leaf inside his notebook. In winter they opened the notebook and remembered that morning."],
    ["The Old Baker", "The bakery woke up before anyone else in the street. Every morning the old baker made the dough and saved a small piece of bread for the cat at the door. One day the light in the bakery stayed off. The cat waited, and then went from house to house and called. The neighbours were worried and came to look. The baker was ill and could not get up. One of them made soup, one made the dough, and the children carried the bread around. Three days later the baker was well again. Since then two bowls have stood by the door: one for the cat, and one for thank-you notes."],
    ["Light In The Sea", "Mia spent the summer with her grandfather in a small town by the sea. Long ago he had looked after the lighthouse. In the evenings they sat on the rocks and counted the ships far away. One night they saw blue spots shining in the water. Mia stepped back in fear. Her grandfather smiled and put his hand into the sea, and his fingers filled with light. “These are living things, too small for us to see,” he said. “They shine when the water moves.” Mia put her hand in as well, and little stars went on and off each time she touched the water. That night she wrote in her notebook for a long time. The next year, when her teacher asked what she liked best, she did not need to think: life under the sea. She sent her grandfather a letter and ended it with these words: “You showed the ships their way, and you showed me mine.”"],
  ],
};
const LONGEST = 1800000;
const piecesOf = (passage) => passage.split(/(\s+)/).filter(Boolean);
const still = { started: null, elapsed: 0, last: null };
// How long it has gone on, never more than its limit.
const spent = (s, now) => Math.min(s.limit ? s.limit * 60000 : LONGEST, Math.max(0, s.started === null ? s.elapsed : now - s.started));
const readOf = (s) => s.last ?? countWords(s.text);
const goodResult = (one) => typeof one.id === "string" && typeof one.name === "string" && one.name.length <= 60 && isWhole(one.words, 0, 5000) && Number.isFinite(one.seconds) && one.seconds > 0;

export const def = {
  id: "readingspeed",
  words,
  initial: (lang) => {
    const [title, passage] = passages[lang === "tr" ? "tr" : "en"][1];
    return { title, text: passage, size: 3, guide: "word", pace: 90, limit: 0, ...still, readers: [] };
  },
  secret: true,
  view: (s) => ({ ...s, readers: [] }),
  check: (s) => (typeof s.title === "string" && s.title.length <= 100 && typeof s.text === "string" && s.text.length <= 8000 && isWhole(s.size, 1, 5) && ["off", "word", "line"].includes(s.guide) && isWhole(s.pace, 20, 400) && [0, 1, 2, 3].includes(s.limit)
    && (s.started === null || Number.isFinite(s.started)) && Number.isFinite(s.elapsed) && s.elapsed >= 0 && s.elapsed <= LONGEST && (s.last === null || isWhole(s.last, 1, 5000)) && Array.isArray(s.readers) && s.readers.length <= 200 && s.readers.every(goodResult) ? s : null),
  quiet: ["end"],
  reduce(s, action, value) {
    switch (action) {
      case "start": return s.started !== null || !countWords(s.text) ? s : { ...s, ...still, started: serverNow() };
      case "stop": case "end": return s.started === null ? s : { ...s, started: null, elapsed: spent(s, serverNow()) };
      case "again": return s.started === null && !s.elapsed ? s : { ...s, ...still };
      case "guide": return ["off", "word", "line"].includes(value) ? { ...s, guide: value } : s;
      // A new speed in the middle of reading would make the guide jump: it starts with the next reading.
      case "pace": return isWhole(value, 20, 400) && s.started === null ? { ...s, pace: value } : s;
      case "limit": return [0, 1, 2, 3].includes(value) && s.started === null ? { ...s, ...still, limit: value } : s;
      case "size": return isWhole(value, 1, 5) ? { ...s, size: value } : s;
      case "title": return { ...s, title: text(value, 100) };
      case "text": return { ...s, ...still, text: text(value, 8000) };
      case "passage": return Array.isArray(value) ? { ...s, ...still, title: text(value[0], 100), text: text(value[1], 8000) } : s;
      case "last": return s.started === null && s.elapsed && isWhole(value, 1, countWords(s.text)) ? { ...s, last: value === countWords(s.text) ? null : value } : s;
      case "save": return s.elapsed < 1000 || s.readers.length >= 200 ? s : { ...s, readers: [...s.readers, { id: newId(), name: text(value, 60).trim(), words: readOf(s), seconds: Math.round(s.elapsed) / 1000 }] };
      case "drop": return s.readers.some((one) => one.id === value) ? { ...s, readers: s.readers.filter((one) => one.id !== value) } : s;
      case "dropAll": return s.readers.length ? { ...s, readers: [] } : s;
      default: return s;
    }
  },
  controls: (s, w) => [
    s.started !== null ? { id: "stop", type: "button", label: w("stop"), icon: PiStopBold, main: true } : { id: "start", type: "button", label: w(s.elapsed ? "again" : "start"), icon: PiPlayBold, main: true, disabled: !countWords(s.text) },
    s.started === null && s.elapsed > 0 && { id: "again", type: "button", label: w("wipe"), icon: PiArrowCounterClockwiseBold },
    { id: "guide", type: "choice", label: w("guide"), value: s.guide, options: ["off", "word", "line"].map((id) => ({ id, label: w(id) })) },
    { id: "pace", type: "step", label: w("pace"), value: s.pace, min: 20, max: 400, step: 10, disabled: s.started !== null },
    { id: "limit", type: "choice", label: w("limit"), value: s.limit, options: [0, 1, 2, 3].map((id) => ({ id, label: id ? w("min", { n: id }) : w("none") })) },
    { id: "size", type: "step", label: w("size"), value: s.size, min: 1, max: 5 },
    s.started === null && s.elapsed > 0 && { id: "speed", type: "info", label: w("speed"), value: String(wordsAMinute(readOf(s), s.elapsed / 1000)) },
  ],
};
export default function Readingspeed() {
  const tool = useTool(def);
  const { state: s, act, w, lang, locale, watching } = tool;
  const [, draw] = useState(0);
  const [panel, setPanel] = useState(null);
  const [name, setName] = useState("");
  const box = useRef(null);
  const running = s.started !== null;
  const now = serverNow();
  const ms = spent(s, now);
  const over = running && ms >= (s.limit ? s.limit * 60000 : LONGEST);
  useEffect(() => {
    if (!running) return undefined;
    const timer = setInterval(() => draw((n) => n + 1), 100);
    return () => clearInterval(timer);
  }, [running]);
  useEffect(() => {
    if (!over) return;
    if (s.limit) playEffect("bell");
    if (!watching) act("end");
  }, [over, watching, act, s.limit]);
  const pieces = useMemo(() => {
    let n = 0;
    return piecesOf(s.text).map((piece) => (/[\p{L}\p{N}]/u.test(piece) ? { piece, n: (n += 1) } : { piece, n: 0 }));
  }, [s.text]);
  const total = countWords(s.text);
  const minutesPace = (ms / 60000) * s.pace;
  const at = running && s.guide !== "off" ? Math.min(total, Math.floor(minutesPace) + 1) : 0;
  const group = s.guide === "line" ? 3 : 1;
  const from = at ? Math.floor((at - 1) / group) * group + 1 : 0;
  // The guide's word stays in the middle of a long passage.
  useEffect(() => {
    const one = from && box.current?.querySelector(`[data-n="${from}"]`);
    if (one) box.current.scrollTop = one.offsetTop - box.current.clientHeight / 2;
  }, [from]);
  const finished = !running && s.elapsed > 0;
  const read = readOf(s);
  const seconds = ms / 1000;
  const one = new Intl.NumberFormat(locale, { maximumFractionDigits: 1, minimumFractionDigits: 1 });
  const time = `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
  return (
    <Stage tool={tool} title={s.title}
      extra={<>
        <button type="button" className="chip" aria-pressed={panel === "edit"} onClick={() => setPanel(panel === "edit" ? null : "edit")}><PiPencilSimpleBold aria-hidden="true" />{w("edit")}</button>
        <button type="button" className="chip" onClick={() => setPanel("results")}><PiListBold aria-hidden="true" />{w("results")}{s.readers.length ? ` (${s.readers.length})` : ""}</button>
      </>}
      aside={<>
        {finished && s.elapsed >= 1000 && (
          <form className="kit-row ln-save" onSubmit={(event) => { event.preventDefault(); act("save", name); setName(""); setPanel("results"); }}>
            <input className="tool-input" value={name} maxLength={60} placeholder={w("name")} aria-label={w("name")} onChange={(event) => setName(event.target.value)} />
            <button type="submit" className="chip"><PiFloppyDiskBold aria-hidden="true" />{w("save")}</button>
          </form>
        )}
        {panel === "edit" && (
          <div className="kit-card ln-fold">
            <div className="kit-controls">{passages[lang === "tr" ? "tr" : "en"].map((passage, n) => <button key={n} type="button" className="chip" aria-pressed={s.text === passage[1]} onClick={() => act("passage", passage)}>{w(`ready${n + 1}`)}</button>)}</div>
            <TextField label={w("title")} value={s.title} max={100} onChange={(next) => act("title", next)} />
            <TextField label={`${w("passage")} · ${total}`} area rows={6} max={8000} value={s.text} onChange={(next) => act("text", next)} />
          </div>
        )}
      </>}>
      <div className="ln-meter" data-running={running || undefined}>
        <p><small>{w("time")}</small><b role="timer">{time}</b></p>
        <p><small>{w(finished ? "read" : "total")}</small><b>{finished ? read : total}</b></p>
        <p data-main=""><small>{w("speed")}</small><b>{finished ? wordsAMinute(read, s.elapsed / 1000) : "–"}</b></p>
      </div>
      <article ref={box} className="ln-passage" data-size={s.size}>
        {s.title && <h3>{s.title}</h3>}
        <p>
          {pieces.map(({ piece, n }, key) => (!n ? piece : (
            <span key={key} data-n={n} data-on={(from && n >= from && n < from + group) || undefined} data-past={(from && n < from) || undefined} data-last={(finished && s.last === n) || undefined} data-unread={(finished && n > read) || undefined}
              onClick={finished && !watching ? () => act("last", n) : undefined}>{piece}</span>
          )))}
        </p>
      </article>
      {!watching && !running && <p className="tool-hint">{w(finished ? "tapLast" : "hint")}</p>}
      {panel === "results" && !watching && (
        <Modal title={w("results")} onClose={() => setPanel(null)}>
          <p className="tool-hint">{w("resultsNote")}</p>
          {!s.readers.length && <p className="kit-empty">{w("noResults")}</p>}
          <ul className="ln-results">
            {s.readers.map((item) => (
              <li key={item.id}><span>{item.name || w("noName")}<small>{`${item.words} · ${one.format(item.seconds)} sn`.replace("sn", lang === "tr" ? "sn." : "sec.")}</small></span><b>{w("row", { n: wordsAMinute(item.words, item.seconds) })}</b><IconButton Icon={PiXBold} label={w("drop", { c: item.name || w("noName") })} onClick={() => act("drop", item.id)} /></li>
            ))}
          </ul>
          {s.readers.length > 0 && <AskButton label={w("dropAll")} ask={w("dropAsk")} className="secondary-button" onYes={() => act("dropAll")}><PiTrashBold aria-hidden="true" />{w("dropAll")}</AskButton>}
        </Modal>
      )}
    </Stage>
  );
}
