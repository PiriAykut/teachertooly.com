/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./visual.css";
import { memo, useMemo, useRef, useState } from "react";
import { PiCheckCircleBold, PiEraserBold, PiHandPointingBold, PiMagnifyingGlassMinusBold, PiMagnifyingGlassPlusBold, PiNotePencilBold, PiPaintBucketBold, PiQuestionBold, PiRulerBold, PiTrashBold, PiXCircleBold } from "react-icons/pi";
import { useRemoteLook } from "../kit/bus";
import useHands from "../kit/hands";
import { Canvas, Controls, Handle, IconButton, lookWords, SearchChoice, Stage, useKitWords } from "../kit/ui";
import useTool from "../kit/useTool";
import { countryAt, distance, invert, onEarth, project, shortest } from "./visual/earth";
import { COLORS, Palette, Pick, soft, Swatches } from "./visual/parts";
import { CONTINENTS, countryName, PLACES, TWO_SIDED, WELL_KNOWN } from "./visual/places.data";
import { userCountry } from "../../utils/country";
import { pick } from "../../words";
import useEarth from "./visual/useEarth";
import { clamp, isColor, isId, isInt, isList, isNum, isText, makeId, round, shuffled, uniqueIds } from "./visual/sound";

const words = {
  mode: ["Çalışma", "Activity"], explore: ["Keşfet", "Explore"], mark: ["Boya", "Colour"], note: ["Not Koy", "Add Note"], measure: ["Uzaklık Ölç", "Measure"], quiz: ["Yarışma", "Quiz"],
  region: ["Bölge", "Region"], world: ["Dünya", "World"], EU: ["Avrupa", "Europe"], AS: ["Asya", "Asia"], AF: ["Afrika", "Africa"], NA: ["Kuzey Amerika", "North America"], SA: ["Güney Amerika", "South America"], OC: ["Okyanusya", "Oceania"], near: ["Türkiye Ve Çevresi", "Türkiye And Around"], own: ["Özel", "Custom"],
  zoom: ["Yakınlık", "Zoom"], closer: ["Yakınlaştır", "Zoom In"], wider: ["Uzaklaştır", "Zoom Out"], names: ["Ülke Adları", "Country Names"], capitals: ["Başkentler", "Capitals"], continents: ["Kıta Renkleri", "Continent Colours"],
  map: ["Dünya haritası", "World map"], loading: ["Harita yükleniyor…", "Loading the map…"], failed: ["Harita yüklenemedi. İnternet bağlantınızı denetleyip aracı yeniden açın.", "The map could not be loaded. Check your connection and open the tool again."],
  country: ["Ülke", "Country"], choose: ["Ülke Seçin", "Choose A Country"], capital: ["Başkent", "Capital"], continent: ["Kıta", "Continent"], place: ["Konum (Başkent)", "Position (Capital)"], territory: ["Bağlı Bölge", "Territory"], noCapital: ["Yok", "None"],
  clearMarks: ["Boyaları Sil", "Clear Colours"], clearAsk: ["Bütün boyalar silinsin mi?", "Clear all colours?"], clearNotes: ["Notları Sil", "Clear Notes"], clearNotesAsk: ["Bütün notlar silinsin mi?", "Delete all notes?"], clearRule: ["Ölçümü Sil", "Clear Measurement"],
  noteText: ["Not {n}", "Note {n}"], noteNew: ["Not", "Note"], remove: ["Notu Sil", "Delete Note"],
  kind: ["Soru Türü", "Question Type"], find: ["Ülkeyi Bul", "Find The Country"], capfind: ["Başkentten Bul", "Find By Capital"], name: ["Bu Hangi Ülke?", "Which Country?"], cap: ["Başkenti Hangisi?", "Which Capital?"], level: ["Ülkeler", "Countries"], known: ["Tanınmış", "Well-Known"], all: ["Hepsi", "All"],
  next: ["Sonraki Soru", "Next Question"], show: ["Cevabı Göster", "Show Answer"], again: ["Yeniden Başla", "Start Again"], right: ["Doğru", "Correct"], wrong: ["Yanlış", "Wrong"], left: ["Kalan", "Left"],
  askfind: ["{c} nerede? Haritada dokunun.", "Where is {c}? Tap it on the map."], askcapfind: ["Başkenti {c} olan ülkeye dokunun.", "Tap the country whose capital is {c}."], askname: ["İşaretli ülke hangisi?", "Which country is marked?"], askcap: ["{c} ülkesinin başkenti hangisi?", "What is the capital of {c}?"],
  yes: ["Doğru! Burası {c}.", "Correct! This is {c}."], no: ["Burası {c}. Yeniden deneyin.", "That is {c}. Try again."], noText: ["{c} değil. Yeniden deneyin.", "Not {c}. Try again."], told: ["Cevap: {c}", "Answer: {c}"], over: ["Yarışma bitti!", "The quiz is over!"], none: ["Bu bölgede soru yok.", "No questions for this region."],
  hintexplore: ["Bir ülkeye dokunun. Fare tekerleğiyle ya da iki parmakla yakınlaştırın, sürükleyerek her yöne gezdirin.", "Tap a country. Zoom with the mouse wheel or two fingers, and drag to move in every direction."], hintmark: ["Renk seçip ülkelere dokunun; aynı renkle yeniden dokununca boya silinir.", "Choose a colour and tap countries; the same colour again clears it."], hintnote: ["Not koymak istediğiniz yere dokunun.", "Tap where you want a note."], hintmeasure: ["İki yere dokunun: aralarındaki kuş uçuşu uzaklık ölçülür.", "Tap two places to measure the distance between them as the crow flies."],
  km: ["{n} km", "{n} km"], legend: ["Kıtalar", "Continents"], north: ["K", "N"], about: ["Sınırlar 1:110 milyon ölçekli Natural Earth verisinden sadeleştirilmiştir; küçük ada ülkeleri haritada yoktur. Düz haritada alan ve uzaklıklar bozulur: ölçek, haritanın ortası içindir.", "Borders are simplified from Natural Earth data at 1:110 million; small island states are not on the map. A flat map distorts areas and distances: the scale is for the middle of the view."],
  cursor: ["Haritadaki işaretçi. Ok tuşlarıyla gezin, Enter ile seçin.", "Pointer on the map. Move with the arrow keys, choose with Enter."],
};
const W = 960;
const H = 480;
const MODES = ["explore", "mark", "note", "measure", "quiz"];
const KINDS = ["find", "capfind", "name", "cap"];
const at = (lon, lat, z) => { const [x, y] = project(lon, lat); return { x: round(x), y: round(y), z }; };
const regions = { world: { x: 480, y: 240, z: 1 }, EU: at(16, 52, 3.8), AS: at(88, 32, 2), AF: at(18, 2, 2.1), NA: at(-98, 42, 2), SA: at(-60, -22, 2.3), OC: at(150, -25, 2.8), near: at(36, 38.5, 6) };
const inView = ({ x, y, z }) => {
  const zoom = clamp(round(z, 2), 1, 10);
  return { x: round(clamp(x, W / 2 / zoom, W - W / 2 / zoom)), y: round(clamp(y, H / 2 / zoom, H - H / 2 / zoom)), z: zoom };
};
const regionOf = ({ x, y, z }) => Object.keys(regions).find((id) => { const one = inView(regions[id]); return one.x === x && one.y === y && one.z === z; }) ?? "own";

