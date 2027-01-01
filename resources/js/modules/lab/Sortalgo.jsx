/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./fields.css";
import { useEffect, useMemo } from "react";
import { PiArrowCounterClockwiseBold, PiFlagCheckeredBold, PiShuffleBold, PiSkipBackBold, PiSkipForwardBold, PiTrophyFill } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import { clamp, elapsed, flag, goodClock, oneOf, range, settings, started, stopped } from "./science.logic";
import { Facts, Lab, runButton, runWords, useRedraw } from "./scienceParts";
import { makeList, methods, orders, stepsOf } from "./sortalgo.logic";

const words = {
  ...runWords, method: ["Yöntem", "Method"], bubble: ["Kabarcık", "Bubble"], selection: ["Seçmeli", "Selection"], insertion: ["Eklemeli", "Insertion"], merge: ["Birleştirmeli", "Merge"], quick: ["Hızlı", "Quick"],
  race: ["Yarıştır", "Race Them"], order: ["Başlangıç Sırası", "Starting Order"], mixed: ["Karışık", "Mixed"], reversed: ["Ters", "Reversed"], nearly: ["Neredeyse Sıralı", "Nearly Sorted"], size: ["Çubuk Sayısı", "Number Of Bars"], speed: ["Hız (adım/s)", "Speed (steps/s)"],
  again: ["Başa Al", "To The Start"], shuffle: ["Yeni Dizi", "New List"], forward: ["Bir Adım İleri", "One Step On"], backward: ["Bir Adım Geri", "One Step Back"],
  compared: ["Karşılaştırma", "Comparisons"], moved: ["Yer Değiştirme", "Moves"], stepN: ["Adım", "Step"], looks: ["Karşılaştırılıyor", "Comparing"], moves: ["Yer Değiştiriyor", "Moving"], right: ["Yerini Buldu", "In Its Place"], pivot: ["Pivot", "Pivot"], best: ["En Küçük", "Smallest So Far"],
  sorted: ["Sıralandı!", "Sorted!"], waiting: ["Hazır: Başlat’a basın.", "Ready: press Start."],
  sayLook: ["{a} ile {b} karşılaştırılıyor.", "Comparing {a} and {b}."], sayMove: ["{a} ile {b} yer değiştiriyor.", "{a} and {b} change places."], sayPut: ["{a} yerine yazılıyor.", "{a} is put in its place."],
  bubbleText: ["Komşu çubuklar karşılaştırılır, sıra yanlışsa yer değiştirirler. Her turda en büyük sona gider.", "Neighbours are compared and change places if they are the wrong way round. Each round takes the biggest to the end."],
  selectionText: ["Kalanların en küçüğü bulunur ve sıradaki yere konur. Çok karşılaştırır ama az yer değiştirir.", "The smallest of the rest is found and put in the next place. Many comparisons, few moves."],
  insertionText: ["Her çubuk, solundaki sıralı bölümde doğru yerine kadar kaydırılır. Neredeyse sıralı dizide çok hızlıdır.", "Each bar slides left into its place among those already sorted. Very fast on a nearly sorted list."],
  mergeText: ["Dizi ikiye bölünür, parçalar sıralanır ve sırayla birleştirilir.", "The list is split in two, the halves are sorted and then merged in order."],
  quickText: ["Bir pivot seçilir; küçükler soluna, büyükler sağına geçer. Sonra aynı iş iki parçada yapılır.", "A pivot is chosen; smaller ones go to its left, bigger ones to its right. Then the same is done with both parts."],
  raceText: ["Aynı dizi, aynı hız: hangisi daha az adımda bitirir? Çubuk sayısını ve sırayı değiştirip yeniden deneyin.", "Same list, same speed: which one needs the fewest steps? Change the number of bars and the order and try again."],
  scene: ["{name} sıralama: çubuklar", "{name} sort: the bars"], steps: ["{n} adım", "{n} steps"],
  note: ["Her karşılaştırma ve her yer değiştirme bir adım sayılır. Bilgisayarda bunların süresi aynı olmayabilir. Karışık büyük dizilerde kabarcık, seçmeli ve eklemeli sıralamanın işi n² ile, birleştirmeli ve hızlı sıralamanın işi yaklaşık n·log n ile artar. Birleştirmeli sıralamada “yer değiştirme” bir çubuğun yerine yazılmasıdır.", "Every comparison and every move counts as one step; in a computer they may not take equally long. For big mixed lists the work of bubble, selection and insertion sort grows with n², that of merge and quick sort roughly with n·log n. In merge sort a “move” means writing a bar into its place."],
};
const fields = settings({ method: oneOf(...methods), order: oneOf(...orders), race: flag, size: range(6, 24), speed: range(1, 30) });
const memo = new Map();
const traceOf = (method, list) => {
  const key = `${method}:${list}`;
  if (!memo.has(key)) { if (memo.size > 24) memo.clear(); memo.set(key, stepsOf(method, list)); }
  return memo.get(key);
};
const lengthOf = (s) => (s.race ? Math.max(...methods.map((one) => traceOf(one, s.list).length)) : traceOf(s.method, s.list).length) - 1;
const placeOf = (s, now) => clamp(Math.floor(elapsed(s.clock, now, s.speed)), 0, lengthOf(s));
export const def = {
  id: "sortalgo",
  words,
  initial: () => ({ method: "bubble", order: "mixed", race: false, size: 10, speed: 3, list: [6, 3, 9, 1, 8, 4, 10, 2, 7, 5], clock: started(stopped(4), serverNow()) }),
  check: (s) => (fields.check(s) && Array.isArray(s.list) && s.list.length === s.size && [...s.list].sort((a, b) => a - b).every((one, n) => one === n + 1) && goodClock(s.clock) && s.clock.at >= 0 ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    const place = placeOf(s, now);
    const anew = (more) => { const next = { ...s, ...more }; return { ...next, list: makeList(next.size, next.order), clock: stopped(0) }; };
    switch (action) {
      case "start": return s.clock.since !== null && place < lengthOf(s) ? s : { ...s, clock: started(stopped(place >= lengthOf(s) ? 0 : place), now) };
      case "pause": return s.clock.since === null ? s : { ...s, clock: stopped(place) };
      case "forward": return { ...s, clock: stopped(Math.min(lengthOf(s), place + 1)) };
      case "backward": return { ...s, clock: stopped(Math.max(0, place - 1)) };
      case "again": return { ...s, clock: stopped(0) };
      case "place": return Number.isInteger(value) && value >= 0 ? { ...s, clock: stopped(Math.min(lengthOf(s), value)) } : s;
      case "shuffle": return anew({});
      case "order": case "size": { const next = fields.put(s, action, value); return next === s || !Number.isInteger(next.size) ? s : anew(next); }
      case "speed": { const next = fields.put(s, action, value); return next === s ? s : { ...next, clock: s.clock.since === null ? s.clock : started(stopped(place), now) }; }
      case "method": { const next = fields.put(s, action, value); return next === s && !s.race ? s : { ...next, race: false, clock: started(stopped(0), now) }; }
      case "race": { const next = fields.put(s, action, value); return next === s ? s : { ...next, speed: value ? Math.max(8, s.speed) : Math.min(5, s.speed), clock: started(stopped(0), now) }; }
      default: return s;
    }
  },
  controls(s, w) {
    const place = placeOf(s, serverNow());
    const over = place >= lengthOf(s);
    return [
      runButton(w, s.clock.since !== null && !over),
      { id: "backward", type: "button", label: w("backward"), icon: PiSkipBackBold, disabled: place <= 0 }, { id: "forward", type: "button", label: w("forward"), icon: PiSkipForwardBold, disabled: over },
      { id: "again", type: "button", label: w("again"), icon: PiArrowCounterClockwiseBold, disabled: place <= 0 }, { id: "shuffle", type: "button", label: w("shuffle"), icon: PiShuffleBold },
      ...fields.controls(s, w, ["method", "race", "order", "size", "speed"]).map((item) => (item.id === "method" && s.race ? { ...item, value: "" } : item)),
    ];
  },
};

