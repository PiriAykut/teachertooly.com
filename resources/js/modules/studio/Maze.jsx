/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { PiArrowsClockwiseBold, PiBoneDuotone, PiBroomBold, PiBugDuotone, PiCarrotDuotone, PiDogDuotone, PiEyeBold, PiFlagCheckeredDuotone, PiFlowerDuotone, PiHouseLineDuotone, PiPersonSimpleWalkDuotone, PiPlanetDuotone, PiRabbitDuotone, PiRocketLaunchDuotone } from "react-icons/pi";
import { Canvas, Handle, Paper, Stage } from "../kit/ui";
import useTool from "../kit/useTool";
import { makeMaze, MAZE_LEVELS, neighbours, SHAPES, solveMaze, wallsOf } from "./mazeMaker";
import { common, Pages, Side, Tabs } from "./parts";
import { goodSeed, MAX_SEED, newSeed } from "./seeded";

const words = {
  ...common,
  play: ["Tahtada Çöz", "Solve On Board"], renew: ["Yeni Labirent", "New Maze"], solution: ["Çözümü Göster", "Show Solution"], hide: ["Çözümü Gizle", "Hide Solution"], clear: ["Yolu Sil", "Clear Path"], shape: ["Biçim", "Shape"],
  square: ["Kare", "Square"], circle: ["Daire", "Circle"], heart: ["Kalp", "Heart"], diamond: ["Eşkenar Dörtgen", "Diamond"], first: ["Çok Kolay", "Very Easy"], expert: ["Çok Zor", "Very Hard"],
  theme: ["Tema", "Theme"], walk: ["Eve Dönüş", "Way Home"], rabbit: ["Tavşan", "Rabbit"], dog: ["Köpek", "Dog"], rocket: ["Roket", "Rocket"], bug: ["Uğur Böceği", "Ladybird"],
  hint: ["Başlangıçtaki resmi parmağınızla ya da yön tuşlarıyla hedefe götürün.", "Take the picture at the start to the goal with your finger or the arrow keys."], solved: ["Tebrikler, hedefe ulaştınız!", "Well done, you reached the goal!"],
  drawing: ["Labirent", "Maze"], mover: ["Yolcu", "Traveller"], many: ["Labirent Sayısı", "Mazes"], each: ["Sayfada", "On A Page"], key: ["Çözümler", "Solutions"], number: ["No. {n}", "No. {n}"], find: ["Yolu bulun.", "Find the way."],
};
const themes = { walk: [PiPersonSimpleWalkDuotone, PiHouseLineDuotone], rabbit: [PiRabbitDuotone, PiCarrotDuotone], dog: [PiDogDuotone, PiBoneDuotone], rocket: [PiRocketLaunchDuotone, PiPlanetDuotone], bug: [PiBugDuotone, PiFlowerDuotone] };
const fresh = (s) => ({ ...s, trail: [makeMaze(s.shape, s.level, s.seed).start], shown: false });

// Along the trail to a neighbour: a new step, or one back.
function step(maze, trail, to) {
  const last = trail[trail.length - 1];
  if (last === maze.end && trail[trail.length - 2] !== to) return null;
  if (!neighbours(maze, last).includes(to)) return null;
  const back = trail.indexOf(to);
  return back >= 0 ? trail.slice(0, back + 1) : [...trail, to];
}