const pool = ({ area, level }) => Object.keys(PLACES).filter((id) => PLACES[id].ask && (area === "world" || PLACES[id].continent === area) && (level === "all" || WELL_KNOWN.includes(id)));
const ROUND = 10;
function ask(quiz, list) {
  const [q, ...left] = list;
  const choices = q && (quiz.kind === "name" || quiz.kind === "cap") ? (() => {
    const all = pool({ area: "world", level: quiz.level }).filter((id) => id !== q);
    const near = all.filter((id) => PLACES[id].continent === PLACES[q].continent);
    return shuffled([q, ...shuffled(near.length >= 3 ? near : all).slice(0, 3)]);
  })() : [];
  return { ...quiz, q: q ?? null, left, choices, state: q ? "ask" : "over", missed: false, guess: null };
}
const fresh = (quiz) => ask({ ...quiz, right: 0, wrong: 0 }, shuffled(pool(quiz)).slice(0, ROUND));
function answer(s, id) {
  const quiz = s.quiz;
  if (quiz.state !== "ask" || !PLACES[id]) return s;
  if (id === quiz.q) return { ...s, quiz: { ...quiz, state: "right", guess: null, right: quiz.right + (quiz.missed ? 0 : 1) } };
  return { ...s, quiz: { ...quiz, guess: id, missed: true, wrong: quiz.wrong + (quiz.missed ? 0 : 1) } };
}

