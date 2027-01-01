/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./fields.css";
import { useEffect, useMemo } from "react";
import { PiArrowBendUpLeftBold, PiArrowBendUpRightBold, PiArrowCounterClockwiseBold, PiArrowRightBold, PiArrowUpBold, PiBackspaceBold, PiCheckCircleFill, PiFlagCheckeredBold, PiPauseBold, PiPlayBold, PiRepeatBold, PiSkipForwardBold, PiTrashBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas } from "../kit/ui";
import Strip from "../kit/Strip";
import useTool from "../kit/useTool";
import { addBlock, COLS, count, dropBlock, goodAt, goodProgram, LEVELS, MOVES, readLevel, ROWS, runOf, won } from "./robot.logic";
import { clamp, elapsed, goodClock, started, stopped } from "./science.logic";
import { Lab, T, useRedraw } from "./scienceParts";

const words = {
  level: ["Bölüm", "Level"], levelN: ["Bölüm {n}", "Level {n}"], levelDone: ["Bölüm {n} (Tamam)", "Level {n} (Done)"], forward: ["İleri", "Forward"], left: ["Sola Dön", "Turn Left"], right: ["Sağa Dön", "Turn Right"], repeat: ["Tekrarla", "Repeat"], leave: ["Döngüden Çık", "Leave The Loop"], times: ["Tekrar Sayısı", "Number Of Repeats"],
  run: ["Çalıştır", "Run"], pause: ["Duraklat", "Pause"], step: ["Adım Adım", "One Step"], back: ["Başa Dön", "To The Start"], erase: ["Bloğu Sil", "Delete The Block"], clear: ["Programı Temizle", "Clear The Program"], clearAsk: ["Bütün bloklar silinsin mi?", "Delete all the blocks?"], next: ["Sonraki Bölüm", "Next Level"], show: ["Çözümü Göster", "Show A Solution"], showAsk: ["Programınızın yerine örnek bir çözüm gelsin mi?", "Put a sample solution in place of your program?"],
  program: ["Program", "Program"], blocks: ["{n} / {most} Blok", "{n} / {most} Blocks"], begin: ["Başla", "Start"], empty: ["Aşağıdaki komutlara dokunarak program yazın.", "Tap the commands below to write a program."], inside: ["Komutlar döngünün içine eklenir.", "Commands go inside the loop."], full: ["Bu bölümdeki blokların hepsi kullanıldı. Döngü blok kazandırır.", "All the blocks of this level are used. A loop saves blocks."],
  ready: ["Robotu bayrağa götürün", "Take the robot to the flag"], readyAll: ["Bütün pilleri toplayıp bayrağa gidin", "Collect every battery, then go to the flag"], running: ["Robot çalışıyor", "The robot is running"], goal: ["Başardınız!", "You Did It!"], crash: ["Robot yoldan çıkamaz. Hatalı blok kırmızı; düzeltip yeniden deneyin.", "The robot cannot leave the path. The faulty block is red; fix it and try again."], early: ["Bayrağa gelindi ama toplanmamış pil var.", "This is the flag, but a battery is still missing."], short: ["Program bitti, robot henüz bayrakta değil.", "The program is over and the robot is not at the flag yet."],
  scene: ["Robotun yolu, piller ve bayrak", "The robot's path, batteries and flag"], battery: ["Kalan Pil", "Batteries Left"], hint: ["Bir bloğa dokunun: yeni komut onun arkasına eklenir.", "Tap a block: the next command goes after it."],
  note: ["Robot, blokları yukarıdan aşağıya sırayla yapar. “Tekrarla” bloğu içindeki komutları verilen sayıda yineler; döngü de bir blok sayılır. Dönüşler robotun baktığı yöne göredir. Döngü içine döngü konmaz.", "The robot carries out the blocks in order from top to bottom. “Repeat” does the commands inside it the given number of times; the loop counts as a block too. Turns are as seen by the robot. A loop cannot be put inside another."],
};
const RATE = 1 / 0.55; // steps in a second
const fresh = (s, more) => ({ ...s, ...more, run: null });
const traceOf = (s) => runOf(LEVELS[s.level], s.program);
const doneOf = (s, trace, now) => (s.run ? clamp(Math.floor(elapsed(s.run, now, RATE)), 0, trace.length - 1) : 0);
const inLoop = (s) => s.at.length === 2;
const room = (s) => count(s.program) < LEVELS[s.level].most;
export const def = {
  id: "robot",
  words,
  initial: () => ({ level: 2, program: ["forward", "forward", "left"], at: [2], run: null, won: [] }),
  quiet: ["at", "finish"],
  check: (s) => (Number.isInteger(s.level) && s.level >= 0 && s.level < LEVELS.length && goodProgram(s.program) && goodAt(s.program, s.at) && (s.run === null || (goodClock(s.run) && s.run.at >= 0)) && Array.isArray(s.won) && s.won.length <= LEVELS.length && s.won.every((one) => Number.isInteger(one) && one >= 0 && one < LEVELS.length) ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    if (MOVES.includes(action)) return room(s) ? fresh(s, addBlock(s, action)) : s;
    const open = (level) => fresh(s, { level, program: [], at: [-1] });
    const wonNow = (from) => (won(traceOf(from)) && !from.won.includes(from.level) ? { ...from, won: [...from.won, from.level] } : from);
    switch (action) {
      case "level": return Number.isInteger(value) && value >= 0 && value < LEVELS.length && value !== s.level ? open(value) : s;
      case "next": return open((s.level + 1) % LEVELS.length);
      case "repeat": return !inLoop(s) && room(s) ? fresh(s, addBlock(s, { times: 3, body: [] })) : s;
      case "leave": return inLoop(s) ? { ...s, at: [s.at[0]] } : s;
      case "times": {
        const [n] = s.at;
        if (!Number.isInteger(value) || !s.program[n]?.body) return s;
        return fresh(s, { program: s.program.map((one, k) => (k === n ? { ...one, times: clamp(value, 2, 9) } : one)) });
      }
      case "at": return goodAt(s.program, value) ? { ...s, at: [...value] } : s;
      case "erase": return s.at[0] < 0 ? s : fresh(s, dropBlock(s));
      case "clear": return s.program.length ? fresh(s, { program: [], at: [-1] }) : s;
      case "show": return fresh(s, { program: LEVELS[s.level].answer, at: [LEVELS[s.level].answer.length - 1] });
      case "run": {
        if (!s.program.length) return s;
        const trace = traceOf(s);
        const done = doneOf(s, trace, now);
        return { ...s, run: started(stopped(done >= trace.length - 1 ? 0 : done), now) };
      }
      case "pause": return s.run?.since ? { ...s, run: stopped(doneOf(s, traceOf(s), now)) } : s;
      case "step": {
        const trace = traceOf(s);
        const done = doneOf(s, trace, now);
        if (!s.program.length || (done >= trace.length - 1 && s.run && trace.length === 1)) return s;
        const next = done >= trace.length - 1 ? 0 : done + 1;
        const moved = { ...s, run: stopped(next) };
        return next === trace.length - 1 ? wonNow(moved) : moved;
      }
      case "back": return s.run ? { ...s, run: null } : s;
      case "finish": { const trace = traceOf(s); return s.run?.since && elapsed(s.run, now, RATE) >= trace.length - 1 ? wonNow({ ...s, run: stopped(trace.length - 1) }) : s; }
      default: return s;
    }
  },
  controls(s, w) {
    const trace = traceOf(s);
    const done = doneOf(s, trace, serverNow());
    const over = s.run && done === trace.length - 1;
    const running = Boolean(s.run?.since) && !over;
    const full = !room(s);
    const here = s.program[s.at[0]];
    return [
      over && won(trace) && { id: "next", type: "button", label: w("next"), icon: PiArrowRightBold, main: true },
      running ? { id: "pause", type: "button", label: w("pause"), icon: PiPauseBold, main: true } : { id: "run", type: "button", label: w("run"), icon: PiPlayBold, main: !(over && won(trace)), disabled: !s.program.length },
      { id: "step", type: "button", label: w("step"), icon: PiSkipForwardBold, disabled: !s.program.length || running },
      { id: "back", type: "button", label: w("back"), icon: PiArrowCounterClockwiseBold, disabled: !s.run },
      { id: "forward", type: "button", label: w("forward"), icon: PiArrowUpBold, disabled: full }, { id: "left", type: "button", label: w("left"), icon: PiArrowBendUpLeftBold, disabled: full }, { id: "right", type: "button", label: w("right"), icon: PiArrowBendUpRightBold, disabled: full },
      inLoop(s) ? { id: "leave", type: "button", label: w("leave"), icon: PiFlagCheckeredBold } : { id: "repeat", type: "button", label: w("repeat"), icon: PiRepeatBold, disabled: full },
      here?.body && { id: "times", type: "step", label: w("times"), value: here.times, min: 2, max: 9, step: 1 },
      { id: "erase", type: "button", label: w("erase"), icon: PiBackspaceBold, disabled: s.at[0] < 0 },
      { id: "clear", type: "button", label: w("clear"), icon: PiTrashBold, disabled: !s.program.length, confirm: w("clearAsk") },
      { id: "level", type: "choice", label: w("level"), value: s.level, options: LEVELS.map((_, n) => ({ id: n, label: w(s.won.includes(n) ? "levelDone" : "levelN", { n: n + 1 }) })) },
      { id: "show", type: "button", label: w("show"), confirm: w("showAsk") },
    ].filter(Boolean);
  },
};

