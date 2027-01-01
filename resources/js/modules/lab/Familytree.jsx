/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./visual.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { PiArrowLeftBold, PiArrowRightBold, PiEyeBold, PiHeartBold, PiPencilSimpleBold, PiTrashBold, PiUserPlusBold, PiUsersThreeBold, PiUserBold } from "react-icons/pi";
import { AskButton, Choice, Controls, Stage, TextField } from "../kit/ui";
import useTool from "../kit/useTool";
import { families } from "./visual/families";
import { arrange, CARD, kin, levels, safeYear, yearsOf } from "./visual/family";
import { COLORS, lines, PicField, Pick, soft, Swatches } from "./visual/parts";
import { isId, isInt, isList, isPic, isText, makeId, uniqueIds } from "./visual/sound";

const words = {
  relations: ["Yakınlıkları Göster", "Show Relations"], years: ["Yılları Göster", "Show Years"], hide: ["Adları Gizle", "Hide Names"], showAll: ["Hepsini Aç", "Reveal All"], reveal: ["Seçileni Aç", "Reveal Selected"],
  me: ["Kime Göre", "Relative To"], example: ["Hazır Ağaç", "Ready Tree"], choose: ["Seçin", "Choose"], family: ["Örnek Aile", "Sample Family"], ottoman: ["Osmanlı Hanedanı", "Ottoman Dynasty"], tudor: ["Tudor Hanedanı", "House Of Tudor"],
  edit: ["Düzenle", "Edit"], title: ["Başlık", "Title"], name: ["Ad", "Name"], sex: ["Cinsiyet", "Sex"], f: ["Kadın", "Female"], m: ["Erkek", "Male"], any: ["Belirtilmemiş", "Not Given"], born: ["Doğum Yılı", "Year Of Birth"], died: ["Ölüm Yılı", "Year Of Death"], note: ["Not", "Note"],
  child: ["Çocuk Ekle", "Add Child"], partner: ["Eş Ekle", "Add Partner"], parents: ["Anne Baba Ekle", "Add Parents"], sibling: ["Kardeş Ekle", "Add Sibling"], left: ["Sola Al", "Move Left"], right: ["Sağa Al", "Move Right"], drop: ["Kişiyi Sil", "Delete Person"], dropAsk: ["Bu kişi ağaçtan silinsin mi?", "Delete this person from the tree?"], first: ["Kişi Ekle", "Add Person"],
  fresh: ["Yeni Ağaç", "New Tree"], freshAsk: ["Ağaç boşaltılsın mı?", "Empty the tree?"], tree: ["Soy ağacı", "Family tree"], unnamed: ["Adsız", "No Name"], hidden: ["Gizli", "Hidden"],
  hint: ["Yakınlıkları görmek için birine dokunun; “Düzenle” ile yeni kişiler ekleyin.", "Tap somebody to see who is who to them; add people with “Edit”."], pickFirst: ["Düzenlemek için bir kişiye dokunun.", "Tap a person to edit them."], empty: ["Ağaç boş. “Düzenle”ye dokunup ilk kişiyi ekleyin.", "The tree is empty. Tap “Edit” and add the first person."],
  badYear: ["Yılı rakamla yazın.", "Write the year in digits."], reign: ["Dönem", "Period"], colour: ["Renk", "Colour"], privacy: ["Gerçek öğrenci bilgisi yazmanız gerekmez; takma adlar yeterlidir.", "There is no need for real pupils' details; made-up names will do."],
};
const MOST = 60;
const load = (id, lang) => { const { title, me, people, unions } = families[id][lang === "tr" ? "tr" : "en"]; return { title, on: me, people, unions, open: [] }; };
const initial = (lang) => ({ ...load("family", lang), relations: true, years: true, hide: false });
const person = (more = {}) => ({ id: makeId(), name: "", g: "", b: null, d: null, from: null, note: "", c: null, pic: null, ...more });

