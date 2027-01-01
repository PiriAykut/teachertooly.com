/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useMemo, useRef } from "react";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import { configuration, electronsOf, elements, findElements, kinds, uses } from "./periodic.data";
import { oneOf, quizGood, quizNext, quizPick, quizStart, range, settings } from "./science.logic";
import { Lab, QuizBar, quizControls, quizWords, useNumber } from "./scienceParts";
import { pick } from "../../words";

const words = {
  ...quizWords,
  search: ["Element Ara", "Search"], z: ["Atom Numarası", "Atomic Number"], colour: ["Renklendirme", "Colour By"], kind: ["Sınıf", "Category"], state: ["Fiziksel Hâl", "State"], block: ["Blok", "Block"], filter: ["Süz", "Filter"], all: ["Tümü", "All"],
  alkali: ["Alkali Metal", "Alkali Metal"], alkaline: ["Toprak Alkali Metal", "Alkaline Earth Metal"], transition: ["Geçiş Metali", "Transition Metal"], post: ["Diğer Metal", "Other Metal"], metalloid: ["Yarı Metal", "Metalloid"], nonmetal: ["Ametal", "Nonmetal"], halogen: ["Halojen", "Halogen"], noble: ["Soy Gaz", "Noble Gas"], lanthanide: ["Lantanit", "Lanthanide"], actinide: ["Aktinit", "Actinide"], unknown: ["Özellikleri Bilinmiyor", "Properties Unknown"],
  solid: ["Katı", "Solid"], liquid: ["Sıvı", "Liquid"], gas: ["Gaz", "Gas"], unknownState: ["Kesin Bilinmiyor", "Not Known For Sure"], s: ["s Bloğu", "s Block"], p: ["p Bloğu", "p Block"], d: ["d Bloğu", "d Block"], f: ["f Bloğu", "f Block"],
  mass: ["Atom Kütlesi", "Atomic Mass"], group: ["Grup", "Group"], period: ["Periyot", "Period"], shells: ["Katman Elektronları", "Electrons In Shells"], config: ["Elektron Dizilimi", "Electron Configuration"], table: ["Periyodik tablo", "Periodic table"], atom: ["{name} atomunun katman modeli", "Shell model of an atom of {name}"],
  none: ["Bu aramaya uyan element yok.", "No element matches the search."], hint: ["Bir elemente dokunun ya da ok tuşlarıyla gezinin.", "Tap an element or move with the arrow keys."],
  note: ["Atom kütleleri IUPAC değerleridir (u); köşeli parantez, kararlı izotopu olmayan elementin en uzun ömürlü izotopunun kütle numarasıdır. Hâller 25 °C ve normal basınç içindir. Lantanit ve aktinitler tabloyu daraltmak için altta gösterilir. Daireli katman modeli basitleştirilmiştir: elektronlar gerçekte yörüngede dönen noktalar değildir. Yarı metal sınırı kaynaktan kaynağa değişebilir.", "Atomic masses are IUPAC values (u); square brackets give the mass number of the longest-lived isotope of an element without stable ones. States are for 25 °C and normal pressure. Lanthanides and actinides are shown below to keep the table narrow. The shell model is simplified: electrons are not dots on circles. Sources differ on which elements are metalloids."],
};
const filters = ["all", ...kinds];
const states = ["solid", "liquid", "gas", "unknownState"];
const fields = settings({ z: range(1, 118), colour: oneOf("kind", "state", "block"), filter: oneOf(...filters, ...states, "s", "p", "d", "f") });
const ids = elements.map((one) => one.z);
const optionsOf = { kind: kinds, state: states, block: ["s", "p", "d", "f"] };
export const def = {
  id: "periodic",
  words,
  initial: () => ({ z: 6, colour: "kind", filter: "all", search: "", quiz: null }),
  check: (s) => (fields.check(s) && Number.isInteger(s.z) && typeof s.search === "string" && s.search.length <= 40 && quizGood(s.quiz, ids) ? s : null),
  reduce(s, action, value) {
    switch (action) {
      case "z": return fields.put(s, action, typeof value === "number" ? Math.round(value) : value);
      case "search": {
        if (typeof value !== "string") return s;
        const search = value.slice(0, 40);
        return search === s.search ? s : { ...s, search, z: findElements(search)[0]?.z ?? s.z };
      }
      // Another colouring has other classes to filter by.
      case "colour": { const next = fields.put(s, action, value); return next === s ? s : { ...next, filter: "all" }; }
      // The well-known ones: the first 36 and a few more.
      case "quiz": return { ...s, search: "", filter: "all", quiz: quizStart([...ids.slice(0, 36), 47, 50, 53, 56, 74, 78, 79, 80, 82, 92]) };
      case "endQuiz": return s.quiz ? { ...s, quiz: null } : s;
      case "next": return s.quiz ? { ...s, quiz: quizNext(s.quiz) } : s;
      case "pick": { const quiz = s.quiz && quizPick(s.quiz, value); return quiz && quiz !== s.quiz ? { ...s, quiz, z: quiz.done ? value : s.z } : s; }
      default: return fields.put(s, action, value);
    }
  },
  controls: (s, w) => [
    ...quizControls(s.quiz, w),
    ...(s.quiz ? [] : [
      { id: "search", type: "text", label: w("search"), value: s.search, max: 40 },
      { id: "filter", type: "choice", label: w("filter"), value: s.filter, options: ["all", ...optionsOf[s.colour]].map((id) => ({ id, label: w(id) })) },
      ...fields.controls(s, w, ["z"]),
    ]),
    ...fields.controls(s, w, ["colour"]),
  ],
};