const initial = () => ({ mode: "explore", view: regions.world, names: false, capitals: false, continents: true, marks: {}, color: COLORS[1], notes: [], rule: [], sel: PLACES[userCountry()] ? userCountry() : "TR", quiz: fresh({ kind: "find", level: "known", area: "world" }) });
const known = (id) => Object.hasOwn(PLACES, id);

export const def = {
  id: "worldmap",
  words,
  initial,
  quiet: ["view", "zoom", "region", "pan"],
  check(s) {
    const q = s.quiz;
    const good = MODES.includes(s.mode) && isNum(s.view.x, 0, W) && isNum(s.view.y, 0, H) && isNum(s.view.z, 1, 10) && [s.names, s.capitals, s.continents].every((v) => typeof v === "boolean")
      && Object.entries(s.marks).every(([id, c]) => known(id) && isColor(c)) && isColor(s.color) && isList(s.notes, 40, (one) => isId(one.id) && isNum(one.lon, -181, 181) && isNum(one.lat, -90, 90) && isText(one.text, 80)) && uniqueIds(s.notes)
      && isList(s.rule, 2, (p) => Array.isArray(p) && isNum(p[0], -181, 181) && isNum(p[1], -90, 90)) && (s.sel === null || known(s.sel))
      && KINDS.includes(q.kind) && ["known", "all"].includes(q.level) && (q.area === "world" || Object.hasOwn(CONTINENTS, q.area)) && (q.q === null || known(q.q)) && isList(q.left, ROUND, known) && isList(q.choices, 4, known) && ["ask", "right", "told", "over"].includes(q.state) && (q.state === "over" || q.q !== null) && typeof q.missed === "boolean" && (q.guess === null || known(q.guess)) && isInt(q.right, 0, ROUND) && isInt(q.wrong, 0, ROUND);
    return good ? { ...s, view: inView(s.view) } : null;
  },
  reduce(s, action, value) {
    switch (action) {
      case "mode": return value === s.mode ? s : { ...s, mode: value, ...(value === "quiz" ? { names: false, capitals: false } : {}) };
      case "region": {
        if (!regions[value]) return s;
        const view = inView(regions[value]);
        // A quiz asks about the region that is looked at.
        const area = value === "near" ? "world" : value;
        return { ...s, view, quiz: s.mode === "quiz" && area !== s.quiz.area ? fresh({ ...s.quiz, area }) : s.quiz };
      }
      case "view": return isNum(value?.x) && isNum(value?.y) && isNum(value?.z) ? { ...s, view: inView(value) } : s;
      case "zoom": return isNum(value) ? { ...s, view: inView({ ...s.view, z: value }) } : s;
      case "names": case "capitals": case "continents": return { ...s, [action]: value };
      case "color": return isColor(value) ? { ...s, color: value } : s;
      case "sel": return value === null || known(value) ? { ...s, sel: value } : s;
      case "paint": {
        if (!known(value)) return s;
        const marks = { ...s.marks };
        if (marks[value] === s.color) delete marks[value];
        else marks[value] = s.color;
        return { ...s, marks, sel: value };
      }
      case "clearMarks": return Object.keys(s.marks).length ? { ...s, marks: {} } : s;
      case "addNote": return s.notes.length < 40 && Array.isArray(value) && onEarth(value) ? { ...s, notes: [...s.notes, { id: makeId(), lon: round(value[0], 2), lat: round(value[1], 2), text: "" }] } : s;
      case "note": return isText(value?.text, 80) ? { ...s, notes: s.notes.map((one) => (one.id === value.id ? { ...one, text: value.text } : one)) } : s;
      case "dropNote": return s.notes.some((one) => one.id === value) ? { ...s, notes: s.notes.filter((one) => one.id !== value) } : s;
      case "clearNotes": return s.notes.length ? { ...s, notes: [] } : s;
      case "ruler": return Array.isArray(value) && onEarth(value) ? { ...s, rule: s.rule.length === 1 ? [s.rule[0], value.map((v) => round(v, 2))] : [value.map((v) => round(v, 2))] } : s;
      case "clearRule": return s.rule.length ? { ...s, rule: [] } : s;
      case "kind": return KINDS.includes(value) ? { ...s, quiz: fresh({ ...s.quiz, kind: value }) } : s;
      case "level": return { ...s, quiz: fresh({ ...s.quiz, level: value === "all" ? "all" : "known" }) };
      case "again": return { ...s, quiz: fresh(s.quiz) };
      case "answer": return answer(s, value);
      case "next": return s.quiz.state === "right" || s.quiz.state === "told" ? { ...s, quiz: ask(s.quiz, s.quiz.left) } : s;
      case "show": return s.quiz.state === "ask" ? { ...s, quiz: { ...s.quiz, state: "told", guess: null, wrong: s.quiz.wrong + (s.quiz.missed ? 0 : 1) } } : s;
      default: return s;
    }
  },
  controls(s, w) {
    const q = s.quiz;
    const lang = w.site ?? w.lang;
    const label = (id) => (q.kind === "cap" ? pick(PLACES[id].capital, lang) : countryName(id, lang));
    return [
      { id: "mode", type: "choice", label: w("mode"), value: s.mode, options: MODES.map((id) => ({ id, label: w(id) })) },
      { id: "region", type: "choice", label: w("region"), value: regionOf(s.view), options: [...Object.keys(regions), ...(regionOf(s.view) === "own" ? ["own"] : [])].map((id) => ({ id, label: w(id) })) },
      { id: "zoom", type: "step", label: w("zoom"), value: s.view.z, min: 1, max: 10, step: 1 },
      ...(s.mode === "quiz" ? [
        { id: "kind", type: "choice", label: w("kind"), value: q.kind, options: KINDS.map((id) => ({ id, label: w(id) })) },
        { id: "level", type: "choice", label: w("level"), value: q.level, options: ["known", "all"].map((id) => ({ id, label: w(id) })) },
        q.state === "ask" && q.choices.length > 0 && { id: "answer", type: "choice", label: w(q.kind), value: q.guess ?? "", options: q.choices.map((id) => ({ id, label: label(id) })) },
        q.state === "ask" && { id: "show", type: "button", label: w("show") },
        { id: "next", type: "button", label: w("next"), main: true, disabled: q.state === "ask" || q.state === "over" },
        { id: "again", type: "button", label: w("again") },
      ] : [
        { id: "names", type: "toggle", label: w("names"), value: s.names },
        { id: "capitals", type: "toggle", label: w("capitals"), value: s.capitals },
        { id: "continents", type: "toggle", label: w("continents"), value: s.continents },
        { id: "clearMarks", type: "button", label: w("clearMarks"), icon: PiEraserBold, confirm: w("clearAsk"), disabled: !Object.keys(s.marks).length },
        { id: "clearNotes", type: "button", label: w("clearNotes"), icon: PiTrashBold, confirm: w("clearNotesAsk"), disabled: !s.notes.length },
        s.rule.length > 0 && { id: "clearRule", type: "button", label: w("clearRule") },
      ]),
    ];
  },
};

