/* eslint-disable react-refresh/only-export-components */
import { useState } from "react";
import { PiArrowBendDownRightBold, PiCaretDownBold, PiCaretUpBold, PiChalkboardTeacherDuotone, PiCheckBold, PiHandPalmDuotone, PiMegaphoneBold, PiPlusBold, PiXBold } from "react-icons/pi";
import { playEffect } from "../../utils/sounds";
import { IconButton, Stage } from "../kit/ui";
import useTool from "../kit/useTool";
import { cleanNames, exampleNames, isWhole, soundNames, text } from "./logic";
import { namesFold, useClassNames, useFolds } from "./parts";

const words = {
  now: ["Sıradaki", "Now"], empty: ["Sıra Boş", "No One Is Waiting"], emptyHint: ["Sıraya almak için aşağıdaki isimlere dokunun.", "Tap the names below to add them to the queue."],
  next: ["Sıradakini Çağır", "Call The Next One"], finish: ["İşi Bitti", "Finished"], pass: ["Sırasını Ertele", "Let The Next One Go First"], add: ["Sıraya Al", "Add To The Queue"], clear: ["Sırayı Boşalt", "Empty The Queue"], clearAsk: ["Sıradaki herkes çıkarılsın mı?", "Take everyone out of the queue?"],
  sound: ["Çağırma Sesi", "Calling Sound"], mode: ["Ne İçin?", "What For?"], speak: ["Söz", "Speaking"], help: ["Yardım", "Help"], waiting: ["Bekleyen", "Waiting"], count: ["{n} kişi", "{n} waiting"], up: ["{c}: öne al", "{c}: move up"], down: ["{c}: geri al", "{c}: move down"], out: ["{c}: sıradan çıkar", "{c}: take out"],
  other: ["Listede Olmayan Bir İsim", "A Name Not On The List"], names: ["Sınıf Listesi", "Class List"], title: ["Öğrenci Sırası", "Student Queue"],
};
const MOST = 40;
const isName = (name) => typeof name === "string" && name.length > 0 && name.length <= 60;
const swap = (list, a, b) => list.map((one, n) => (n === a ? list[b] : n === b ? list[a] : one));

export const def = {
  id: "studentqueue",
  words,
  initial: (lang) => {
    const names = exampleNames(lang);
    return { names, queue: [names[7], names[1], names[12]], now: names[4], served: 1, sound: true, mode: "help" };
  },
  check: (s) => (soundNames(s.names) && Array.isArray(s.queue) && s.queue.length <= MOST && s.queue.every(isName) && new Set(s.queue).size === s.queue.length && (s.now === null || isName(s.now)) && isWhole(s.served, 0, 9999) && typeof s.sound === "boolean" && ["speak", "help"].includes(s.mode) ? s : null),
  reduce(s, action, value) {
    const call = () => (s.queue.length ? { ...s, now: s.queue[0], queue: s.queue.slice(1), served: Math.min(9999, s.served + 1) } : s);
    const put = (name) => {
      const clean = text(name, 60).trim();
      return !clean || s.queue.includes(clean) || s.queue.length >= MOST ? s : { ...s, queue: [...s.queue, clean], now: s.now === clean ? null : s.now };
    };
    switch (action) {
      case "next": return call();
      case "finish": return s.now === null ? s : { ...s, now: null };
      // Whoever was called is not ready: the next one goes, and they come right after.
      case "pass": return s.now === null || !s.queue.length || s.queue.includes(s.now) ? s : { ...s, now: s.queue[0], queue: [s.now, ...s.queue.slice(1)] };
      case "add": return put(s.names[value]);
      case "write": return put(value);
      case "out": return s.queue.includes(value) ? { ...s, queue: s.queue.filter((name) => name !== value) } : s;
      case "up": return isWhole(value, 1, s.queue.length - 1) ? { ...s, queue: swap(s.queue, value, value - 1) } : s;
      case "down": return isWhole(value, 0, s.queue.length - 2) ? { ...s, queue: swap(s.queue, value, value + 1) } : s;
      case "sound": return { ...s, sound: Boolean(value) };
      case "mode": return ["speak", "help"].includes(value) && value !== s.mode ? { ...s, mode: value } : s;
      case "clear": return s.queue.length || s.now !== null ? { ...s, queue: [], now: null } : s;
      case "names": {
        const names = cleanNames(value);
        if (!names.length || names.join("\n") === s.names.join("\n")) return s;
        // The example's queue goes with the example's names.
        const gone = s.names.filter((name) => !names.includes(name));
        return { ...s, names, queue: s.queue.filter((name) => !gone.includes(name)), now: gone.includes(s.now) ? null : s.now };
      }
      default: return s;
    }
  },
  controls: (s, w) => {
    const free = s.names.map((name, id) => ({ id, label: name })).filter(({ label }, n) => !s.queue.includes(label) && s.now !== label && s.names.indexOf(label) === n);
    return [
      { id: "next", type: "button", label: w("next"), icon: PiMegaphoneBold, main: true, disabled: !s.queue.length },
      { id: "finish", type: "button", label: w("finish"), icon: PiCheckBold, disabled: s.now === null },
      { id: "pass", type: "button", label: w("pass"), icon: PiArrowBendDownRightBold, disabled: s.now === null || !s.queue.length || s.queue.includes(s.now) },
      free.length > 0 && { id: "add", type: "choice", label: w("add"), value: null, options: free },
      { id: "mode", type: "choice", label: w("mode"), value: s.mode, options: ["speak", "help"].map((id) => ({ id, label: w(id) })) },
      { id: "sound", type: "toggle", label: w("sound"), value: s.sound },
      { id: "clear", type: "button", label: w("clear"), confirm: w("clearAsk"), disabled: !s.queue.length && s.now === null },
    ];
  },
};