const inks = { plain: ["#93c5fd", "#3b82f6"], look: ["#fde047", "#eab308"], move: ["#fb7185", "#e11d48"], fixed: ["#86efac", "#22a559"], pivot: ["#c4b5fd", "#7c3aed"] };
function Bars({ step, width, height, numbers, id }) {
  const n = step.a.length;
  const gap = n > 16 ? 3 : 6;
  const wide = (width - gap) / n - gap;
  const top = numbers ? 34 : 4;
  return (
    <g>
      <defs>{Object.entries(inks).map(([name, [light, dark]]) => <linearGradient key={name} id={`lab-fi-s${id}-${name}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={light} /><stop offset="1" stopColor={dark} /></linearGradient>)}</defs>
      {step.span && !step.over && <rect x={step.span[0] * (wide + gap)} width={(step.span[1] - step.span[0] + 1) * (wide + gap) + gap} height={height} rx="8" fill="#e0e7ff" opacity=".6" />}
      {step.a.map((value, at) => {
        const kind = step.move.includes(at) ? "move" : step.look.includes(at) && step.pivot !== at ? "look" : step.pivot === at || step.best === at ? "pivot" : step.fixed.includes(at) ? "fixed" : "plain";
        const tall = ((height - top - 4) * value) / n;
        // Kept by its value: a bar that changes places slides there.
        return <g key={value} className="lab-fi-bar" style={{ transform: `translate(${gap + at * (wide + gap)}px, 0)` }}><rect y={height - tall} width={wide} height={tall} rx={Math.min(7, wide / 3)} fill={`url(#lab-fi-s${id}-${kind})`} />{numbers && <text x={wide / 2} y={height - tall - 7} textAnchor="middle" className="lab-fi-num" data-many={n > 14 || undefined}>{value}</text>}</g>;
      })}
    </g>
  );
}

export default function Sortalgo() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const place = placeOf(s, serverNow());
  const running = s.clock.since !== null && place < lengthOf(s);
  useRedraw(running);
  const ended = s.clock.since !== null && !running && !tool.watching;
  useEffect(() => { if (ended) act("pause"); }, [ended, act]);
  const traces = useMemo(() => (s.race ? methods : [s.method]).map((id) => ({ id, all: traceOf(id, s.list) })), [s.race, s.method, s.list]);
  const { all } = traces[0];
  const step = all[Math.min(place, all.length - 1)];
  const say = step.over ? w("sorted") : step.move.length === 2 ? w("sayMove", { a: step.a[step.move[1]], b: step.a[step.move[0]] }) : step.move.length ? w("sayPut", { a: step.a[step.move[0]] }) : step.look.length ? w("sayLook", { a: step.a[step.look[0]], b: step.a[step.look[1]] }) : w("waiting");
  const ranks = [...traces].sort((a, b) => a.all.length - b.all.length);
  const rankOf = (id) => { const mine = traces.find((one) => one.id === id).all.length; return 1 + ranks.filter((one) => one.all.length < mine).length; };
  const legend = [["look", "looks"], ["move", "moves"], ["fixed", "right"], s.method === "quick" && ["pivot", "pivot"], s.method === "selection" && ["pivot", "best"]].filter(Boolean);
  return (
    <Lab tool={tool} drag={{ x: { label: w("stepN"), value: place, set: (n) => act("place", n), min: 0, max: lengthOf(s), step: 1 } }} more={s.race ? [] : ["order"]} note={w("note")}>
      <p className="lab-sc-say" role="status"><span>{w(s.race ? "raceText" : `${s.method}Text`)}</span></p>
      {s.race ? (
        <div className="lab-fi-race">
          {traces.map(({ id, all: list }) => {
            const now = list[Math.min(place, list.length - 1)];
            return (
              <figure key={id} data-over={now.over || undefined}>
                <figcaption><b>{w(id)}</b>{now.over ? <span data-first={rankOf(id) === 1 || undefined}>{rankOf(id) === 1 ? <PiTrophyFill aria-hidden="true" /> : <PiFlagCheckeredBold aria-hidden="true" />}{`${rankOf(id)}.`}</span> : null}<em>{w("steps", { n: Math.min(place, list.length - 1) })}</em></figcaption>
                <Canvas width={240} height={118} label={w("scene", { name: w(id) })}><Bars step={now} width={240} height={118} id={id} /></Canvas>
              </figure>
            );
          })}
          <div className="lab-fi-rank">{ranks.map(({ id, all: list }) => <p key={id} data-out={place < list.length - 1 || undefined}><b>{place >= list.length - 1 ? `${rankOf(id)}.` : "–"}</b><span>{w(id)}</span><em>{place >= list.length - 1 ? list.length - 1 : "…"}</em></p>).sort((a, b) => (a.props["data-out"] ? 1 : 0) - (b.props["data-out"] ? 1 : 0))}</div>
        </div>
      ) : (
        <>
          <p className="lab-fi-say" data-over={step.over || undefined}>{say}</p>
          <Canvas width={760} height={262} label={w("scene", { name: w(s.method) })}>
            <rect width="760" height="262" fill="#f8fafc" />
            <g transform="translate(20 12)"><Bars step={step} width={720} height={242} numbers id="one" /></g>
          </Canvas>
          <p className="lab-fi-legend">{legend.map(([ink, name]) => <span key={name}><i style={{ background: inks[ink][1] }} />{w(name)}</span>)}</p>
          <Facts items={[{ label: w("stepN"), value: `${place} / ${all.length - 1}` }, { label: w("compared"), value: step.c, color: inks.look[1] }, { label: w("moved"), value: step.m, color: inks.move[1] }]} />
        </>
      )}
    </Lab>
  );
}