function sane({ people, unions }) {
  const ids = new Set(people.map((one) => one.id));
  const pairs = new Set(unions.map((one) => one.id));
  if (!unions.every((u) => ids.has(u.a) && (u.b === null || (ids.has(u.b) && u.b !== u.a))) || !people.every((one) => one.from === null || pairs.has(one.from))) return false;
  // Nobody is their own ancestor.
  const parents = new Map(people.map((one) => { const u = unions.find((item) => item.id === one.from); return [one.id, u ? [u.a, u.b].filter(Boolean) : []]; }));
  const state = new Map();
  const walk = (id) => { if (state.get(id) === 1) return false; if (state.get(id) === 2) return true; state.set(id, 1); const good = parents.get(id).every(walk); state.set(id, 2); return good; };
  return people.every((one) => walk(one.id));
}
// Unions that join nobody and have no children are dropped.
const tidy = (s) => ({ ...s, unions: s.unions.filter((u) => u.b || s.people.some((one) => one.from === u.id)) });

export const def = {
  id: "familytree",
  words,
  initial,
  secret: true,
  quiet: ["on"],
  view: (s) => (s.hide ? { ...s, people: s.people.map((one) => (s.open.includes(one.id) ? one : { ...one, name: "", note: "", pic: null })) } : s),
  check: (s) => (isText(s.title, 120) && [s.relations, s.years, s.hide].every((v) => typeof v === "boolean") && isList(s.people, MOST, (one) => isId(one.id) && isText(one.name, 60) && ["f", "m", ""].includes(one.g) && [one.b, one.d].every((v) => v === null || isInt(v, -5000, 3000)) && isText(one.note, 80) && (one.c === null || COLORS.includes(one.c)) && isPic(one.pic))
    && uniqueIds(s.people) && isList(s.unions, 80, (u) => isId(u.id)) && uniqueIds(s.unions) && sane(s) && isList(s.open, MOST, (id) => s.people.some((one) => one.id === id)) && (s.on === null || s.people.some((one) => one.id === s.on)) ? s : null),
  reduce(s, action, value) {
    const on = s.people.find((one) => one.id === s.on);
    const room = s.people.length < MOST;
    const unionOf = () => s.unions.find((u) => u.a === s.on || u.b === s.on);
    switch (action) {
      case "on": return value === s.on || !s.people.some((one) => one.id === value) ? s : { ...s, on: value };
      case "relations": case "years": return { ...s, [action]: value };
      case "hide": return { ...s, hide: value, open: [] };
      case "reveal": return on && s.hide && !s.open.includes(s.on) ? { ...s, open: [...s.open, s.on] } : s;
      case "showAll": return s.hide ? { ...s, hide: false, open: [] } : s;
      case "title": return isText(value, 120) ? { ...s, title: value } : s;
      case "load": return families[value?.id] ? { ...s, ...load(value.id, value.lang), hide: false } : s;
      case "fresh": return s.people.length ? { ...s, title: "", people: [], unions: [], on: null, open: [], hide: false } : s;
      case "person": return on && value && typeof value === "object" ? def.check({ ...s, people: s.people.map((one) => (one === on ? { ...one, ...value, id: one.id, from: one.from } : one)) }) ?? s : s;
      case "first": { const one = person(); return room ? { ...s, people: [...s.people, one], on: one.id } : s; }
      case "child": {
        if (!on || !room) return s;
        const old = unionOf();
        const union = old ?? { id: makeId(), a: s.on, b: null };
        const one = person({ from: union.id });
        return { ...s, unions: old ? s.unions : [...s.unions, union], people: [...s.people, one], on: one.id };
      }
      case "partner": {
        if (!on || !room) return s;
        const g = on.g === "f" ? "m" : on.g === "m" ? "f" : "";
        const one = person({ g });
        // A parent who stood alone gets the other parent of the children.
        const alone = s.unions.find((u) => u.a === s.on && !u.b);
        const unions = alone ? s.unions.map((u) => (u === alone ? { ...u, b: one.id } : u)) : [...s.unions, { id: makeId(), a: s.on, b: one.id }];
        const at = s.people.indexOf(on);
        return unions.length > 80 ? s : { ...s, unions, people: [...s.people.slice(0, at + 1), one, ...s.people.slice(at + 1)], on: one.id };
      }
      case "parents": {
        if (!on || on.from || s.people.length > MOST - 2) return s;
        const [one, two] = [person({ g: "f" }), person({ g: "m" })];
        const union = { id: makeId(), a: one.id, b: two.id };
        const at = s.people.indexOf(on);
        return { ...s, unions: [...s.unions, union], people: [...s.people.slice(0, at), one, two, { ...on, from: union.id }, ...s.people.slice(at + 1)], on: one.id };
      }
      case "sibling": {
        if (!on?.from || !room) return s;
        const one = person({ from: on.from });
        const at = s.people.indexOf(on);
        return { ...s, people: [...s.people.slice(0, at + 1), one, ...s.people.slice(at + 1)], on: one.id };
      }
      case "left": case "right": {
        // The neighbour among the brothers and sisters, or the partner, changes places.
        const level = levels(s);
        const place = arrange(s).at;
        const row = s.people.filter((one) => level.get(one.id) === level.get(s.on) && (one.from === on?.from || unionOf()?.a === one.id || unionOf()?.b === one.id)).sort((a, b) => place.get(a.id).x - place.get(b.id).x);
        const other = on && row[row.indexOf(on) + (action === "left" ? -1 : 1)];
        if (!other) return s;
        const swap = s.people.map((one) => (one === on ? other : one === other ? on : one));
        return { ...s, people: swap };
      }
      case "drop": {
        if (!on) return s;
        const unions = s.unions.flatMap((u) => (u.a === s.on ? (u.b ? [{ ...u, a: u.b, b: null }] : []) : u.b === s.on ? [{ ...u, b: null }] : [u]));
        const people = s.people.filter((one) => one !== on).map((one) => (one.from && !unions.some((u) => u.id === one.from) ? { ...one, from: null } : one));
        return tidy({ ...s, people, unions, on: people[0]?.id ?? null, open: s.open.filter((id) => id !== s.on) });
      }
      default: return s;
    }
  },
  controls: (s, w) => [
    { id: "on", type: "choice", label: w("me"), value: s.on ?? "", options: s.people.length ? s.people.map((one) => ({ id: one.id, label: one.name || w("unnamed") })) : [{ id: "", label: "–" }] },
    { id: "relations", type: "toggle", label: w("relations"), value: s.relations },
    { id: "years", type: "toggle", label: w("years"), value: s.years },
    { id: "hide", type: "toggle", label: w("hide"), value: s.hide },
    s.hide && { id: "reveal", type: "button", label: w("reveal"), icon: PiEyeBold, main: true, disabled: !s.on || s.open.includes(s.on) },
    s.hide && { id: "showAll", type: "button", label: w("showAll") },
  ],
};

