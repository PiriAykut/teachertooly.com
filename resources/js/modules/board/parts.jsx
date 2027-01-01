/* eslint-disable react-refresh/only-export-components */
// What the class tools of Board share: the class list, moments that arrive, a folding editor.
import { useEffect, useReducer, useRef, useState } from "react";
import { PiUsersThreeBold } from "react-icons/pi";
import "./board.css";
import ClassListBar from "../../components/ClassListBar";
import useClassList, { parseNames } from "../../hooks/useClassList";
import { serverNow } from "../../pair";
import { useWords } from "../kit/useTool";
import { cleanNames } from "./logic";

const words = {
  names: ["Sınıf Listesi", "Class List"], count: ["{n} öğrenci", "{n} students"],
  hint: ["Her satıra bir isim yazın. Liste, İsim Seçici ve Grup Oluşturucu ile ortaktır.", "One name on each line. The list is shared with Name Picker and Group Maker."],
  sample: ["Şu an örnek isimler görünüyor. Kendi sınıfınızı buraya yazın.", "These are example names. Write your own class here."],
};

// The class list goes into the tool when it changes (and when the tool opens), not the other
// way round: names of a saved work, or of another device, stay as they are.
export function useClassNames(tool) {
  const [list] = useClassList();
  const act = useRef(tool.act);
  act.current = tool.act;
  const { watching } = tool;
  useEffect(() => {
    const names = cleanNames(parseNames(list));
    if (!watching && names.length) act.current("names", names);
  }, [list, watching]);
}

export function NamesEditor() {
  const w = useWords(words);
  const [list, setList] = useClassList();
  const count = parseNames(list).length;
  return (
    <div className="kit-card cb-names">
      <label className="kit-field">
        <span className="kit-label">{w("names")}{count ? ` · ${w("count", { n: count })}` : ""}</span>
        <textarea className="tool-input" rows={6} value={list} onChange={(event) => setList(event.target.value)} />
      </label>
      <p className="tool-hint">{w(count ? "hint" : "sample")}</p>
      <ClassListBar />
    </div>
  );
}

// Buttons that open one editor at a time under the tool. `parts`: [{ id, label, Icon, body }]
export function useFolds(parts) {
  const [open, setOpen] = useState(null);
  const list = parts.filter(Boolean);
  return {
    buttons: list.map(({ id, label, Icon }) => <button key={id} type="button" className="chip" aria-expanded={open === id} aria-pressed={open === id} onClick={() => setOpen(open === id ? null : id)}><Icon aria-hidden="true" />{label}</button>),
    body: list.find((one) => one.id === open)?.body() ?? null,
  };
}
export const namesFold = (label) => ({ id: "names", label, Icon: PiUsersThreeBold, body: () => <NamesEditor /> });

// Draws again as the seconds go by while `running`, in step with the clock that counts.
export function useSeconds(running, every = 250) {
  const [, draw] = useReducer((n) => n + 1, 0);
  useEffect(() => {
    if (!running) return undefined;
    const timer = setInterval(draw, every);
    return () => clearInterval(timer);
  }, [running, every]);
}

// Calls `then` once when the moment `ends` arrives while the tool is open. A moment already
// past when it opens makes no noise.
export function useMoment(ends, then) {
  const latest = useRef(then);
  latest.current = then;
  useEffect(() => {
    if (ends === null) return undefined;
    const wait = ends - serverNow();
    if (wait <= 0) return undefined;
    const timer = setTimeout(() => latest.current(), Math.min(wait + 20, 2 ** 31 - 1));
    return () => clearTimeout(timer);
  }, [ends]);
}