const paint = {
  alkali: "#fca5a5", alkaline: "#fdba74", transition: "#fde68a", post: "#bbf7d0", metalloid: "#99f6e4", nonmetal: "#a5d8ff", halogen: "#c7d2fe", noble: "#ddd6fe", lanthanide: "#fbcfe8", actinide: "#f5c2a5", unknown: "#e2e8f0",
  solid: "#cbd5e1", liquid: "#93c5fd", gas: "#fecaca", unknownState: "#f1f5f9", s: "#fca5a5", p: "#fde68a", d: "#a5d8ff", f: "#bbf7d0",
};

function Atom({ one, name, w }) {
  const { shells } = electronsOf(one.z);
  return (
    <Canvas width={200} height={200} label={w("atom", { name })} className="lab-sc-atom">
      <circle cx="100" cy="100" r="15" fill="#ef4444" /><text x="100" y="105" fontSize="14" textAnchor="middle" style={{ fill: "#fff", fontWeight: 800 }}>{one.symbol}</text>
      {shells.map((count, n) => {
        const r = 15 + ((n + 1) * 80) / Math.max(shells.length, 3);
        return <g key={n}><circle cx="100" cy="100" r={r} fill="none" stroke="#cbd5e1" strokeWidth="1.5" />{Array.from({ length: count }, (_, e) => { const a = (e / count) * 2 * Math.PI - Math.PI / 2 + n * 0.3; return <circle key={e} cx={100 + r * Math.cos(a)} cy={100 + r * Math.sin(a)} r={count > 18 ? 2.6 : 4} fill={n === shells.length - 1 ? "rgb(var(--brand-600))" : "#64748b"} />; })}</g>;
      })}
    </Canvas>
  );
}
function Card({ one, w, tool, number, className, ...rest }) {
  const name = pick(one, tool.lang);
  // As many digits as the source gives.
  const digits = one.massText.split(".")[1]?.length ?? 0;
  const mass = one.stable ? `${new Intl.NumberFormat(tool.locale, { minimumFractionDigits: digits, maximumFractionDigits: 4 }).format(one.mass)} u` : `[${number(one.mass, 0)}]`;
  return (
    <div {...rest} className={`lab-sc-element ${className}`} style={{ "--paint": paint[one.kind] }}>
      <div className="lab-sc-symbol"><small>{one.z}</small><b>{one.symbol}</b></div>
      <div className="lab-sc-about">
        <h3>{name}</h3><p>{`${w(one.kind)} · ${w(one.state)}`}</p>
        <dl>
          <div><dt>{w("mass")}</dt><dd>{mass}</dd></div><div><dt>{w("group")}</dt><dd>{one.group ?? "—"}</dd></div><div><dt>{w("period")}</dt><dd>{one.period}</dd></div>
          <div><dt>{w("shells")}</dt><dd>{electronsOf(one.z).shells.join(" · ")}</dd></div><div><dt>{w("config")}</dt><dd dir="ltr">{configuration(one.z)}</dd></div>
        </dl>
        {uses[one.symbol] && <p>{pick(uses[one.symbol], tool.lang)}</p>}
      </div>
      <Atom one={one} name={name} w={w} />
    </div>
  );
}