const looks = { forward: ["#2563eb", PiArrowUpBold], left: ["#7c3aed", PiArrowBendUpLeftBold], right: ["#c2410c", PiArrowBendUpRightBold], repeat: ["#047857", PiRepeatBold] };
const SIZE = 80;
function Bot() {
  return (
    <g>
      <ellipse cy="5" rx="30" ry="27" fill="#0f172a" opacity=".18" />
      <rect x="-31" y="-20" width="11" height="40" rx="5" fill="#334155" /><rect x="20" y="-20" width="11" height="40" rx="5" fill="#334155" />
      {[-12, -2, 8].map((y) => <path key={y} d={`M-31 ${y}h11M20 ${y}h11`} stroke="#64748b" strokeWidth="2.5" />)}
      <rect x="-23" y="-25" width="46" height="48" rx="13" fill="url(#lab-fi-body)" stroke="#9a5a05" strokeWidth="2" />
      <rect x="-17" y="-20" width="34" height="19" rx="8" fill="#12303d" /><circle cx="-8" cy="-11" r="4.6" fill="#67e8f9" /><circle cx="8" cy="-11" r="4.6" fill="#67e8f9" />
      <path d="M-10 11L0 2L10 11" fill="none" stroke="#7a4300" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M0 -25V-34" stroke="#64748b" strokeWidth="3" /><circle cy="-36" r="4.5" fill="#ef4444" />
    </g>
  );
}
function World({ level, now, w, bump, label }) {
  const world = useMemo(() => readLevel(level.map), [level]);
  const [dx, dy] = [Math.floor((COLS - world.width) / 2), Math.floor((ROWS - world.height) / 2)];
  const at = (x, y) => [(x + dx + 0.5) * SIZE, (y + dy + 0.5) * SIZE];
  const cells = Object.keys(world.cells).map((key) => key.split(",").map(Number));
  const [gx, gy] = at(...world.goal.split(",").map(Number));
  const [rx, ry] = at(now.x, now.y);
  const slow = { transition: now.block === null ? "none" : "transform .45s ease-in-out" };
  return (
    <Canvas width={COLS * SIZE} height={ROWS * SIZE} label={w("scene")}>
      <defs><linearGradient id="lab-fi-grass" x1="0" x2="1" y2="1"><stop offset="0" stopColor="#a7e08a" /><stop offset="1" stopColor="#6cc071" /></linearGradient><linearGradient id="lab-fi-body" x1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffd76a" /><stop offset="1" stopColor="#f59e0b" /></linearGradient></defs>
      <rect width={COLS * SIZE} height={ROWS * SIZE} fill="url(#lab-fi-grass)" />
      {Array.from({ length: COLS * ROWS }, (_, n) => { const [x, y] = [n % COLS, Math.floor(n / COLS)]; if (world.cells[`${x - dx},${y - dy}`]) return null; const [cx, cy] = [(x + 0.5) * SIZE, (y + 0.5) * SIZE]; const kind = (x * 7 + y * 5) % 5; return kind === 0 ? <g key={n} transform={`translate(${cx} ${cy})`}><ellipse cy="22" rx="20" ry="6" fill="#166534" opacity=".25" /><rect x="-4" y="6" width="8" height="18" fill="#8a5a2b" /><circle cy="-6" r="20" fill="#2f9e57" /><circle cx="-6" cy="-12" r="9" fill="#55c27a" /></g> : kind < 3 ? <path key={n} d={`M${cx - 10} ${cy + 8}q3 -10 0 -16m6 16q0 -12 4 -20m2 20q2 -8 8 -12`} fill="none" stroke="#3f9a55" strokeWidth="3" strokeLinecap="round" opacity=".6" /> : null; })}
      {cells.map(([x, y]) => { const [cx, cy] = at(x, y); return <rect key={`${x},${y}`} x={cx - 38.5} y={cy - 38.5} width="77" height="77" rx="12" fill="#fdf3dc" stroke="#dcc79a" strokeWidth="2.5" />; })}
      <g transform={`translate(${gx} ${gy})`}><ellipse cy="27" rx="17" ry="5" fill="#0f172a" opacity=".15" /><path d="M-12 27V-29" stroke="#475569" strokeWidth="5" strokeLinecap="round" /><path d="M-10 -29H26L17 -15L26 -1H-10Z" fill="#dc2626" /></g>
      {world.batteries.map((key) => { const [cx, cy] = at(...key.split(",").map(Number)); const taken = now.got.includes(key); return <g key={key} style={{ transform: `translate(${cx}px, ${cy - (taken ? 30 : 0)}px) scale(${taken ? 0.3 : 1})`, opacity: taken ? 0 : 1, transition: "all .4s .25s" }}><rect x="-6" y="-26" width="12" height="7" rx="2" fill="#64748b" /><rect x="-14" y="-20" width="28" height="44" rx="6" fill="#16a34a" stroke="#14532d" strokeWidth="2.5" /><path d="M3 -13L-7 4H0L-3 17L8 -1H1Z" fill="#fef08a" /></g>; })}
      <g style={{ ...slow, transform: `translate(${rx}px, ${ry}px) rotate(${now.turn * 90 + 90}deg)` }}><Bot /></g>
      {bump && <path transform={`translate(${rx} ${ry})`} d="M0 -46L10 -24L34 -30L24 -8L44 6L20 12L22 36L0 24L-22 36L-20 12L-44 6L-24 -8L-34 -30L-10 -24Z" fill="none" stroke="#dc2626" strokeWidth="5" strokeLinejoin="round" />}
      {label && <T x="14" y="28" anchor="start" size="l" halo>{w("levelN", { n: LEVELS.indexOf(level) + 1 })}</T>}
    </Canvas>
  );
}