export const def = {
  id: "maze",
  words,
  initial: () => fresh({ mode: "play", shape: "square", level: "easy", seed: newSeed(), theme: "rabbit", many: 2, each: 1, key: true }),
  check(s) {
    if (!SHAPES.includes(s.shape) || !MAZE_LEVELS.includes(s.level) || !goodSeed(s.seed) || !themes[s.theme] || ![1, 2, 4].includes(s.each) || !Number.isInteger(s.many) || s.many < 1 || s.many > 20) return null;
    const maze = makeMaze(s.shape, s.level, s.seed);
    const good = Array.isArray(s.trail) && s.trail[0] === maze.start && new Set(s.trail).size === s.trail.length && s.trail.every((n, at) => !at || neighbours(maze, s.trail[at - 1]).includes(n));
    const { shape, level, seed, theme, many, each } = s;
    return { mode: s.mode === "paper" ? "paper" : "play", shape, level, seed, theme, many, each, key: s.key === true, trail: good ? s.trail : [maze.start], shown: s.shown === true };
  },
  reduce(s, action, value) {
    const put = (good) => (good && value !== s[action] ? { ...s, [action]: value } : s);
    switch (action) {
      case "mode": return put(["play", "paper"].includes(value));
      case "shape": case "level": return (action === "shape" ? SHAPES : MAZE_LEVELS).includes(value) && value !== s[action] ? fresh({ ...s, [action]: value }) : s;
      case "renew": return fresh({ ...s, seed: newSeed() });
      case "trail": {
        const trail = Number.isInteger(value) && step(makeMaze(s.shape, s.level, s.seed), s.trail, value);
        return trail ? { ...s, trail } : s;
      }
      case "clear": return s.trail.length > 1 ? { ...s, trail: s.trail.slice(0, 1) } : s;
      case "solution": return { ...s, shown: !s.shown };
      case "theme": return put(Boolean(themes[value]));
      case "many": return put(Number.isInteger(value) && value >= 1 && value <= 20);
      case "each": return put([1, 2, 4].includes(value));
      case "key": return put(typeof value === "boolean");
      default: return s;
    }
  },
  controls(s, w) {
    const pick = (id, list) => ({ id, type: "choice", label: w(id), value: s[id], options: list.map((one) => ({ id: one, label: typeof one === "number" ? String(one) : w(one) })) });
    const shared = [pick("level", MAZE_LEVELS), pick("shape", SHAPES), pick("theme", Object.keys(themes))];
    const head = [pick("mode", ["play", "paper"]), { id: "renew", type: "button", label: w("renew"), icon: PiArrowsClockwiseBold, main: true }];
    if (s.mode === "paper") return [...head, { id: "many", type: "step", label: w("many"), value: s.many, min: 1, max: 20 }, pick("each", [1, 2, 4]), ...shared, { id: "key", type: "toggle", label: w("key"), value: s.key }];
    return [...head, { id: "solution", type: "button", label: w(s.shown ? "hide" : "solution"), icon: PiEyeBold }, { id: "clear", type: "button", label: w("clear"), icon: PiBroomBold, disabled: s.trail.length < 2 }, ...shared];
  },
  quiet: ["mode"],
};

const UNIT = 20;
const place = (maze, n) => [(n % maze.side + 0.5) * UNIT, (Math.floor(n / maze.side) + 0.5) * UNIT];
const line = (maze, path) => path.map((n, at) => `${at ? "L" : "M"}${place(maze, n).join(" ")}`).join("");