const tone = (one) => one.c ?? (one.g === "f" ? "#be185d" : one.g === "m" ? "#2563eb" : "#475569");

function YearField({ label, value, onYear, w }) {
  const [text, setText] = useState(value === null ? "" : String(value));
  const bad = safeYear(text) === undefined;
  return <div><TextField label={label} value={text} max={6} inputMode="numeric" onChange={(next) => { setText(next); const year = safeYear(next); if (year !== undefined) onYear(year); }} />{bad && <p className="lab-soft" role="alert">{w("badYear")}</p>}</div>;
}

export default function Familytree() {
  const tool = useTool(def);
  const { state: s, act, w, lang } = tool;
  const [editing, setEditing] = useState(false);
  const shape = useMemo(() => arrange(s), [s]);
  const on = s.people.find((one) => one.id === s.on);
  const box = useRef(null);
  useEffect(() => {
    // On a narrow screen the chosen person comes into view.
    const card = box.current?.querySelector('[aria-pressed="true"]');
    if (!card) return;
    const [a, b] = [box.current.getBoundingClientRect(), card.getBoundingClientRect()];
    if (b.left < a.left || b.right > a.right) box.current.scrollLeft += b.left - a.left - (a.width - b.width) / 2;
  }, [s.on]);
  const pad = 20;
  const width = Math.max(shape.width, 560);
  const shift = (width - shape.width) / 2;
  const at = (id) => { const p = shape.at.get(id); return { x: p.x + shift + pad, y: p.y + pad }; };
  const patch = (change) => act("person", change);
  // Brackets in one row at heights of their own, so that two families do not run together.
  const level = levels(s);
  const turnOf = (u) => s.unions.filter((other) => level.get(other.a) === level.get(u.a) && s.people.some((one) => one.from === other.id)).sort((a, b) => at(a.a).x - at(b.a).x).findIndex((other) => other.id === u.id);
  return (
    <Stage tool={tool} keep={editing} controls={["on", "relations", "years", "hide", "reveal", "showAll"]}
      extra={<button type="button" className="chip" aria-pressed={editing} onClick={() => setEditing(!editing)}><PiPencilSimpleBold aria-hidden="true" />{w("edit")}</button>}
      aside={editing && (
        <div className="lab-editor">
          <div className="lab-row">
            <Pick tool={{ act: (_, id) => act("load", { id, lang }), controls: [{ id: "example", label: w("example"), value: "none", options: [{ id: "none", label: w("choose") }, ...Object.keys(families).map((id) => ({ id, label: w(id) }))] }] }} id="example" />
            <AskButton label={w("fresh")} ask={w("freshAsk")} disabled={!s.people.length} onYes={() => act("fresh")} />
            {!s.people.length && <button type="button" className="primary-button" onClick={() => act("first")}><PiUserPlusBold aria-hidden="true" />{w("first")}</button>}
          </div>
          <TextField label={w("title")} value={s.title} max={120} onChange={(text) => act("title", text)} />
          {on ? (
            <fieldset key={on.id} className="lab-form">
              <div className="lab-row">
                <button type="button" className="chip" onClick={() => act("child")}><PiUserPlusBold aria-hidden="true" />{w("child")}</button>
                <button type="button" className="chip" onClick={() => act("partner")}><PiHeartBold aria-hidden="true" />{w("partner")}</button>
                <button type="button" className="chip" disabled={Boolean(on.from)} onClick={() => act("parents")}><PiUsersThreeBold aria-hidden="true" />{w("parents")}</button>
                <button type="button" className="chip" disabled={!on.from} onClick={() => act("sibling")}><PiUserBold aria-hidden="true" />{w("sibling")}</button>
                <button type="button" className="chip" onClick={() => act("left")}><PiArrowLeftBold aria-hidden="true" />{w("left")}</button>
                <button type="button" className="chip" onClick={() => act("right")}><PiArrowRightBold aria-hidden="true" />{w("right")}</button>
                <AskButton label={w("drop")} ask={w("dropAsk")} onYes={() => act("drop")}><PiTrashBold aria-hidden="true" /> {w("drop")}</AskButton>
              </div>
              <TextField label={w("name")} value={on.name} max={60} onChange={(name) => patch({ name })} />
              <Choice label={w("sex")} value={on.g || "any"} options={["f", "m", "any"].map((id) => ({ id, label: w(id) }))} onChange={(g) => patch({ g: g === "any" ? "" : g })} />
              <YearField label={w("born")} value={on.b} w={w} onYear={(b) => patch({ b })} />
              <YearField label={w("died")} value={on.d} w={w} onYear={(d) => patch({ d })} />
              <TextField label={w("note")} value={on.note} max={80} onChange={(note) => patch({ note })} />
              <Swatches value={on.c} label={w("colour")} onChange={(c) => patch({ c: c === on.c ? null : c })} />
              <PicField value={on.pic} side={160} onChange={(pic) => patch({ pic })} />
            </fieldset>
          ) : <p className="tool-hint">{w("pickFirst")}</p>}
          <p className="tool-hint">{w("privacy")}</p>
        </div>
      )}>
      {s.title && <p className="lab-title">{s.title}</p>}
      {!s.people.length ? <p className="kit-empty">{w("empty")}</p> : (
        <div ref={box} className="lab-scroll" dir="ltr">
          <svg viewBox={`0 0 ${width + 2 * pad} ${shape.height + 2 * pad}`} style={{ minWidth: Math.min(width, shape.width) * 0.8, maxHeight: "27rem" }} role="group" aria-label={w("tree")} className="lab-tree">
            {s.unions.map((u) => {
              const a = at(u.a);
              const b = u.b && at(u.b);
              const kids = s.people.filter((one) => one.from === u.id).map((one) => at(one.id));
              const x = b ? (a.x + b.x) / 2 : a.x;
              const start = b ? a.y : a.y + CARD.h / 2;
              const bus = a.y + CARD.h / 2 + 30 + (turnOf(u) % 3) * 13;
              const all = [x, ...kids.map((kid) => kid.x)];
              return (
                <g key={u.id} fill="none" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  {b && <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#be185d" strokeWidth="3" />}
                  {kids.length > 0 && <path d={`M${x},${start}V${bus}M${Math.min(...all)},${bus}H${Math.max(...all)}${kids.map((kid) => `M${kid.x},${bus}V${kid.y - CARD.h / 2}`).join("")}`} />}
                </g>
              );
            })}
            {s.people.map((one) => {
              const p = at(one.id);
              const closed = s.hide && !s.open.includes(one.id);
              const color = tone(one);
              const relation = s.relations && s.on ? kin(s, s.on, one.id, lang) : "";
              const years = s.years ? yearsOf(one, lang === "tr" ? "ö." : "d.") : "";
              const pic = !closed && one.pic;
              const text = closed ? ["?"] : lines(one.name || w("unnamed"), pic ? 12 : 17, 2);
              const small = [years, one.note].filter(Boolean);
              const cx = pic ? 24 : 0;
              const rows = text.length * 17 + (small.length && !closed ? 14 : 0);
              const label = `${closed ? w("hidden") : one.name || w("unnamed")}${years ? `, ${years}` : ""}${relation ? `, ${relation}` : ""}`;
              return (
                <g key={one.id} transform={`translate(${p.x} ${p.y})`} className="lab-person" role="button" tabIndex={tool.watching ? undefined : 0} aria-pressed={s.on === one.id} aria-label={label}
                  onClick={tool.watching ? undefined : () => act("on", one.id)} onKeyDown={(event) => { if (!tool.watching && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); act("on", one.id); } }}>
                  <rect x={-CARD.w / 2} y={-CARD.h / 2} width={CARD.w} height={CARD.h} rx="14" fill={soft(color, 0.12)} stroke={color} strokeWidth={s.on === one.id ? 4.5 : 2} />
                  {pic && <><clipPath id={`lab-face-${one.id}`}><circle cx={-CARD.w / 2 + 29} cy="0" r="21" /></clipPath><image href={one.pic} x={-CARD.w / 2 + 8} y="-21" width="42" height="42" preserveAspectRatio="xMidYMid slice" clipPath={`url(#lab-face-${one.id})`} /></>}
                  {text.map((line, n) => <text key={n} x={cx} y={-rows / 2 + 13 + n * 17} textAnchor="middle" fontSize={closed ? 24 : 15} fontWeight="700">{line}</text>)}
                  {!closed && small.length > 0 && <text x={cx} y={-rows / 2 + 12 + text.length * 17} textAnchor="middle" fontSize="11.5" data-soft="">{small.join(" · ").slice(0, 30)}</text>}
                  {relation && <g transform={`translate(0 ${-CARD.h / 2})`}><rect x={-relation.length * 3.7 - 9} y="-10" width={relation.length * 7.4 + 18} height="20" rx="10" fill={s.on === one.id ? "#0f172a" : color} /><text y="4.5" textAnchor="middle" fontSize="12.5" className="lab-onfill">{relation}</text></g>}
                </g>
              );
            })}
          </svg>
        </div>
      )}
      {!tool.watching && <div className="lab-row"><Pick tool={tool} id="on" /><Controls tool={tool} only={["relations", "years", "hide", "reveal", "showAll"]} /></div>}
      {!tool.watching && !editing && <p className="tool-hint">{w("hint")}</p>}
    </Stage>
  );
}
