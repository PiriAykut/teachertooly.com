/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useMemo } from "react";
import { PiArrowCounterClockwiseBold, PiEyeBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import useTool from "../kit/useTool";
import { Creature } from "./biologyAnimals";
import { Fade, Scene, Word } from "./biologyParts";
import { course, ids, isLink, links, numbersAt, species, STEPS, usual } from "./foodweb.logic";
import { clamp, elapsed, goodClock, started, stopped, within } from "./science.logic";
import { Arrow, Lab, Spot, useNumber, useRedraw } from "./scienceParts";

const words = {
  scrub: ["Deneyin Anı", "Moment Of The Experiment"],
  grass: ["Ot", "Grass"], bush: ["Böğürtlen", "Berry Bush"], grasshopper: ["Çekirge", "Grasshopper"], rabbit: ["Tavşan", "Rabbit"], mouse: ["Fare", "Mouse"], sparrow: ["Serçe", "Sparrow"], frog: ["Kurbağa", "Frog"], snake: ["Yılan", "Snake"], fox: ["Tilki", "Fox"], hawk: ["Şahin", "Hawk"], mushroom: ["Mantar (Ayrıştırıcı)", "Fungi (Decomposer)"],
  mode: ["Ne Yapalım", "What To Do"], live: ["Ağı Dene", "Test The Web"], build: ["Ağı Kur", "Build The Web"], take: ["Yok Et Ya Da Geri Getir", "Remove Or Bring Back"], nobody: ["Kimse", "Nobody"], calm: ["Dengeye Dön", "Back To Balance"], show: ["Bütün Bağları Göster", "Show All Links"], wipe: ["Bağları Sil", "Clear The Links"],
  balance: ["Ağ dengede", "The web is in balance"], balanceText: ["Bir canlıya dokunup onu yok edin. Kimler artar, kimler azalır? Önce tahmin edin.", "Tap a living thing to remove it. Who will increase, who will decrease? Guess first."],
  lost: ["{names} yok oldu", "{names} disappeared"], up: ["Artan: {names}", "More: {names}"], down: ["Azalan: {names}", "Fewer: {names}"],
  first: ["Besine dokunun", "Tap the food"], firstText: ["Önce yenen canlıya, sonra onu yiyene dokunun. Ok, enerjinin gittiği yönü gösterir.", "Tap what is eaten first, then who eats it. The arrow shows where the energy goes."], who: ["{name}: kim yer?", "{name}: who eats it?"], whoText: ["Onunla beslenen canlıya dokunun.", "Tap a living thing that feeds on it."],
  wrong: ["{food} → {eater} bu ağda yok", "{food} → {eater} is not in this web"], wrongText: ["Tekrar deneyin: ok, yenen canlıdan yiyene gider.", "Try again: the arrow goes from what is eaten to the eater."], full: ["Besin ağı tamam!", "The food web is complete!"], fullText: ["{n} bağın hepsini buldunuz.", "You found all {n} links."], found: ["Bulunan Bağ: {n} / {all}", "Links Found: {n} / {all}"],
  spot: ["{name}: {n}", "{name}: {n}"], scene: ["Çayırda bir besin ağı", "A food web in a meadow"], many: ["Her zamanki sayının yüzdesi", "Percent of the usual number"], energy: ["Ok: Enerjinin Yönü", "Arrow: Where Energy Goes"],
  note: ["Örnek bir çayır ağıdır ve sadeleştirilmiştir: gerçek ağlarda çok daha fazla tür ve bağ bulunur; serçe yavrularını böcekle besler, şahinin avı bölgeye göre değişir. Sayılar yaklaşık bir modelden gelir ve yalnızca artma ya da azalma yönünü göstermek içindir. 100, her zamanki sayı demektir. Ayrıştırıcılar bütün canlıların kalıntılarını parçalayıp mineralleri toprağa döndürür, bu yüzden tek tek bağlanmamıştır.", "An example meadow web, simplified: real webs have far more species and links; sparrows feed insects to their young, and what a hawk hunts depends on the region. The numbers come from a rough model and only show whether a species grows or shrinks. 100 is the usual number. Decomposers break down the remains of all living things and return minerals to the soil, so they are not linked one by one."],
};
const RATE = 2.2; // steps of the model in one second
const all = links.map((_, n) => n);
const now = (s, time) => numbersAt(course(s.start), clamp(elapsed(s.clock, time, RATE), 0, STEPS));
const round = (map) => Object.fromEntries(Object.entries(map).map(([id, value]) => [id, Number(value.toFixed(2))]));
export const def = {
  id: "foodweb",
  words,
  initial: () => ({ mode: "live", found: [], from: null, wrong: null, start: { ...usual(), fox: 0 }, clock: started(stopped(), serverNow()) }),
  check: (s) => (["live", "build"].includes(s.mode) && Array.isArray(s.found) && new Set(s.found).size === s.found.length && s.found.every((n) => Number.isInteger(n) && within(n, 0, links.length - 1)) && (s.from === null || ids.includes(s.from))
    && (s.wrong === null || (Array.isArray(s.wrong) && s.wrong.length === 2 && s.wrong.every((id) => ids.includes(id)))) && s.start && ids.every((id) => within(s.start[id], 0, 260)) && Object.keys(s.start).length === ids.length && goodClock(s.clock) && s.clock.at >= 0 ? s : null),
  reduce(s, action, value) {
    const time = serverNow();
    const toggle = (id) => {
      const numbers = now(s, time);
      return { ...s, start: round({ ...numbers, [id]: numbers[id] > 0 ? 0 : 50 }), clock: started(stopped(), time) };
    };
    switch (action) {
      case "mode": return ["live", "build"].includes(value) && value !== s.mode ? { ...s, mode: value, from: null, wrong: null } : s;
      case "take": return ids.includes(value) && s.mode === "live" ? toggle(value) : s;
      case "scrub": return within(value, 0, STEPS) ? { ...s, clock: stopped(value) } : s;
      case "calm": return { ...s, start: usual(), clock: stopped() };
      case "show": return { ...s, found: all, from: null, wrong: null };
      case "wipe": return s.found.length || s.from ? { ...s, found: [], from: null, wrong: null } : s;
      case "tap": {
        if (!ids.includes(value)) return s;
        if (s.mode === "live") return toggle(value);
        if (!s.from) return { ...s, from: value, wrong: null };
        if (s.from === value) return { ...s, from: null, wrong: null };
        const n = links.findIndex(([a, b]) => a === s.from && b === value);
        if (!isLink(s.from, value)) return { ...s, from: null, wrong: [s.from, value] };
        return { ...s, from: null, wrong: null, found: s.found.includes(n) ? s.found : [...s.found, n] };
      }
      default: return s;
    }
  },
  controls: (s, w) => [
    { id: "mode", type: "choice", label: w("mode"), value: s.mode, options: ["live", "build"].map((id) => ({ id, label: w(id) })) },
    ...(s.mode === "live" ? [
      { id: "calm", type: "button", label: w("calm"), icon: PiArrowCounterClockwiseBold, disabled: ids.every((id) => s.start[id] === 100) },
      { id: "take", type: "choice", label: w("take"), value: "", options: [{ id: "", label: w("nobody") }, ...ids.map((id) => ({ id, label: w(id) }))] },
    ] : [
      { id: "show", type: "button", label: w("show"), icon: PiEyeBold, disabled: s.found.length === links.length }, { id: "wipe", type: "button", label: w("wipe"), icon: PiArrowCounterClockwiseBold, disabled: !s.found.length },
    ]),
  ],
};

const wide = { grass: [236, 346], bush: [508, 346], grasshopper: [92, 250], mouse: [372, 240], rabbit: [640, 250], frog: [92, 128], sparrow: [508, 158], snake: [250, 118], fox: [706, 128], hawk: [420, 52], mushroom: [712, 352] };
const tall = { grass: [140, 556], bush: [320, 556], grasshopper: [64, 426], mouse: [222, 414], rabbit: [378, 426], frog: [64, 268], sparrow: [300, 290], snake: [150, 170], fox: [378, 156], hawk: [248, 54] };
const tones = { 1: "#e3f4d3", 2: "#fdf3cf", 3: "#fde3cd", 4: "#fbd3d0", 5: "#ead9f8" };
const edges = { 1: "#5c9a3c", 2: "#c79a1f", 3: "#d4742c", 4: "#cf4440", 5: "#8b4fc0" };
const R = 36;

export default function Foodweb() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const live = s.mode === "live";
  const path = useMemo(() => course(s.start), [s.start]);
  const when = clamp(elapsed(s.clock, serverNow(), RATE), 0, STEPS);
  useRedraw(live && s.clock.since !== null && when < STEPS);
  const numbers = live ? numbersAt(path, when) : usual();
  const list = (test) => ids.filter(test).map((id) => w(id)).join(", ");
  const gone = ids.filter((id) => numbers[id] <= 0);
  const names = (test) => list((id) => numbers[id] > 0 && test(numbers[id]));
  const [up, down] = [names((n) => n > 104), names((n) => n < 96)];
  const shown = live ? all : s.found;
  const say = live ? (gone.length || up || down ? null : ["balance", "balanceText"]) : s.wrong ? ["wrong", "wrongText"] : s.from ? ["who", "whoText"] : s.found.length === links.length ? ["full", "fullText"] : ["first", "firstText"];
  const vars = { name: s.from ? w(s.from) : "", food: s.wrong ? w(s.wrong[0]) : "", eater: s.wrong ? w(s.wrong[1]) : "", n: links.length };
  return (
    <Lab tool={tool} drag={live ? { x: { label: w("scrub"), value: when, set: (at) => act("scrub", at), min: 0, max: STEPS } } : null} without={["take"]} note={w("note")}>
      <p className="lab-sc-say" role="status" data-tone={!live && s.wrong ? "bad" : say?.[0] === "full" ? "good" : undefined} style={{ minHeight: "3.2rem", alignContent: "center" }}>
        {say ? <><b>{w(say[0], vars)}</b><span>{w(say[1], vars)}</span></> : <>{gone.length > 0 && <b>{w("lost", { names: gone.map((id) => w(id)).join(", ") })}</b>}{up && <span style={{ color: "#15803d" }}>{w("up", { names: up })}</span>}{down && <span style={{ color: "#b91c1c" }}>{w("down", { names: down })}</span>}</>}
      </p>
      <Scene width={788} height={412} crop={[0, 0, 440, 626]} label={w("scene")}>
        {(narrow) => {
          const at = narrow ? tall : wide;
          return (
            <g>
              <defs><Fade id="bi-meadow" from="#eaf6ff" to="#f3fae6" /></defs>
              <rect width="788" height="630" fill="url(#bi-meadow)" />
              <path d={narrow ? "M0 520Q120 480 240 515T440 500V630H0Z" : "M0 316Q200 276 400 312T788 300V412H0Z"} fill="#d7edbd" />
              {links.map(([a, b], n) => {
                if (!shown.includes(n)) return null;
                const [[x1, y1], [x2, y2]] = [at[a], at[b]];
                const long = Math.hypot(x2 - x1, y2 - y1);
                const [ux, uy] = [(x2 - x1) / long, (y2 - y1) / long];
                const stop = R + 6 + 20 * Math.max(0, -uy) ** 3; // not under the eater's name
                const dead = numbers[a] <= 0 || numbers[b] <= 0;
                return <Arrow key={n} x1={x1 + ux * (R + 2)} y1={y1 + uy * (R + 2)} x2={x2 - ux * stop} y2={y2 - uy * stop} color={dead ? "#cbd5e1" : edges[species[b]]} width={dead ? 2 : 1.5 + 2 * Math.sqrt(numbers[a] / 100)} head={13} dashed={dead} opacity={dead ? 0.8 : 0.78} />;
              })}
              {ids.map((id) => {
                const [x, y] = at[id];
                const n = numbers[id];
                const dead = n <= 0;
                const way = n > 104 ? 1 : n < 96 && !dead ? -1 : 0;
                const chosen = s.from === id;
                return (
                  <Spot key={id} label={w("spot", { name: w(id), n: number(n, 0) })} pressed={chosen} onPress={tool.watching ? null : () => act("tap", id)} transform={`translate(${x} ${y})`}>
                    <circle r={R} fill={dead ? "#eef1f5" : tones[species[id]]} stroke={chosen ? "#0f172a" : dead ? "#94a3b8" : edges[species[id]]} strokeWidth={chosen ? 5 : 3} strokeDasharray={dead ? "6 5" : undefined} />
                    <g opacity={dead ? 0.25 : 1} style={{ filter: dead ? "grayscale(1)" : undefined }}><Creature kind={id} y={id === "hawk" ? 2 : 0} k={dead ? 0.56 : clamp(0.56 * (n / 100) ** 0.33, 0.3, 0.72)} /></g>
                    {dead && <path d="M-20 -20L20 20M20 -20L-20 20" stroke="#dc2626" strokeWidth="6" strokeLinecap="round" />}
                    <Word y={R + (narrow ? 19 : 16)} size={narrow ? 18 : 14.5} halo style={{ fontWeight: 700 }}>{w(id)}</Word>
                    {live && !dead && <g transform={`translate(${R - 4} ${-R + 6})`}><rect x="-17" y="-11" width="46" height="21" rx="10.5" fill={way > 0 ? "#15803d" : way < 0 ? "#b91c1c" : "#475569"} /><path d={way > 0 ? "M-10 4l5 -8l5 8z" : way < 0 ? "M-10 -4l5 8l5 -8z" : "M-10 -1.5h9v3h-9z"} fill="#fff" /><Word x="13" y="4.5" size={13} color="#fff">{number(n, 0)}</Word></g>}
                  </Spot>
                );
              })}
              {!narrow && <><Creature kind="mushroom" x={712} y={346} k={0.62} /><Word x="712" y="386" size={12.5} soft halo>{w("mushroom")}</Word><Word x="14" y="398" anchor="start" size={12.5} soft>{live ? w("many") : w("energy")}</Word></>}
            </g>
          );
        }}
      </Scene>
      {!live && <p className="lab-sc-say"><b>{w("found", { n: s.found.length, all: links.length })}</b></p>}
    </Lab>
  );
}