// The maze itself: walls, the two pictures, and a path when there is one.
function Drawn({ maze, theme, path = null, tone = "#f59e0b", ink = "#1e293b", start = true }) {
  const [Start, End] = themes[theme] ?? [PiPersonSimpleWalkDuotone, PiFlagCheckeredDuotone];
  const icon = (Icon, n, color) => { const [x, y] = place(maze, n); return <Icon x={x - UNIT * 0.42} y={y - UNIT * 0.42} width={UNIT * 0.84} height={UNIT * 0.84} color={color} aria-hidden="true" />; };
  return (
    <>
      {[maze.start, maze.end].map((n, at) => <rect key={at} x={(n % maze.side) * UNIT} y={Math.floor(n / maze.side) * UNIT} width={UNIT} height={UNIT} fill={at ? "#dcfce7" : "#fef3c7"} />)}
      {path && <path d={line(maze, path)} fill="none" stroke={tone} strokeWidth={UNIT * 0.3} strokeLinecap="round" strokeLinejoin="round" />}
      <path d={wallsOf(maze, UNIT)} fill="none" stroke={ink} strokeWidth={maze.side > 20 ? 2 : 2.6} strokeLinecap="round" />
      {start && icon(Start, maze.start, "#b45309")}{icon(End, maze.end, "#15803d")}
    </>
  );
}
function Board({ tool }) {
  const { state: s, act, w } = tool;
  const maze = makeMaze(s.shape, s.level, s.seed);
  const size = maze.side * UNIT;
  const here = s.trail[s.trail.length - 1];
  const done = here === maze.end;
  const live = !tool.watching;
  // A quick finger skips cells: every cell in between is stepped on, as far as there is no wall.
  const point = (kind, p) => {
    if (kind === "up") return undefined;
    const [x, y] = [p.x, p.y].map((one) => Math.min(maze.side - 1, Math.max(0, Math.floor(one / UNIT))));
    if (kind === "down") {
      const at = y * maze.side + x;
      const near = Math.abs(x - (here % maze.side)) + Math.abs(y - Math.floor(here / maze.side)) <= 1;
      if (!near && !s.trail.includes(at)) return false;
    }
    let now = s.trail;
    for (let n = 0; n < maze.side; n += 1) {
      const last = now[now.length - 1];
      const [dx, dy] = [x - (last % maze.side), y - Math.floor(last / maze.side)];
      const target = y * maze.side + x;
      const tries = now.includes(target) ? [target] : Math.abs(dx) >= Math.abs(dy) ? [last + Math.sign(dx), last + Math.sign(dy) * maze.side] : [last + Math.sign(dy) * maze.side, last + Math.sign(dx)];
      if (!dx && !dy) break;
      const next = now.includes(target) ? now.slice(0, now.indexOf(target) + 1) : tries.filter((m) => m !== last).map((m) => step(maze, now, m)).find(Boolean);
      if (!next) break;
      if (next.length < now.length && target !== next[next.length - 1]) break;

      act("trail", next[next.length - 1]);
      now = next;
    }
    return undefined;
  };
  const [Start] = themes[s.theme];
  const [x, y] = place(maze, here);
  return (
    <>
      <div className="su-maze" dir="ltr">
        <Canvas width={size + 12} height={size + 12} viewBox={`-6 -6 ${size + 12} ${size + 12}`} label={w("drawing")} onPoint={live ? point : undefined}>
          <Drawn maze={maze} theme={s.theme} path={s.trail} tone="rgb(var(--brand-400))" start={false} />
          {s.shown && <path d={line(maze, solveMaze(maze))} fill="none" stroke="#f59e0b" strokeWidth={UNIT * 0.16} strokeLinejoin="round" strokeDasharray="6 4" />}
          <Handle x={x} y={y} label={w("mover")} onKey={(dx, dy) => act("trail", here + dx + dy * maze.side)}>
            <circle r={UNIT * 0.5} fill="#fff" stroke="rgb(var(--brand-600))" strokeWidth="2" />
            <Start x={-UNIT * 0.4} y={-UNIT * 0.4} width={UNIT * 0.8} height={UNIT * 0.8} color="#b45309" aria-hidden="true" />
          </Handle>
        </Canvas>
      </div>
      {done ? <p className="su-verdict" data-kind="correct" role="status">{w("solved")}</p> : <p className="kit-note">{w("hint")}</p>}
    </>
  );
}
function Sheets({ s, w }) {
  const mazes = Array.from({ length: s.many }, (_, n) => makeMaze(s.shape, s.level, ((s.seed + n * 101 - 1) % MAX_SEED) + 1));
  const pages = (each, solved) => Array.from({ length: Math.ceil(mazes.length / each) }, (_, p) => (
    <div key={p} className="su-sudoku-page">
      <div className="su-head-row"><h1>{w(solved ? "key" : "drawing")}</h1><p>{w(s.level)}</p></div>
      {!solved && <p className="su-paper-sub">{w("find")}</p>}
      <div className="su-maze-set" data-each={each}>{mazes.slice(p * each, p * each + each).map((maze, n) => (
        <figure key={n}><svg viewBox={`-3 -3 ${maze.side * UNIT + 6} ${maze.side * UNIT + 6}`}><Drawn maze={maze} theme={s.theme} path={solved ? solveMaze(maze) : null} ink="#111827" /></svg>{s.many > 1 && <figcaption>{w("number", { n: p * each + n + 1 })}</figcaption>}</figure>))}</div>
    </div>
  ));
  return <Pages><Paper pages={[...pages(s.each, false), ...(s.key ? pages(4, true) : [])]} /></Pages>;
}

export default function Maze() {
  const tool = useTool(def);
  const { state: s, w } = tool;
  const paper = s.mode === "paper" && !tool.watching;
  return (
    <Stage tool={tool} className="su-split" controls={false} aside={<Side tool={tool} />} sheets={paper} title={w("drawing")}>
      <Tabs tool={tool} />
      {paper ? <Sheets s={s} w={w} /> : <Board tool={tool} />}
    </Stage>
  );
}
