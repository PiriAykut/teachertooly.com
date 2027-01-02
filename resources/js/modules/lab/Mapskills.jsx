/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./newhumanities.css";
import { memo, useRef } from "react";
import { PiArrowRightBold, PiCheckCircleFill, PiQuestionBold, PiXBold, PiXCircleFill } from "react-icons/pi";
import { userCountry } from "../../utils/country";
import { playEffect } from "../../utils/sounds";
import { Canvas, Handle } from "../kit/ui";
import useTool from "../kit/useTool";
import { bearing, cellOf, centimetres, cities, cityIds, CM, COLS, goodTask, HEIGHT, KM_A_DEGREE, makeTask, metres, minutesAhead, near, placeIds, places, ROWS, scales, WALK, wayOf, WIDTH } from "./mapskills.logic";
import { clamp, flag, oneOf, settings, within } from "./science.logic";
import { Arrow, Facts, Lab, Spot, T, useNumber } from "./scienceParts";
import { invert, project } from "./visual/earth";
import { PLACES } from "./visual/places.data";
import useEarth from "./visual/useEarth";

const words = {
  mode: ["Konu", "Topic"], directions: ["Yönler", "Directions"], scale: ["Ölçek Ve Uzaklık", "Scale And Distance"], grid: ["Kareli Harita", "Grid References"], coords: ["Enlem Ve Boylam", "Latitude And Longitude"],
  museum: ["Müze", "Museum"], mosque: ["Cami", "Mosque"], hospital: ["Hastane", "Hospital"], stadium: ["Stadyum", "Stadium"], school: ["Okul", "School"], park: ["Park", "Park"], library: ["Kütüphane", "Library"], home: ["Ev", "Home"], market: ["Market", "Shop"], post: ["Postane", "Post Office"], fire: ["İtfaiye", "Fire Station"], station: ["İstasyon", "Station"],
  n: ["Kuzey", "North"], ne: ["Kuzeydoğu", "North-East"], e: ["Doğu", "East"], se: ["Güneydoğu", "South-East"], s: ["Güney", "South"], sw: ["Güneybatı", "South-West"], w: ["Batı", "West"], nw: ["Kuzeybatı", "North-West"],
  "s.n": ["K", "N"], "s.e": ["D", "E"], "s.s": ["G", "S"], "s.w": ["B", "W"], "s.ne": ["KD", "NE"], "s.se": ["GD", "SE"], "s.sw": ["GB", "SW"], "s.nw": ["KB", "NW"],
  ankara: ["Ankara", "Ankara"], istanbul: ["İstanbul", "Istanbul"], london: ["Londra", "London"], newyork: ["New York", "New York"], rio: ["Rio De Janeiro", "Rio De Janeiro"], sydney: ["Sidney", "Sydney"], tokyo: ["Tokyo", "Tokyo"], cairo: ["Kahire", "Cairo"], nairobi: ["Nairobi", "Nairobi"], moscow: ["Moskova", "Moscow"], mecca: ["Mekke", "Mecca"], buenosaires: ["Buenos Aires", "Buenos Aires"], city: ["Şehir", "City"],
  from: ["Başlangıç", "From"], to: ["Hedef", "To"], fromPin: ["Başlangıç iğnesi: {p}", "Start pin: {p}"], toPin: ["Hedef iğnesi: {p}", "Goal pin: {p}"], here: ["haritada bir nokta", "a point on the map"], way: ["Yön", "Direction"], azimuth: ["Azimut (Kuzeyden Saat Yönünde)", "Bearing (Clockwise From North)"],
  paper: ["Haritadaki Uzunluk", "Length On The Map"], real: ["Gerçek Uzaklık", "Real Distance"], scaleIs: ["Ölçek", "Scale"], oneCm: ["Haritada 1 cm", "1 cm On The Map"], walk: ["Yürüyerek", "On Foot"], minutes: ["{n} dk", "{n} min"],
  cell: ["Kare", "Square"], inCell: ["Bu Karede", "In This Square"], nothing: ["Yapı yok", "No building"], lat: ["Enlem (Paralel)", "Latitude"], lon: ["Boylam (Meridyen)", "Longitude"], equator: ["Ekvator", "Equator"], greenwich: ["Başlangıç Meridyeni", "Prime Meridian"], toEquator: ["Ekvator’a Uzaklık", "Distance To The Equator"], sunTime: ["Greenwich’e Göre Yerel Saat", "Local Time From Greenwich"], ahead: ["{h} sa {m} dk ileri", "{h} h {m} min ahead"], behind: ["{h} sa {m} dk geri", "{h} h {m} min behind"], same: ["Aynı", "The same"],
  hemis: ["Yarım Küre", "Hemisphere"], circles: ["Dönenceler Ve Kutup Daireleri", "Tropics And Polar Circles"], cancer: ["Yengeç Dönencesi", "Tropic Of Cancer"], capricorn: ["Oğlak Dönencesi", "Tropic Of Capricorn"], arctic: ["Kuzey Kutup Dairesi", "Arctic Circle"], antarctic: ["Güney Kutup Dairesi", "Antarctic Circle"],
  task: ["Görev Ver", "Give A Task"], next: ["Sonraki Görev", "Next Task"], end: ["Görevi Bitir", "End The Tasks"], score: ["Doğru: {n} / {all}", "Right: {n} / {all}"], right: ["Doğru!", "Right!"], wrong: ["Doğrusu: {a}", "The answer: {a}"],
  "q.way": ["{a} → {b}: Hangi yöne gidilir?", "{a} → {b}: Which way do you go?"], "q.length": ["{a} – {b} arası haritada {n} cm. Gerçekte ne kadar?", "{a} – {b} is {n} cm on the map. How far is it really?"], "q.find": ["{c} karesinde hangi yapı var?", "What is in square {c}?"], "q.cell": ["Hangi karede: {a}?", "Which square: {a}?"], "q.point": ["Hangi nokta: {p}?", "Which point is {p}?"],
  hintTown: ["İğneleri sürükleyin ya da bir yapıya dokunun.", "Drag the pins, or tap a building."], hintGrid: ["Bir yapıya ya da kareye dokunun: önce harf (sütun), sonra sayı (satır) okunur.", "Tap a building or a square: read the letter (column) first, then the number (row)."], hintWorld: ["Haritada bir yere dokunun ya da iğneyi sürükleyin.", "Tap a place on the map, or drag the pin."], town: ["Mahalle haritası", "Map of a neighbourhood"], world: ["Paralel ve meridyenleriyle dünya haritası", "World map with its parallels and meridians"], pin: ["İğne: {p}", "Pin: {p}"], failed: ["Harita yüklenemedi.", "The map could not be loaded."],
  note: ["Mahalle hayalîdir; haritada kuzey yukarıdadır. Uzunluklar 18 × 10 cm’lik bir kâğıda göredir, ekrandaki cetvelle ölçülmez. Uzaklıklar kuş uçuşudur. Yürüme hızı saatte 4,5 km alınmıştır. İki paralel arası yaklaşık 111 km’dir; yerel saat farkı her meridyen için 4 dakikadır ve ülkelerin kullandığı ortak saatten farklı olabilir. Şehirlerin koordinatları tam dereceye yuvarlanmıştır.", "The town is made up; north is at the top. Lengths are for a sheet of 18 × 10 cm, not for a ruler held against the screen. Distances are as the crow flies. Walking is taken as 4.5 km an hour. Parallels are about 111 km apart; local sun time changes by 4 minutes for each meridian and may differ from a country's clock. City coordinates are rounded to whole degrees."],
};
const modes = ["directions", "scale", "grid", "coords"];
const fields = settings({ mode: oneOf(...modes), scale: oneOf(...scales), circles: flag });
const spot = (p) => Array.isArray(p) && p.length === 2 && Number.isInteger(p[0]) && Number.isInteger(p[1]) && within(p[0], 0, WIDTH) && within(p[1], 0, HEIGHT);
const count = (n) => Number.isInteger(n) && n >= 0 && n < 1e6;
const place = (value) => {
  if (!Array.isArray(value) || value.length !== 2 || !value.every(Number.isFinite)) return null;
  const at = [Math.round(clamp(value[0], 0, WIDTH)), Math.round(clamp(value[1], 0, HEIGHT))];
  const id = near({ x: at[0], y: at[1] }, 22);
  return id ? [...places[id]] : at;
};
// The capital of the country this device is in.
const here = () => { const at = PLACES[userCountry()] ?? PLACES.TR; return { lon: Math.round(at.lon) || 0, lat: Math.round(at.lat) || 0 }; };
export const def = {
  id: "mapskills",
  words,
  initial: () => ({ mode: "directions", scale: 10000, circles: true, a: [...places.school], b: [...places.hospital], turn: "b", ...here(), task: null, answer: null, good: 0, asked: 0 }),
  check: (s) => (fields.check(s) && spot(s.a) && spot(s.b) && ["a", "b"].includes(s.turn) && Number.isInteger(s.lon) && within(s.lon, -180, 180) && Number.isInteger(s.lat) && within(s.lat, -90, 90)
    && (s.task === null || (goodTask(s.task) && s.task.mode === s.mode)) && (s.answer === null || (s.task !== null && s.task.options.includes(s.answer))) && count(s.good) && count(s.asked) && s.good <= s.asked ? s : null),
  reduce(s, action, value) {
    const ask = (next) => { const task = makeTask(next.mode, next.scale); return { ...next, task, answer: null, ...(next.mode === "coords" ? {} : { a: [...places[task.a]], b: [...places[task.b]] }) }; };
    switch (action) {
      case "mode": { const next = fields.put(s, action, value); return next === s ? s : { ...next, task: null, answer: null, good: 0, asked: 0 }; }
      case "scale": { const next = fields.put(s, action, value); return next === s ? s : s.task ? ask(next) : next; }
      case "a": case "b": { const at = s.task ? null : place(value); return at && at.join() !== s[action].join() ? { ...s, [action]: at } : s; }
      // A building that is tapped: the pins take turns.
      case "go": return placeIds.includes(value) && !s.task && s[s.turn === "a" ? "b" : "a"].join() !== places[value].join() ? { ...s, [s.turn]: [...places[value]], turn: s.turn === "a" ? "b" : "a" } : s;
      case "point": {
        if (s.task || !Array.isArray(value) || !value.every(Number.isFinite) || value.length !== 2) return s;
        const [lon, lat] = [Math.round(clamp(value[0], -180, 180)) || 0, Math.round(clamp(value[1], -90, 90)) || 0];
        return lon === s.lon && lat === s.lat ? s : { ...s, lon, lat };
      }
      case "city": return cityIds.includes(value) && !s.task ? { ...s, lon: cities[value][0], lat: cities[value][1] } : s;
      case "task": case "next": return ask(s);
      case "end": return s.task ? { ...s, task: null, answer: null, good: 0, asked: 0 } : s;
      case "answer": {
        const given = s.task?.options[value];
        return given === undefined || s.answer !== null ? s : { ...s, answer: given, asked: s.asked + 1, good: s.good + (given === s.task.right ? 1 : 0) };
      }
      default: return fields.put(s, action, value);
    }
  },
  controls: (s, w) => [
    ...fields.controls(s, w, ["mode"]),
    s.mode === "scale" && { id: "scale", type: "choice", label: w("scaleIs"), value: s.scale, options: scales.map((id) => ({ id, label: `1 : ${String(id).replace(/(\d)(?=(\d{3})+$)/g, "$1 ")}` })) },
    s.mode === "coords" && !s.task && { id: "city", type: "choice", label: w("city"), value: cityIds.find((id) => cities[id][0] === s.lon && cities[id][1] === s.lat) ?? "", options: cityIds.map((id) => ({ id, label: w(id) })) },
    s.task ? { id: "next", type: "button", label: w("next"), icon: PiArrowRightBold, main: true } : { id: "task", type: "button", label: w("task"), icon: PiQuestionBold, main: true },
    s.task && { id: "end", type: "button", label: w("end"), icon: PiXBold },
    ...fields.controls(s, w, [s.mode === "coords" && "circles"]),
  ],
};