export default function Periodic() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const grid = useRef(null);
  const one = elements[s.z - 1];
  const found = useMemo(() => (s.search.trim() ? new Set(findElements(s.search).map(({ z }) => z)) : null), [s.search]);
  const fits = (item) => (!found || found.has(item.z)) && (s.filter === "all" || item[s.colour] === s.filter);
  const press = (z) => act(s.quiz ? "pick" : "z", z);
  const keys = (event) => {
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    const from = elements[Number(event.target.dataset?.z) - 1];
    if (!way || !from) return;
    event.preventDefault();
    const ahead = elements.filter((item) => (way[0] ? item.row === from.row && (item.column - from.column) * way[0] > 0 : item.column === from.column && (item.row - from.row) * way[1] > 0))
      .sort((a, b) => Math.abs(a.row - from.row) + Math.abs(a.column - from.column) - Math.abs(b.row - from.row) - Math.abs(b.column - from.column))[0];
    if (!ahead) return;
    grid.current.querySelector(`[data-z="${ahead.z}"]`)?.focus();
    if (!s.quiz) act("z", ahead.z);
  };
  const target = s.quiz?.done ? s.quiz.order[s.quiz.n] : null;
  const playing = s.quiz && s.quiz.n < s.quiz.order.length && !s.quiz.done;
  return (
    <Lab tool={tool} drag={{ parts: { card: { x: { id: "z", span: 40 } } } }} without={["z", "filter"]} hint={w("hint")} note={w("note")}>
      {s.quiz && <QuizBar quiz={s.quiz} w={w} name={(z) => pick(elements[z - 1], tool.lang)} />}
      {!playing && <Card one={one} w={w} tool={tool} number={number} className="lab-sc-below" data-pull="card" />}
      <div className="lab-sc-scroll">
        <div ref={grid} className="lab-sc-pt" role="group" aria-label={w("table")} dir="ltr" onKeyDown={tool.watching ? undefined : keys}>
          {!playing && <Card one={one} w={w} tool={tool} number={number} className="lab-sc-within" data-pull="card" />}
          {elements.map((item) => {
            const name = pick(item, tool.lang);
            const missed = s.quiz?.missed.includes(item.z);
            return (
              <button key={item.z} type="button" data-z={item.z} className="lab-sc-cell" aria-label={s.quiz ? `${item.z} ${item.symbol}` : `${item.z} ${name}`} aria-pressed={playing ? undefined : s.z === item.z} tabIndex={s.z === item.z ? 0 : -1} disabled={tool.watching}
                data-dim={!fits(item) || undefined} data-right={target === item.z || undefined} data-wrong={missed || undefined} style={{ gridRow: item.row, gridColumn: item.column, "--paint": paint[item[s.colour]] }} onClick={() => press(item.z)}>
                <small>{item.z}</small><b>{item.symbol}</b>{!playing && <i>{name}</i>}
              </button>
            );
          })}
          <span className="lab-sc-cell" data-range="" data-dim={(Boolean(found) || s.filter !== "all") || undefined} style={{ gridRow: 6, gridColumn: 3, "--paint": paint[{ kind: "lanthanide", state: "solid", block: "f" }[s.colour]] }}>57–71</span>
          <span className="lab-sc-cell" data-range="" data-dim={(Boolean(found) || s.filter !== "all") || undefined} style={{ gridRow: 7, gridColumn: 3, "--paint": paint[{ kind: "actinide", state: "solid", block: "f" }[s.colour]] }}>89–103</span>
        </div>
      </div>
      {found && !found.size && <p className="lab-sc-say" role="status">{w("none")}</p>}
      <div className="lab-sc-list lab-sc-legend">
        {optionsOf[s.colour].map((id) => (
          <button key={id} type="button" aria-pressed={s.filter === id} disabled={tool.watching || Boolean(s.quiz)} onClick={() => act("filter", s.filter === id ? "all" : id)}><i style={{ background: paint[id] }} />{w(id)}</button>
        ))}
      </div>
    </Lab>
  );
}