// 176 outlines: drawn again only when their colours change, not as the map is moved.
const Countries = memo(function Countries({ paths, fills, strong }) {
  return Object.keys(paths).map((id) => <path key={id} d={paths[id]} fill={fills[id]} stroke={strong === id ? "#0f172a" : "#fff"} strokeWidth={strong === id ? 2.2 : 0.7} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />);
}, (a, b) => a.paths === b.paths && a.strong === b.strong && JSON.stringify(a.fills) === JSON.stringify(b.fills));

const icons = { explore: PiHandPointingBold, mark: PiPaintBucketBold, note: PiNotePencilBold, measure: PiRulerBold, quiz: PiQuestionBold };
const nice = (v) => { const ten = 10 ** Math.floor(Math.log10(v)); return [5, 2, 1].find((k) => k * ten <= v) * ten; };
const degree = (v, [plus, minus], number) => `${number.format(Math.abs(v))}° ${v >= 0 ? plus : minus}`;

export default function Worldmap() {
  const tool = useTool(def);
  const { state: s, act, w, lang, locale } = tool;
  const { earth, failed } = useEarth();
  const held = useRef(null);
  const [cursor, setCursor] = useState([545, 200]);
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const { x: cx, y: cy, z } = s.view;
  const quiz = s.mode === "quiz" ? s.quiz : null;
  const name = (id) => countryName(id, lang, locale);
  const capital = (id) => (PLACES[id].capital ? pick(PLACES[id].capital, lang) : w("noCapital"));
  const order = useMemo(() => Object.keys(PLACES).sort((a, b) => countryName(a, lang, locale).localeCompare(countryName(b, lang, locale), locale)), [lang, locale]);

  const k = useKitWords();
  const look = tool.watching ? null : {
    level: z, turns: false, words: lookWords(k), from: () => s.view, limit: (start, by) => clamp(start.z * by, 1, 10) / start.z, home: () => act("view", { x: W / 2, y: H / 2, z: 1 }),
    move: (start, { dx, dy, by }) => { const near = clamp(start.z * by, 1, 10); act("view", { x: start.x - dx * H / near, y: start.y - dy * H / near, z: near }); },
  };
  useRemoteLook(tool.id, look);
  const hands = useHands(look);
  const screen = ([x, y]) => [(x - cx) * z + W / 2, (y - cy) * z + H / 2];
  const back = (x, y) => [(x - W / 2) / z + cx, (y - H / 2) / z + cy];
  const tap = (x, y) => {
    const spot = back(x, y);
    const near = 9 / z;
    if (s.mode === "note" || s.mode === "measure") {
      const place = invert(...spot);
      if (onEarth(place)) act(s.mode === "note" ? "addNote" : "ruler", place);
      return;
    }
    const id = countryAt(earth.shapes, spot, near, quiz && quiz.state === "ask" && !quiz.choices.length ? quiz.q : null);
    if (quiz) { if (id && !quiz.choices.length) act("answer", id); } else if (s.mode === "mark") { if (id) act("paint", id); } else act("sel", id);
  };
  const point = (kind, { x, y }, event) => {
    if (kind === "down") { held.current = { x, y, cx, cy, far: false }; return; }
    const now = held.current;
    if (!now) return;
    if (!now.far && Math.hypot(x - now.x, y - now.y) > 7) now.far = true;
    if (kind === "move") { if (now.far && z > 1) act("view", { x: now.cx - (x - now.x) / z, y: now.cy - (y - now.y) / z, z }); return; }
    held.current = null;
    // Two fingers that begin to zoom call the press off.
    if (!now.far && event.type !== "pointercancel") tap(now.x, now.y);
  };

  // Names that fit, the larger countries first; none over another.
  const written = () => {
    const taken = [];
    const put = (id, kind, x, y, size, text) => {
      const wide = text.length * size * 0.56;
      const box = [kind === "c" ? x - 12 : x - wide / 2, y - size, kind === "c" ? x + wide : x + wide / 2, y + 4];
      if (box[0] < 0 || box[2] > W || box[1] < 0 || box[3] > H || taken.some((other) => box[0] < other[2] && box[2] > other[0] && box[1] < other[3] && box[3] > other[1])) return;
      taken.push(box);
      taken[taken.length - 1].item = { id, kind, x, y, size, text };
    };
    const ids = Object.keys(earth.labels).sort((a, b) => (b === s.sel) - (a === s.sel) || earth.labels[b].size - earth.labels[a].size);
    for (const id of ids) {
      const label = earth.labels[id];
      if (s.names) {
        const size = clamp(10 + z * 1.1, 12, 18);
        const [x, y] = screen([label.x, label.y]);
        if (label.wide * z > name(id).length * size * 0.5) put(id, "n", x, y + 4, size, name(id));
      }
      if (s.capitals && z >= 2 && PLACES[id].capital && PLACES[id].ask) {
        const [x, y] = screen(project(PLACES[id].lon, PLACES[id].lat));
        put(id, "c", x + 8, y - 4, 13, capital(id));
      }
    }
    return taken.map((box) => box.item);
  };
  const strong = quiz ? (quiz.state === "right" || quiz.state === "told" || (quiz.state === "ask" && quiz.choices.length) ? quiz.q : null) : s.sel;
  const fills = Object.fromEntries(Object.keys(PLACES).map((id) => {
    if (quiz && quiz.q === id) { if (quiz.state === "right") return [id, "#16a34a"]; if (quiz.state === "told" || quiz.choices.length) return [id, "#f59e0b"]; }
    if (quiz && quiz.guess === id && !quiz.choices.length) return [id, "#f87171"];
    if (!quiz && s.marks[id]) return [id, s.marks[id]];
    const color = CONTINENTS[PLACES[id].continent].color;
    return [id, s.continents ? soft(color, 0.62) : "#cbd5b1"];
  }));
  const line = s.rule.length === 2 ? shortest(...s.rule).map(([lon, lat]) => screen(project(lon, lat))) : [];
  // A way across the map's edge is drawn in two.
  const pieces = line.reduce((list, p, n) => { if (n && Math.abs(p[0] - line[n - 1][0]) < (W / 3) * z) list[list.length - 1].push(p); else list.push([p]); return list; }, []);
  const [, midLat] = invert(cx, cy);
  const perUnit = distance([0, midLat], [1, midLat]) / (project(1, midLat)[0] - project(0, midLat)[0]) / z;
  const bar = nice(perUnit * 150);
  const info = !quiz && s.sel ? s.sel : null;
  const verdict = quiz && (quiz.state === "over" ? w("over") : quiz.state === "right" ? w("yes", { c: name(quiz.q) }) : quiz.state === "told" ? w("told", { c: quiz.kind === "cap" ? `${name(quiz.q)} – ${capital(quiz.q)}` : name(quiz.q) }) : quiz.guess ? w(quiz.choices.length ? "noText" : "no", { c: quiz.kind === "cap" ? capital(quiz.guess) : name(quiz.guess) }) : null);
  return (
    <Stage tool={tool} look={false} controls={["mode", "region", "zoom", "kind", "level", "show", "next", "again", "answer"]}>
      {!tool.watching && <Palette label={w("mode")} value={s.mode} onChange={(id) => act("mode", id)} options={MODES.map((id) => ({ id, label: w(id), Icon: icons[id] }))} />}
      {quiz && (
        <div className="lab-quiz" role="status">
          <p className="lab-title">{quiz.state === "over" ? w(quiz.right + quiz.wrong ? "over" : "none") : w(`ask${quiz.kind}`, { c: quiz.kind === "capfind" ? capital(quiz.q) : name(quiz.q) })}</p>
          <p className="lab-score"><span data-good="">{w("right")} <b>{quiz.right}</b></span><span data-bad="">{w("wrong")} <b>{quiz.wrong}</b></span><span>{w("left")} <b>{quiz.left.length + (quiz.state === "ask" ? 1 : 0)}</b></span></p>
        </div>
      )}
      <div ref={hands} className="lab-map">
        {earth ? (
          <Canvas width={W} height={H} label={w("map")} className="lab-sea" onPoint={tool.watching ? undefined : point} style={z > 1 && !tool.watching ? { cursor: "grab" } : undefined} dir="ltr">
            <g transform={`translate(${W / 2 - cx * z} ${H / 2 - cy * z}) scale(${z})`}><Countries paths={earth.paths} fills={fills} strong={strong} /></g>
            {s.capitals && !quiz && Object.keys(PLACES).filter((id) => PLACES[id].capital).map((id) => {
              const [x, y] = screen(project(PLACES[id].lon, PLACES[id].lat));
              return x < 0 || x > W || y < 0 || y > H ? null : <circle key={id} cx={x} cy={y} r={z > 2 ? 4 : 2.4} fill="#b91c1c" stroke="#fff" strokeWidth="1" />;
            })}
            {!quiz && written().map(({ id, kind, x, y, size, text }) => <text key={id + kind} x={x} y={y} fontSize={size} textAnchor={kind === "c" ? "start" : "middle"} stroke="#fff" strokeWidth="3" strokeOpacity="0.8" paintOrder="stroke" style={kind === "c" ? { fill: "#7f1d1d" } : undefined}>{text}</text>)}
            {!quiz && pieces.map((list, n) => <polyline key={n} points={list.map((p) => p.join(",")).join(" ")} fill="none" stroke="#0f172a" strokeWidth="3" strokeDasharray="9 6" strokeLinecap="round" />)}
            {!quiz && s.rule.map((p, n) => { const [x, y] = screen(project(...p)); return <circle key={n} cx={x} cy={y} r="7" fill="#fff" stroke="#0f172a" strokeWidth="3.5" />; })}
            {!quiz && s.notes.map((one, n) => {
              const [x, y] = screen(project(one.lon, one.lat));
              if (x < -20 || x > W + 20 || y < 0 || y > H + 30) return null;
              const text = one.text || String(n + 1);
              const wide = Math.max(30, text.length * 8.6 + 20);
              return <g key={one.id} transform={`translate(${x} ${y})`}><path d={`M0,0L-7,-13H${-wide / 2 + 8}a8,8 0 0 1 -8,-8v-14a8,8 0 0 1 8,-8h${wide - 16}a8,8 0 0 1 8,8v14a8,8 0 0 1 -8,8H7Z`} fill="#fef9c3" stroke="#a16207" strokeWidth="1.5" /><text y="-22" textAnchor="middle" fontSize="15">{text}</text></g>;
            })}
            <g transform={`translate(20 ${H - 22})`}><path d={`M0,-7V0H${bar / perUnit}V-7`} fill="none" stroke="#1e3a5f" strokeWidth="2.5" /><text x={bar / perUnit / 2} y="-10" fontSize="14" textAnchor="middle">{w("km", { n: number.format(bar) })}</text></g>
            <g transform={`translate(${W - 30} 40)`}><path d="M0,-16L8,10L0,4L-8,10Z" fill="#1e3a5f" /><text y="-20" fontSize="15" textAnchor="middle">{w("north")}</text></g>
            {!tool.watching && <Handle x={cursor[0]} y={cursor[1]} label={w("cursor")} onPress={() => tap(...cursor)} onKey={(dx, dy) => setCursor(([x, y]) => [clamp(x + dx * 12, 0, W), clamp(y + dy * 12, 0, H)])} style={{ pointerEvents: "none" }}><path className="lab-cursor" d="M-14,0H14M0,-14V14" fill="none" /></Handle>}
          </Canvas>
        ) : <p className="lab-wait" role="status">{w(failed ? "failed" : "loading")}</p>}
        {!tool.watching && earth && <span className="lab-zoom" data-noprint><IconButton Icon={PiMagnifyingGlassPlusBold} label={w("closer")} disabled={z >= 10} onClick={() => act("zoom", z * 1.5)} /><IconButton Icon={PiMagnifyingGlassMinusBold} label={w("wider")} disabled={z <= 1} onClick={() => act("zoom", z / 1.5)} /></span>}
      </div>
      {quiz && verdict && <p className="lab-verdict" data-good={quiz.state === "right" || undefined} data-bad={quiz.state === "ask" || undefined} role="status">{quiz.state === "right" ? <PiCheckCircleBold aria-hidden="true" /> : quiz.state === "ask" && <PiXCircleBold aria-hidden="true" />}{verdict}</p>}
      {quiz && quiz.choices.length > 0 && quiz.state === "ask" && (
        <div className="lab-answers">{quiz.choices.map((id) => <button key={id} type="button" className="kit-tap" data-bad={quiz.guess === id || undefined} disabled={tool.watching} onClick={() => act("answer", id)}>{quiz.kind === "cap" ? capital(id) : name(id)}</button>)}</div>
      )}
      {info && s.mode !== "measure" && (
        <dl className="lab-facts" aria-live="polite">
          <div><dt>{w(PLACES[info].territory && !info.startsWith("x-") ? "territory" : "country")}</dt><dd>{name(info)}</dd></div>
          <div><dt>{w("capital")}</dt><dd>{capital(info)}</dd></div>
          <div><dt>{w("continent")}</dt><dd>{[PLACES[info].continent, TWO_SIDED[info]].filter(Boolean).map((id) => w(id)).join(" / ")}</dd></div>
          {PLACES[info].capital && <div><dt>{w("place")}</dt><dd className="lab-small">{degree(PLACES[info].lat, lang === "tr" ? ["K", "G"] : ["N", "S"], number)}, {degree(PLACES[info].lon, lang === "tr" ? ["D", "B"] : ["E", "W"], number)}</dd></div>}
        </dl>
      )}
      {!quiz && s.mode === "measure" && s.rule.length === 2 && <p className="lab-title" role="status">{w("km", { n: new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(distance(...s.rule)) })}</p>}
      {!tool.watching && (
        <div className="lab-row">
          <Pick tool={tool} id="region" />
          {!quiz && s.mode !== "measure" && s.mode !== "note" && (
            <SearchChoice className="lab-pick" label={w("country")} value={s.sel ?? ""} onChange={(id) => act("sel", id || null)}
              options={[{ id: "", label: w("choose") }, ...order.map((id) => ({ id, label: name(id), find: PLACES[id].capital ? pick(PLACES[id].capital, lang) : "" }))]} />
          )}
          {quiz && <Controls tool={tool} only={["kind", "level"]} />}
          {quiz && <Controls tool={tool} only={["show", "next", "again"]} />}
          {s.mode === "mark" && <Swatches value={s.color} onChange={(c) => act("color", c)} />}
        </div>
      )}
      {!tool.watching && s.mode === "note" && s.notes.length > 0 && (
        <div className="lab-notes">{s.notes.map((one, n) => <span key={one.id}><input className="tool-input" value={one.text} maxLength={80} placeholder={w("noteNew")} aria-label={w("noteText", { n: n + 1 })} onChange={(event) => act("note", { id: one.id, text: event.target.value })} /><IconButton Icon={PiTrashBold} label={w("remove")} onClick={() => act("dropNote", one.id)} /></span>)}</div>
      )}
      {!tool.watching && !quiz && <p className="tool-hint">{w(`hint${s.mode}`)} {w("about")}</p>}
    </Stage>
  );
}