// --- The town -------------------------------------------------------------
const Windows = ({ x, y, n, m = 1, w = 7, gap = 12, fill = "#bfe0f5" }) => Array.from({ length: n * m }, (_, k) => <rect key={k} x={x + (k % n) * gap} y={y + Math.floor(k / n) * 13} width={w} height="8" rx="1" fill={fill} />);
const Block = ({ w = 62, h = 34, wall, roof, top = 8 }) => <><rect x={-w / 2 + 4} y={-h / 2 + 4} width={w} height={h + 3} rx="3" fill="#0f172a" opacity=".13" /><rect x={-w / 2} y={-h / 2} width={w} height={h} rx="2" fill={wall} /><rect x={-w / 2 - 3} y={-h / 2 - top + 3} width={w + 6} height={top} rx="2" fill={roof} /></>;
const Tree = ({ x, y, r = 9, tone = "#4f9a54" }) => <g transform={`translate(${x} ${y})`}><ellipse cx="2" cy={r * 1.1} rx={r * 0.9} ry={r * 0.3} fill="#0f172a" opacity=".14" /><rect x="-1.500" y={r * 0.4} width="3" height={r * 0.7} fill="#8a6036" /><circle r={r} fill={tone} /><circle cx={-r * 0.3} cy={-r * 0.3} r={r * 0.5} fill="#fff" opacity=".2" /></g>;
const looks = {
  museum: () => <><Block w={58} h={30} wall="#efe3cc" roof="#d9c6a2" top={4} /><path d="M-33 -15L0 -31L33 -15Z" fill="#cbb58c" />{[-22, -8, 6, 20].map((x) => <rect key={x} x={x - 2} y="-12" width="6" height="25" fill="#fffaf0" />)}<rect x="-34" y="13" width="68" height="5" fill="#cbb58c" /></>,
  mosque: () => <><Block w={42} h={24} wall="#f3eee2" roof="#8fb3ae" top={3} /><path d="M-19 -10A19 17 0 0 1 19 -10Z" fill="#5f9a93" /><path d="M0 -27V-33" stroke="#c9a13b" strokeWidth="2" /><path d="M-31 14V-22L-28 -33L-25 -22V14ZM25 14V-22L28 -33L31 -22V14Z" fill="#f3eee2" stroke="#9fb8b4" /><path d="M-5 12V3A5 5 0 0 1 5 3V12Z" fill="#8a6036" /></>,
  hospital: () => <><Block w={64} h={36} wall="#f8fafc" roof="#dc5050" /><Windows x={-26} y={-8} n={2} m={2} /><Windows x={9} y={-8} n={2} m={2} /><rect x="-5" y="4" width="10" height="14" fill="#7aa9c9" /><path d="M-3 -13h6v-6h6v6h6v6h-6v6h-6v-6h-6z" transform="translate(-3 -6) scale(.8)" fill="#dc2626" stroke="#fff" /></>,
  stadium: () => <><ellipse cx="4" cy="4" rx="42" ry="28" fill="#0f172a" opacity=".13" /><ellipse rx="42" ry="28" fill="#cfd8e3" /><ellipse rx="34" ry="21" fill="#8fa3b8" /><rect x="-26" y="-14" width="52" height="28" rx="9" fill="#5fb35f" /><path d="M0 -14V14M-26 -5h7v10h-7M26 -5h-7v10h7" stroke="#fff" fill="none" strokeWidth="1.400" /><circle r="5" fill="none" stroke="#fff" strokeWidth="1.400" /></>,
  school: () => <><Block w={70} h={32} wall="#f8dca8" roof="#c2513c" /><path d="M-14 16V-14L0 -28L14 -14V16Z" fill="#fdeccb" stroke="#c2513c" strokeWidth="2" /><path d="M0 -28V-40h12l-3 3.500l3 3.500H0" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1" /><Windows x={-31} y={-7} n={1} m={2} w={11} /><Windows x={20} y={-7} n={1} m={2} w={11} /><circle cy="-11" r="5" fill="#fff" stroke="#8a6036" /><rect x="-5" y="3" width="10" height="13" fill="#8a5a33" /></>,
  library: () => <><Block w={62} h={34} wall="#e4d4f0" roof="#8459b0" /><Windows x={-25} y={-6} n={2} m={2} /><Windows x={10} y={-6} n={2} m={2} /><rect x="-4" y="3" width="8" height="14" fill="#5b3a85" /><path d="M0 -20q-8 -5 -15 -1v-10q7 -4 15 1q8 -5 15 -1v10q-7 -4 -15 1z" fill="#fff" stroke="#8459b0" strokeWidth="1.800" /></>,
  home: () => <><rect x="-18" y="-4" width="46" height="26" rx="3" fill="#0f172a" opacity=".13" /><rect x="-22" y="-8" width="44" height="26" fill="#fbe4bd" /><path d="M-29 -6L0 -29L29 -6L25 -2L0 -21L-25 -2Z" fill="#c9503a" /><path d="M-22 -4L0 -21L22 -4Z" fill="#fbe4bd" /><rect x="-5" y="3" width="10" height="15" fill="#8a5a33" /><Windows x={-18} y={2} n={2} w={9} gap={27} /></>,
  market: () => <><Block w={60} h={32} wall="#fdf6e3" roof="#2f8f83" top={6} /><path d="M-32 -12h64l4 12h-72z" fill="#fff" />{[0, 2, 4].map((n) => <path key={n} d={`M${-32 + n * 11} -12h10.700l${n < 2 ? -1 : 0.6} 12h-12z`} fill="#e2604a" />)}<rect x="-24" y="2" width="22" height="11" fill="#bfe0f5" /><rect x="6" y="2" width="14" height="14" fill="#2f8f83" /></>,
  post: () => <><Block w={58} h={32} wall="#fff3c4" roof="#e0a21a" /><rect x="-15" y="-13" width="30" height="18" rx="2" fill="#fff" stroke="#b7791f" strokeWidth="1.800" /><path d="M-15 -12L0 -1L15 -12" fill="none" stroke="#b7791f" strokeWidth="1.800" /><rect x="-5" y="8" width="10" height="8" fill="#8a5a33" /></>,
  fire: () => <><Block w={62} h={32} wall="#e2604a" roof="#8f2a1c" /><rect x="18" y="-36" width="12" height="24" fill="#c9503a" /><rect x="16" y="-39" width="16" height="5" fill="#8f2a1c" />{[-26, -2].map((x) => <g key={x}><rect x={x} y="-5" width="21" height="21" rx="1" fill="#f8fafc" /><path d={`M${x} 0h21M${x} 5h21M${x} 10h21`} stroke="#cbd5e1" /></g>)}</>,
  station: () => <><Block w={66} h={28} wall="#dbe7f3" roof="#35618f" /><path d="M-12 -12V-27L0 -36L12 -27V-12Z" fill="#eef4fa" stroke="#35618f" strokeWidth="2" /><circle cy="-22" r="6" fill="#fff" stroke="#35618f" strokeWidth="1.800" /><path d="M0 -25V-22H3" stroke="#0f172a" fill="none" /><Windows x={-28} y={-6} n={5} gap={12.5} /></>,
};
// Small houses that are only there to fill the streets.
const houses = [[165, 32, "#e7a77c"], [205, 62, "#9db8d6"], [540, 40, "#d9b184"], [575, 66, "#a8c69b"], [520, 72, "#d08c7d"], [165, 236, "#9db8d6"], [205, 262, "#d9b184"], [160, 275, "#d08c7d"], [280, 232, "#a8c69b"], [320, 262, "#e7a77c"], [275, 272, "#9db8d6"], [330, 228, "#d08c7d"], [285, 335, "#d9b184"], [325, 362, "#9db8d6"], [280, 372, "#a8c69b"], [535, 340, "#e7a77c"], [565, 366, "#9db8d6"], [45, 140, "#a8c69b"], [85, 160, "#e7a77c"], [40, 345, "#d9b184"], [82, 362, "#d08c7d"], [655, 138, "#d9b184"], [690, 160, "#9db8d6"]];
const roads = ["M0 100H720", "M0 300H720", "M0 200H480", "M240 0V400", "M480 0V400", "M120 200V400", "M360 0V100", "M360 200V300", "M600 0V200", "M600 300V400", "M480 200H720"];
const Town = memo(function Town() {
  return (
    <>
      <rect width={WIDTH} height={HEIGHT} fill="#e6efd6" />
      <path d="M502 250Q510 218 560 219T660 218Q708 222 706 252T650 283T556 282T502 250Z" fill="#8fd0ee" stroke="#6bb8dc" strokeWidth="3" /><path d="M530 244q12 -6 24 0M586 262q12 -6 24 0M640 240q12 -6 24 0" fill="none" stroke="#fff" strokeWidth="2.500" strokeLinecap="round" opacity=".8" />
      <rect x="252" y="112" width="216" height="76" rx="12" fill="#b9dda0" /><path d="M252 150Q320 118 372 152T468 148" fill="none" stroke="#efe0b8" strokeWidth="7" />
      {roads.map((d) => <path key={d} d={d} stroke="#b9c0c6" strokeWidth="23" fill="none" />)}
      {roads.map((d) => <path key={d} d={d} stroke="#f7f8f8" strokeWidth="18" fill="none" />)}
      <path d="M612 388H720" stroke="#64748b" strokeWidth="3" /><path d="M612 394H720" stroke="#64748b" strokeWidth="3" />{Array.from({ length: 10 }, (_, n) => <path key={n} d={`M${617 + n * 11} 385v12`} stroke="#8a6036" strokeWidth="3" />)}
      {houses.map(([x, y, roof]) => <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}><rect x="-9" y="-6" width="24" height="19" rx="1" fill="#0f172a" opacity=".12" /><rect x="-12" y="-8" width="24" height="18" fill={roof} /><path d="M-12 1H12" stroke="#fff" opacity=".6" strokeWidth="1.500" /><path d="M-12 -8H12V1H-12Z" fill="#000" opacity=".08" /></g>)}
      {[[268, 128], [345, 172], [380, 128, "#6bb061"], [405, 168], [440, 126], [450, 170, "#6bb061"], [272, 174, "#6bb061"], [134, 130], [136, 168, "#6bb061"], [22, 190], [500, 128], [586, 176, "#6bb061"], [625, 20], [700, 92], [104, 26], [20, 100], [380, 270], [345, 350, "#6bb061"], [500, 372], [586, 330], [30, 286], [96, 286, "#6bb061"], [224, 332], [222, 366, "#6bb061"], [708, 205], [492, 288, "#6bb061"]].map(([x, y, tone]) => <Tree key={`${x}-${y}`} x={x} y={y} tone={tone} />)}
      <circle cx="312" cy="146" r="13" fill="#8fd0ee" stroke="#e2e8f0" strokeWidth="4" /><path d="M312 148q-7 -14 -8 -6M312 148q7 -14 8 -6M312 148v-14" stroke="#fff" strokeWidth="2.200" fill="none" strokeLinecap="round" />
      {placeIds.filter((id) => looks[id]).map((id) => <g key={id} transform={`translate(${places[id][0]} ${places[id][1] - 4})`}>{looks[id]()}</g>)}
    </>
  );
});
const Pin = ({ color, letter }) => <><ellipse cy="1" rx="9" ry="3.500" fill="#0f172a" opacity=".25" /><path d="M0 0C-5 -12 -16 -18 -16 -30A16 16 0 0 1 16 -30C16 -18 5 -12 0 0Z" fill={color} stroke="#fff" strokeWidth="3" /><circle cy="-30" r="10" fill="#fff" /><text y="-25" textAnchor="middle" style={{ fontSize: 14, fontWeight: 800, fill: color }}>{letter}</text><circle cy="-22" r="26" fill="transparent" /></>;
const Rose = ({ r, w, strong = null }) => (
  <>
    <circle r={r} fill="#fff" opacity=".68" stroke="#94a3b8" strokeWidth="1.500" />
    {Array.from({ length: 8 }, (_, n) => <path key={n} d={`M0 ${-r * (n % 2 ? 0.5 : 0.72)}L${r * 0.11} 0H${-r * 0.11}Z`} transform={`rotate(${n * 45})`} fill={n === 0 ? "#dc2626" : n % 2 ? "#a9b7c6" : "#475569"} />)}
    {["n", "ne", "e", "se", "s", "sw", "w", "nw"].map((id, n) => { const a = (n * Math.PI) / 4; const big = n % 2 === 0; return (big || r > 60) && <text key={id} x={Math.sin(a) * r * 0.86} y={-Math.cos(a) * r * 0.86 + (big ? 6 : 4)} textAnchor="middle" style={{ fontSize: big ? r * 0.25 : r * 0.17, fontWeight: 800, fill: strong === id ? "#6d28d9" : n === 0 ? "#dc2626" : "#334155" }}>{w(`s.${id}`)}</text>; })}
  </>
);