function Block({ id, w, on, here, bad, onPress, children }) {
  const [color, Icon] = looks[id];
  return <button type="button" className="lab-fi-block" style={{ "--ink": color }} data-on={on || undefined} data-here={here || undefined} data-bad={bad || undefined} disabled={!onPress} onClick={onPress}><Icon aria-hidden="true" />{w(id)}{children}</button>;
}
function Program({ tool, now, bad }) {
  const { state: s, act, w } = tool;
  const same = (...at) => at.length === s.at.length && at.every((one, n) => one === s.at[n]);
  const on = (key) => now.block === key;
  const press = (...at) => (tool.watching ? null : () => act("at", at));
  const most = LEVELS[s.level].most;
  return (
    <div className="lab-fi-program" dir={tool.dir}>
      <p><b>{w("program")}</b><span>{w("blocks", { n: count(s.program), most })}</span></p>
      <button type="button" className="lab-fi-begin" data-here={same(-1) || undefined} disabled={tool.watching} onClick={press(-1)}><PiPlayBold aria-hidden="true" />{w("begin")}</button>
      {!s.program.length && <p className="tool-hint">{w("empty")}</p>}
      <ol>
        {s.program.map((one, n) => (
          <li key={n}>
            {one.body ? (
              <div className="lab-fi-loop" data-here={(s.at[0] === n) || undefined}>
                <Block id="repeat" w={w} on={now.block?.startsWith(`${n}.`)} here={same(n, -1)} onPress={press(n, -1)}><em>{now.block?.startsWith(`${n}.`) ? `${now.round} / ${one.times}` : `× ${one.times}`}</em></Block>
                <ol>{one.body.map((inner, m) => <li key={m}><Block id={inner} w={w} on={on(`${n}.${m}`)} bad={bad && on(`${n}.${m}`)} here={same(n, m)} onPress={press(n, m)} /></li>)}{!one.body.length && <li className="lab-fi-slot" />}</ol>
                {same(n) && <i className="lab-fi-after" />}
              </div>
            ) : <Block id={one} w={w} on={on(String(n))} bad={bad && on(String(n))} here={same(n)} onPress={press(n)} />}
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function Robot() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const level = LEVELS[s.level];
  const trace = useMemo(() => runOf(LEVELS[s.level], s.program), [s.level, s.program]);
  const done = doneOf(s, trace, serverNow());
  const over = Boolean(s.run) && done === trace.length - 1 && s.program.length > 0;
  const running = Boolean(s.run?.since) && !over;
  useRedraw(running);
  const ended = Boolean(s.run?.since) && over && !tool.watching;
  useEffect(() => { if (ended) act("finish"); }, [ended, act]);
  const now = trace[done];
  const batteries = trace[0].left > 0;
  const good = over && won(trace);
  const bad = now.event === "crash";
  const say = good ? "goal" : bad ? "crash" : now.event === "early" ? "early" : over ? "short" : running ? "running" : !room(s) ? "full" : inLoop(s) ? "inside" : batteries ? "readyAll" : "ready";
  return (
    <Lab tool={tool} more={["level", "show", "clear"]} hint={w("hint")} note={w("note")}>
      <p className="lab-sc-say" role="status" data-tone={good ? "good" : bad ? "bad" : undefined}>{good ? <b><PiCheckCircleFill aria-hidden="true" style={{ display: "inline", verticalAlign: "-3px" }} />{` ${w("goal")}`}</b> : <span>{w(say)}</span>}{batteries && <span>{`${w("battery")}: ${now.left}`}</span>}</p>
      {!tool.watching && <Strip current={s.level} className="lab-fi-levels">{LEVELS.map((_, n) => <button key={n} type="button" aria-pressed={n === s.level} data-won={s.won.includes(n) || undefined} aria-label={w(s.won.includes(n) ? "levelDone" : "levelN", { n: n + 1 })} onClick={() => act("level", n)}>{n + 1}</button>)}</Strip>}
      <div className="lab-sc-split" style={{ "--side": "15.5rem" }}>
        <World level={level} now={now} w={w} bump={bad} label={tool.watching} />
        <Program tool={tool} now={now} bad={bad} />
      </div>
    </Lab>
  );
}