export default function Studentqueue() {
  const tool = useTool(def);
  const { state: s, act, w, watching } = tool;
  useClassNames(tool);
  const [name, setName] = useState("");
  const Icon = s.mode === "help" ? PiChalkboardTeacherDuotone : PiHandPalmDuotone;
  const call = () => {
    act("next");
    if (s.sound) playEffect("dingdong");
  };
  const folds = useFolds([namesFold(w("names"))]);
  return (
    <Stage tool={tool} title={w("title")} controls={["next", "finish", "pass", "add"]} extra={folds.buttons} aside={folds.body}>
      <section className="cb-call" data-empty={s.now === null || undefined}>
        <Icon aria-hidden="true" />
        <div aria-live="polite"><span>{w(s.now === null ? "waiting" : "now")}</span><h3 key={s.now ?? ""}>{s.now ?? (s.queue.length ? w("count", { n: s.queue.length }) : w("empty"))}</h3></div>
      </section>
      {!watching && (
        <div className="kit-controls">
          <button type="button" className="primary-button" disabled={!s.queue.length} onClick={call}><PiMegaphoneBold aria-hidden="true" />{w("next")}</button>
          {s.now !== null && <button type="button" className="chip" onClick={() => act("finish")}><PiCheckBold aria-hidden="true" />{w("finish")}</button>}
          {s.now !== null && s.queue.length > 0 && <button type="button" className="chip" onClick={() => act("pass")}><PiArrowBendDownRightBold aria-hidden="true" />{w("pass")}</button>}
        </div>
      )}
      <ol className="cb-queue">
        {s.queue.map((one, n) => (
          <li key={one} data-first={n === 0 || undefined}>
            <b>{n + 1}</b><span>{one}</span>
            {!watching && <>
              <IconButton Icon={PiCaretUpBold} label={w("up", { c: one })} disabled={!n} onClick={() => act("up", n)} />
              <IconButton Icon={PiCaretDownBold} label={w("down", { c: one })} disabled={n === s.queue.length - 1} onClick={() => act("down", n)} />
              <IconButton Icon={PiXBold} label={w("out", { c: one })} onClick={() => act("out", one)} />
            </>}
          </li>
        ))}
      </ol>
      {!s.queue.length && <p className="kit-note">{w("emptyHint")}</p>}
      {!watching && (
        <>
          <div className="cb-pick tool-control" role="group" aria-label={w("add")}>
            {s.names.map((one, n) => !s.queue.includes(one) && s.now !== one && s.names.indexOf(one) === n && <button key={n} type="button" className="chip" onClick={() => act("add", n)}>{one}</button>)}
          </div>
          <form className="kit-row cb-tight tool-control" onSubmit={(event) => { event.preventDefault(); act("write", name); setName(""); }}>
            <input className="tool-input" value={name} maxLength={60} placeholder={w("other")} aria-label={w("other")} onChange={(event) => setName(event.target.value)} />
            <IconButton Icon={PiPlusBold} label={w("add")} type="submit" disabled={!name.trim()} />
          </form>
        </>
      )}
    </Stage>
  );
}