// --- The world ------------------------------------------------------------
const K = 760 / 960;
const put = (lon, lat) => { const [x, y] = project(lon, lat); return [x * K, y * K]; };
const curve = (list) => `M${list.map(([lon, lat]) => put(lon, lat).map((v) => v.toFixed(1)).join(",")).join("L")}`;
const parallel = (lat) => curve(Array.from({ length: 37 }, (_, n) => [-180 + n * 10, lat]));
const meridian = (lon) => curve(Array.from({ length: 19 }, (_, n) => [lon, -90 + n * 10]));
const edge = `${curve([...Array.from({ length: 19 }, (_, n) => [-180, -90 + n * 10]), ...Array.from({ length: 19 }, (_, n) => [180, 90 - n * 10])])}Z`;
const Land = memo(function Land({ paths }) { return <g transform={`scale(${K})`}>{Object.keys(paths).map((id) => <path key={id} d={paths[id]} fill="#8cc48a" stroke="#f0f9ee" strokeWidth=".7" />)}</g>; });

export default function Mapskills() {
  const tool = useTool(def);
  const { state: s, act, w, watching } = tool;
  const number = useNumber(tool);
  const { earth, failed } = useEarth();
  const held = useRef(null);
  const { task } = s;
  const world = s.mode === "coords";
  const answered = s.answer !== null;
  const free = !watching && !task;
  const nameAt = (p) => { const id = near({ x: p[0], y: p[1] }, 4); return id ? w(id) : w("here"); };
  const cm = centimetres(s.a, s.b);
  const ground = metres(cm, s.scale);
  const long = (m) => (m >= 1000 ? `${number(m / 1000, 2)} km` : `${number(m, 0)} m`);
  const turn = bearing(s.a, s.b);
  const same = s.a.join() === s.b.join();
  const degrees = (lon, lat) => `${Math.abs(lat)}°${lat ? ` ${w(lat > 0 ? "s.n" : "s.s")}` : ""}, ${Math.abs(lon)}°${lon ? ` ${w(lon > 0 ? "s.e" : "s.w")}` : ""}`;
  const show = (one) => (task.kind === "length" ? long(one) : task.kind === "cell" ? one : task.kind === "point" ? "ABCD"[task.options.indexOf(one)] : w(one));
  const answer = (one) => { act("answer", task.options.indexOf(one)); if (one === task.right) playEffect("correct"); };

  // --- pointing at the town: the pins are dragged, buildings are tapped.
  const X = 30;
  const Y = 26;
  const town = (type, { x, y }) => {
    const at = [x - X, y - Y];
    if (type === "down") {
      if (s.mode === "grid") { held.current = "b"; act("b", at); return undefined; }
      const hit = (p) => Math.hypot(at[0] - p[0], at[1] - p[1] + 22) < 40;
      held.current = hit(s.b) ? "b" : hit(s.a) ? "a" : null;
      if (!held.current) { const id = near({ x: at[0], y: at[1] }); if (id) act("go", id); return false; }
    } else if (type === "move" && held.current) act(held.current, s.mode === "grid" ? at : [at[0], at[1] + 14]);
    else held.current = null;
    return undefined;
  };
  const globe = (type, { x, y }) => { if (type !== "up") act("point", invert(x / K, y / K)); };

  const cell = cellOf(s.b);
  const inside = placeIds.filter((id) => cellOf(places[id]) === cell);
  const [pinX, pinY] = put(s.lon, s.lat);
  const minutes = Math.abs(minutesAhead(s.lon));
  const hideWay = task?.kind === "way" && !answered;
  const facts = {
    directions: [{ label: w("from"), value: nameAt(s.a), color: "#2563eb" }, { label: w("to"), value: nameAt(s.b), color: "#dc2626" }, { label: w("way"), value: same ? "—" : w(wayOf(turn)) }, { label: w("azimuth"), value: same ? "—" : `${number(turn, 0)}°` }],
    scale: [{ label: w("paper"), value: `${number(cm, 1)} cm` }, { label: w("oneCm"), value: long(s.scale / 100) }, { label: w("real"), value: long(ground) }, { label: w("walk"), value: w("minutes", { n: number(Math.ceil(ground / WALK), 0) }) }],
    grid: [{ label: w("cell"), value: cell }, { label: w("inCell"), value: inside.map((id) => w(id)).join(", ") || w("nothing") }],
    coords: [{ label: w("lat"), value: `${Math.abs(s.lat)}° ${s.lat ? w(s.lat > 0 ? "n" : "s") : ""}` }, { label: w("lon"), value: `${Math.abs(s.lon)}° ${s.lon ? w(s.lon > 0 ? "e" : "w") : ""}` }, { label: w("toEquator"), value: `≈ ${number(Math.abs(s.lat) * KM_A_DEGREE, 0)} km` }, { label: w("sunTime"), value: minutes ? w(s.lon > 0 ? "ahead" : "behind", { h: Math.floor(minutes / 60), m: minutes % 60 }) : w("same") }],
  }[s.mode];
  return (
    <Lab tool={tool} more={["circles"]} hint={task ? undefined : w(world ? "hintWorld" : s.mode === "grid" ? "hintGrid" : "hintTown")} note={w("note")} title={w(s.mode)}>
      {task && (
        <div className="lab-nh-ask lab-nh-quest" role="status">
          <b>{w(`q.${task.kind}`, { a: w(task.a), b: w(task.b), n: number(centimetres(places[task.a], places[task.b]), 1), c: cellOf(places[task.a]), p: task.kind === "point" ? degrees(...task.right.split(",").map(Number)) : "" })}</b>
          <small>{w("score", { n: s.good, all: s.asked })}</small>
        </div>
      )}
      {world ? (
        <Canvas width={760} height={380} label={w("world")} onPoint={free ? globe : undefined} className="lab-nh-world">
          <defs><linearGradient id="lab-nh-sea" x2="0" y2="1"><stop offset="0" stopColor="#bfe3f7" /><stop offset="1" stopColor="#9bd0ee" /></linearGradient></defs>
          <path d={edge} fill="url(#lab-nh-sea)" stroke="#5a9cc4" strokeWidth="2" />
          {earth && <Land paths={earth.paths} />}
          {failed && <T x="380" y="190">{w("failed")}</T>}
          {[-60, -30, 30, 60].map((lat) => <path key={lat} d={parallel(lat)} fill="none" stroke="#1e4f80" strokeWidth="1" opacity=".5" />)}
          {[-150, -120, -90, -60, -30, 30, 60, 90, 120, 150].map((lon) => <path key={lon} d={meridian(lon)} fill="none" stroke="#1e4f80" strokeWidth="1" opacity=".5" />)}
          {s.circles && [[23.44, "cancer"], [-23.44, "capricorn"], [66.56, "arctic"], [-66.56, "antarctic"]].map(([lat, id]) => { const [x, y] = put(-148, lat); return <g key={id}><path d={parallel(lat)} fill="none" stroke="#c2620c" strokeWidth="1.500" strokeDasharray="6 5" /><T x={Math.max(x, 90)} y={y - 5} size="s" anchor="start" color="#9a4a08" halo className="lab-sc-wide">{w(id)}</T></g>; })}
          <path d={parallel(0)} fill="none" stroke="#dc2626" strokeWidth="2.800" /><path d={meridian(0)} fill="none" stroke="#7c3aed" strokeWidth="2.800" />
          <T x={put(-170, 0)[0]} y={put(0, 0)[1] - 7} size="s" anchor="start" color="#b91c1c" halo>{w("equator")}</T>
          <T x={put(0, -57)[0] + 7} y={put(0, -57)[1]} size="s" anchor="start" color="#6d28d9" halo className="lab-sc-wide">{w("greenwich")}</T>
          {[-60, -30, 30, 60].map((lat) => <T key={lat} x={put(180, lat)[0] - 6} y={put(180, lat)[1] - 4} size="s" anchor="end" halo color="#1e4f80">{`${Math.abs(lat)}° ${w(lat > 0 ? "s.n" : "s.s")}`}</T>)}
          {[-120, -60, 60, 120].map((lon) => <T key={lon} x={put(lon, -7)[0] + 3} y={put(lon, -7)[1]} size="s" anchor="start" halo color="#1e4f80">{`${Math.abs(lon)}° ${w(lon > 0 ? "s.e" : "s.w")}`}</T>)}
          {task ? task.options.map((one, n) => { const [x, y] = put(...one.split(",").map(Number)); const state = answered ? (one === task.right ? "#15803d" : one === s.answer ? "#b91c1c" : "#94a3b8") : "#1d4ed8"; return <Spot key={one} label={"ABCD"[n]} onPress={answered || watching ? null : () => answer(one)}><circle cx={x} cy={y} r="17" fill={state} stroke="#fff" strokeWidth="3" /><text x={x} y={y + 6} textAnchor="middle" style={{ fontSize: 18, fontWeight: 800, fill: "#fff" }}>{"ABCD"[n]}</text></Spot>; }) : (
            <>
              <path d={curve(Array.from({ length: 13 }, (_, n) => [(s.lon * n) / 12, s.lat]))} fill="none" stroke="#1d4ed8" strokeWidth="3.500" strokeDasharray="2 6" strokeLinecap="round" /><path d={curve(Array.from({ length: 13 }, (_, n) => [s.lon, (s.lat * n) / 12]))} fill="none" stroke="#1d4ed8" strokeWidth="3.500" strokeDasharray="2 6" strokeLinecap="round" />
              {watching ? <g transform={`translate(${pinX} ${pinY})`}><Pin color="#dc2626" letter="" /></g> : <Handle x={pinX} y={pinY} label={w("pin", { p: degrees(s.lon, s.lat) })} onKey={(dx, dy) => act("point", [s.lon + dx, s.lat - dy])}><Pin color="#dc2626" letter="" /></Handle>}
            </>
          )}
        </Canvas>
      ) : (
        <Canvas width={756} height={432} label={w("town")} onPoint={free ? town : undefined}>
          <rect width="756" height="432" fill="#fffdf6" />
          {s.mode === "grid" && <>{Array.from({ length: COLS }, (_, n) => <T key={n} x={X + 60 + n * 120} y="20" color={cell[0] === "ABCDEF"[n] && !task ? "#1d4ed8" : "#475569"} style={{ fontWeight: 800 }}>{"ABCDEF"[n]}</T>)}{Array.from({ length: ROWS }, (_, n) => <T key={n} x="15" y={Y + 56 + n * 100} color={Number(cell[1]) === n + 1 && !task ? "#1d4ed8" : "#475569"} style={{ fontWeight: 800 }}>{n + 1}</T>)}</>}
          <svg x={X} y={Y} width={WIDTH} height={HEIGHT}><Town /></svg>
          <g transform={`translate(${X} ${Y})`}>
            {s.mode === "grid" && <g stroke="#1d4ed8" strokeWidth="2" opacity=".75">{[1, 2, 3, 4, 5].map((n) => <path key={n} d={`M${n * 120} 0V400`} />)}{[1, 2, 3].map((n) => <path key={n} d={`M0 ${n * 100}H720`} />)}</g>}
            <rect width={WIDTH} height={HEIGHT} fill="none" stroke="#334155" strokeWidth="3" />
            {s.mode === "grid" && !task && <rect x={"ABCDEF".indexOf(cell[0]) * 120} y={(Number(cell[1]) - 1) * 100} width="120" height="100" fill="#3b82f6" fillOpacity=".2" stroke="#1d4ed8" strokeWidth="5" />}
            {task?.mode === "grid" && answered && <rect x={"ABCDEF".indexOf(cellOf(places[task.a])[0]) * 120} y={(Number(cellOf(places[task.a])[1]) - 1) * 100} width="120" height="100" fill="#22c55e" fillOpacity=".2" stroke="#15803d" strokeWidth="5" />}
            {s.mode === "directions" && <g transform={`translate(${s.a[0]} ${s.a[1]})`} opacity=".93"><Rose r={66} w={w} strong={same || hideWay ? null : wayOf(turn)} /></g>}
            {placeIds.map((id) => <Spot key={id} label={w(id)} onPress={watching ? null : task ? (task.kind === "find" && !answered && task.options.includes(id) ? () => answer(id) : null) : () => act(s.mode === "grid" ? "b" : "go", s.mode === "grid" ? places[id] : id)}><rect x={places[id][0] - 40} y={places[id][1] - 40} width="80" height="80" rx="8" fill="transparent" /><T x={places[id][0]} y={places[id][1] + 34} size="s" halo style={{ fontWeight: 700 }}>{w(id)}</T></Spot>)}
            {s.mode !== "grid" && !same && <line className="lab-nh-march" x1={s.a[0]} y1={s.a[1]} x2={s.b[0]} y2={s.b[1]} stroke="#fff" strokeWidth="10" opacity=".8" />}
            {s.mode === "directions" && <Arrow x1={s.a[0]} y1={s.a[1]} x2={s.b[0]} y2={s.b[1]} color="#6d28d9" width={5} head={20} />}
            {s.mode === "scale" && !same && (
              <g transform={`translate(${s.a[0]} ${s.a[1]}) rotate(${turn - 90})`}>
                <rect y="-4" width={cm * CM} height="17" fill="#ffe9a8" stroke="#a16207" strokeWidth="1.500" opacity=".95" />
                {Array.from({ length: Math.floor(cm * 2 + 1e-6) + 1 }, (_, n) => <path key={n} d={`M${n * 20} -4v${n % 2 ? 6 : 11}`} stroke="#713f12" strokeWidth={n % 2 ? 1.2 : 2} />)}
                <g transform={`translate(${(cm * CM) / 2} ${turn > 180 ? 28 : -14}) rotate(${turn > 180 ? 180 : 0})`}><T y={turn > 180 ? 5 : 0} halo color="#713f12" style={{ fontWeight: 800 }}>{`${number(cm, 1)} cm`}</T></g>
              </g>
            )}
            {s.mode !== "grid" && [["a", "#2563eb", "fromPin"], ["b", "#dc2626", "toPin"]].map(([id, color, label]) => { const [x, y] = s[id]; return watching || task ? <g key={id} transform={`translate(${x} ${y})`}><Pin color={color} letter={id.toUpperCase()} /></g> : <Handle key={id} x={x} y={y} label={w(label, { p: nameAt(s[id]) })} onKey={(dx, dy) => act(id, [x + dx * 24, y + dy * 24])}><Pin color={color} letter={id.toUpperCase()} /></Handle>; })}
            {s.mode === "scale" && <g transform="translate(506 262)"><rect x="-10" y="-24" width={CM * 4 + 62} height="38" rx="8" fill="#fff" opacity=".93" />{[0, 1, 2, 3].map((n) => <rect key={n} x={n * CM} width={CM} height="7" fill={n % 2 ? "#fff" : "#1e293b"} stroke="#1e293b" strokeWidth="1.500" />)}{[0, 2, 4].map((n) => <T key={n} x={n * CM} y="-6" size="s" anchor={n ? "middle" : "start"}>{n === 4 ? long(metres(n, s.scale)) : number(metres(n, s.scale) / (metres(4, s.scale) >= 1000 ? 1000 : 1), 2)}</T>)}</g>}
            {s.mode !== "directions" && <g transform="translate(180 48)"><Rose r={27} w={w} /></g>}
          </g>
        </Canvas>
      )}
      {task ? (
        <>
          <div className="lab-nh-options lab-nh-four">{task.options.map((one) => <button key={one} type="button" disabled={answered || watching} data-state={answered ? (one === task.right ? "good" : one === s.answer ? "bad" : "off") : undefined} onClick={() => answer(one)}>{show(one)}</button>)}</div>
          {answered && <p className="lab-nh-status" role="status" data-tone={s.answer === task.right ? "good" : "bad"}>{s.answer === task.right ? <><PiCheckCircleFill aria-hidden="true" /><b>{w("right")}</b></> : <><PiXCircleFill aria-hidden="true" /><b>{w("wrong", { a: show(task.right) })}</b></>}</p>}
        </>
      ) : <Facts items={facts} />}
    </Lab>
  );
}
