// The remote for one open tool: the buttons a teacher needs away from the board. It reads
// and writes the same shared values as the web tool, so board and phone stay together.
import { PauseIcon, PlayIcon, XIcon } from "phosphor-react-native";
import { useEffect, useState, type ReactNode } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { normalizeUrl } from "../board/items";
import { below, cardsOf, city, draws, groups, lesson, lessonSteps, lines, nextMove, rollDice, shuffled, playRef, timer, watch, wheelLimit, type City, type Dice, type Draw, type Lesson, type Timer, type Watch } from "../board/remote";
import { drawLetters, t, useLanguage } from "../i18n";
import { engine, useEngine, useTheme } from "../runtime";
import { spotify, youTube } from "../share/classify";
import { Button, IconButton, Input, T, font } from "../ui/kit";
import { slate } from "../ui/themes";
import { AquariumRemote, AttendanceRemote } from "./ClassRemotes";
import { Big, Chips, ListEditor, Row, Step, get, numbers, put, w } from "./bits";
import Countdown from "./Countdown";
import { NameReel, NameWheel } from "./NameStage";
import { moreRemotes } from "./MoreRemotes";
import { docRemotes, PicturePad } from "./DocRemotes";
import { moduleTools } from "../board/modules.generated";
import ToolRemote from "./ToolRemote";
import PlayButtons from "./PlayButtons";
import SoundOutput from "./SoundOutput";

const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600);
  return `${h ? `${h}:` : ""}${String(Math.floor((s % 3600) / 60)).padStart(h ? 2 : 1, "0")}:${String(s % 60).padStart(2, "0")}`;
};

function useTick() {
  const [, set] = useState(0);
  useEffect(() => {
    const id = setInterval(() => set((n) => n + 1), 250);
    return () => clearInterval(id);
  }, []);
}

function Run({ running, resume, onPress }: { running: boolean; resume: boolean; onPress: () => void }) {
  const Icon = running ? PauseIcon : PlayIcon;
  return <Button primary onPress={onPress} icon={<Icon size={18} weight="fill" color="#fff" />} label={w(running ? "common.pause" : resume ? "common.resume" : "common.start")} />;
}

function TimerRemote() {
  useTick();
  const v = get<Timer>("tool:timer", { minutes: "5" });
  const left = timer.left(v, engine.serverNow());
  const running = !!v.endsAt && left > 0;
  const set = (minutes: number) => put("tool:timer", timer.set(minutes));
  const minutes = Math.round(Number(v.minutes)) || 1;
  return (
    <>
      <Big>{left > 0 ? clock(left) : w("timer.timesUp")}</Big>
      <Chips value={running ? null : Number(v.minutes)} onPick={set} options={numbers([1, 2, 5, 10, 15, 20, 30])} />
      <Step label={`${v.minutes} ${w("timer.min")}`} onLess={() => set(minutes - 1)} onMore={() => set(minutes + 1)} />
      <Row>
        <Run running={running} resume={!!v.left} onPress={() => put("tool:timer", timer.toggle(v, engine.serverNow()))} />
        <Button label={w("common.reset")} onPress={() => put("tool:timer", timer.reset(v))} />
      </Row>
    </>
  );
}

function StopwatchRemote() {
  useTick();
  const v: Watch = engine.get("tool:stopwatch")?.shared ?? watch.reset();
  const seconds = Math.floor(watch.elapsed(v, engine.serverNow()) / 1000);
  return (
    <>
      <Big>{`${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`}</Big>
      <Row>
        <Run running={v.since !== null} resume={!!v.accumulated} onPress={() => put("tool:stopwatch", { shared: watch.toggle(v, engine.serverNow()) })} />
        <Button label={w("common.reset")} onPress={() => put("tool:stopwatch", { shared: watch.reset() })} />
      </Row>
    </>
  );
}

function NamesRemote() {
  useTick();
  const { width } = useWindowDimensions();
  const v = get("tool:names", { names: "", editing: false });
  const draw = draws.from(engine.get("tool:spin"));
  const names = lines(v.names);
  const { left, picked, running, winner, before } = draws.read(draw, names, engine.serverNow());
  const set = (next: Partial<Draw>) => {
    if (!running) put("tool:spin", { ...draw, ...next });
  };
  const view = names.length > wheelLimit ? "names" : draw.view;
  const shown = before.length ? before : names;
  // The list may have changed since the draw.
  const prize = running || before.join("\n") === draw.names ? (draw.prize ?? 0) : Math.max(0, before.indexOf(winner ?? ""));
  const stage = { names: shown, prize, running, winner, at: draw.at, ends: draw.ends };
  // A tablet has room for the picked names beside the picker, as on the board.
  const wide = width >= 700 && picked.length > 0;
  return (
    <>
      <View style={wide ? styles.beside : styles.stack}>
        <View style={[styles.stack, wide && styles.half]}>
          {names.length && names.length <= wheelLimit ? <Chips value={view} onPick={(id) => set({ view: id })} options={[["wheel", w("names.view.wheel")], ["names", w("names.view.names")]] as const} /> : null}
          {!names.length ? <Big>?</Big> : view === "wheel" ? <><NameWheel {...stage} /><Big>{winner ?? (running ? "…" : "?")}</Big></> : <NameReel {...stage} />}
          <Step label={`${w("names.duration")}: ${w("names.seconds", { n: draw.seconds })}`} onLess={() => set({ seconds: draws.step(draw.seconds, false) })} onMore={() => set({ seconds: draws.step(draw.seconds, true) })} />
          <Button
            primary
            disabled={running || !left.length}
            label={w("names.pick")}
            onPress={() => {
              put("tool:names", { ...v, editing: false });
              put("tool:spin", draws.next(draw, names, engine.serverNow()));
            }}
          />
          {names.length && !running && !left.length ? <T style={styles.center}>{w("names.allPicked")}</T> : null}
        </View>
        {picked.length ? (
          <View style={[styles.block, wide && styles.half]}>
            <View style={styles.pickedHead}>
              <T style={styles.pickedTitle}>{w("names.picked")}<T style={styles.pickedCount}>{`  ${picked.length} / ${names.length}`}</T></T>
              <Button label={w("common.reset")} disabled={running} onPress={() => put("tool:spin", draws.reset(draw))} />
            </View>
            <View style={styles.tokens}>
              {picked.map((name, i) => (
                <View key={i} style={styles.picked}>
                  <T style={styles.stepMark}>{String(i + 1)}</T>
                  <T style={styles.stepTitle} numberOfLines={1}>{name}</T>
                </View>
              ))}
            </View>
          </View>
        ) : null}
      </View>
      <ListEditor label={w("names.label")} text={v.names} onSave={(text) => put("tool:names", { ...v, names: text, editing: false })} />
    </>
  );
}

/** Group maker and seating share one class list. */
function ClassListRemote({ grouping }: { grouping: boolean }) {
  useTick();
  const list: string = engine.get("tool:list")?.list ?? "";
  const v = get("tool:groups", { editing: false, mode: "count" as "count" | "size", amount: 4, groups: null as string[][] | null, seconds: 3, ends: null as number | null });
  const counting = !!v.groups && !!v.ends && engine.serverNow() < v.ends;
  const names = [...new Set(lines(list))];
  const set = (more: Partial<typeof v>) => put("tool:groups", { ...v, ...more });
  return (
    <>
      {grouping ? (
        <>
          <Chips value={v.mode} onPick={(mode) => set({ mode })} options={[["count", w("groups.by.count")], ["size", w("groups.by.size")]]} />
          <Step label={String(v.amount)} onLess={() => set({ amount: Math.max(1, v.amount - 1) })} onMore={() => set({ amount: Math.min(40, v.amount + 1) })} />
          <Step label={`${w("names.duration")}: ${w("names.seconds", { n: v.seconds })}`} onLess={() => { if (!counting) set({ seconds: draws.step(v.seconds, false, 0) }); }} onMore={() => { if (!counting) set({ seconds: draws.step(v.seconds, true, 0) }); }} />
          <Button primary disabled={counting || names.length < 2} label={w(v.groups ? "groups.reshuffle" : "groups.make")} onPress={() => set({ editing: false, groups: groups(names, v.mode, v.amount), ends: engine.serverNow() + v.seconds * 1000 })} />
          {counting ? <Countdown key={v.ends} at={v.ends! - v.seconds * 1000} ends={v.ends!} /> : v.groups?.map((group, i) => (
            <T key={i}>
              <T style={styles.label}>{w("groups.groupN", { n: i + 1 })}: </T>
              {group.join(", ")}
            </T>
          ))}
        </>
      ) : null}
      <ListEditor label={w("names.label")} text={list} onSave={(text) => put("tool:list", { list: text })} />
    </>
  );
}

function DiceRemote() {
  const mode: string = engine.get("tool:dicecoin")?.mode ?? "dice";
  const dice = get<Dice>("tool:dice", { count: 2, values: [4, 2, 6], history: [] });
  const coin = get("tool:coin", { side: null as "heads" | "tails" | null, tally: { heads: 0, tails: 0 } });
  const count = (n: number) => put("tool:dice", { ...dice, count: Math.max(1, Math.min(3, n)) });
  return (
    <>
      <Chips value={mode} onPick={(next) => put("tool:dicecoin", { mode: next })} options={[["dice", w("dice.roll")], ["coin", w("coin.flip")]]} />
      {mode === "dice" ? (
        <>
          <Big>{dice.values.slice(0, dice.count).join("   ")}</Big>
          <Step label={`${w("dice.count")}: ${dice.count}`} onLess={() => count(dice.count - 1)} onMore={() => count(dice.count + 1)} />
          <Button primary label={w("dice.roll")} onPress={() => put("tool:dice", rollDice(dice))} />
          {dice.history.length ? (
            <View style={styles.block}>
              <View style={styles.pickedHead}>
                <T style={styles.pickedTitle}>{w("dice.history")}</T>
                <Button label={w("common.reset")} onPress={() => put("tool:dice", { ...dice, history: [] })} />
              </View>
              {dice.history.map((one, i) => (
                <View key={i} style={styles.step}>
                  <T style={styles.stepTitle}>{one.length > 1 ? `${one.join(" + ")} = ${one.reduce((sum, value) => sum + value, 0)}` : String(one[0])}</T>
                </View>
              ))}
            </View>
          ) : null}
        </>
      ) : (
        <>
          <Big>{coin.side ? w(`coin.${coin.side}`) : "?"}</Big>
          <T style={styles.center}>{`${w("coin.heads")}: ${coin.tally.heads} · ${w("coin.tails")}: ${coin.tally.tails}`}</T>
          <Button
            primary
            label={w("coin.flip")}
            onPress={() => {
              const side = below(2) ? "heads" : "tails";
              put("tool:coin", { side, tally: { ...coin.tally, [side]: coin.tally[side] + 1 } });
            }}
          />
        </>
      )}
    </>
  );
}

const effects = [["applause", "👏"], ["bell", "🔔"], ["drumroll", "🥁"], ["fanfare", "🎉"], ["correct", "✅"], ["wrong", "❌"], ["attention", "📣"], ["timeup", "⏰"]];

function SoundRemote() {
  return (
    <Row>
      {effects.map(([id, emoji]) => (
        <Pressable key={id} accessibilityRole="button" onPress={() => put("tool:sound", { id, at: engine.serverNow() })} style={({ pressed }) => [styles.sound, pressed && { backgroundColor: slate[200] }]}>
          <T style={styles.emoji}>{emoji}</T>
          <T style={styles.chipText}>{w(`sound.${id}`)}</T>
        </Pressable>
      ))}
      <SoundOutput />
    </Row>
  );
}

function MetronomeRemote() {
  const v = get("tool:metronome", { bpm: 90, running: false });
  const set = (more: Partial<typeof v>) => put("tool:metronome", { ...v, ...more });
  const tempo = (bpm: number) => set({ bpm: Math.max(30, Math.min(240, bpm)) });
  return (
    <>
      <Big>{`${v.bpm} BPM`}</Big>
      <Step label={w("mt.tempo")} onLess={() => tempo(v.bpm - 5)} onMore={() => tempo(v.bpm + 5)} />
      <Chips value={v.bpm} onPick={tempo} options={numbers([60, 80, 100, 120, 140])} />
      <Button primary label={w(v.running ? "common.stop" : "common.start")} onPress={() => set({ running: !v.running })} />
      <Row><SoundOutput /></Row>
    </>
  );
}

const moves = ["star", "frog", "sky", "butterfly", "muscles", "clap", "lion", "hug", "freeze", "wave", "tiptoe", "faces", "race"];

function BreakRemote() {
  useTick();
  const mode: string = engine.get("tool:break")?.mode ?? "breathe";
  const breathe = get("tool:breathe", { pattern: "calm", running: false });
  const move = get("tool:move", { index: 0, seconds: 30, ends: null as number | null, left: null as number | null, seen: [] as number[] });
  const running = !!move.ends && move.ends > Date.now();
  const set = (more: Partial<typeof move>) => put("tool:move", { ...move, ...more });
  return (
    <>
      <Chips value={mode} onPick={(next) => put("tool:break", { mode: next })} options={[["breathe", w("br.breathe")], ["move", w("br.move")]]} />
      {mode === "breathe" ? (
        <>
          <Chips value={breathe.pattern} onPick={(pattern) => put("tool:breathe", { ...breathe, pattern })} options={["calm", "box", "sleepy"].map((id) => [id, w(`br.${id}`)] as const)} />
          <Button primary label={w(breathe.running ? "common.stop" : "common.start")} onPress={() => put("tool:breathe", { ...breathe, running: !breathe.running })} />
        </>
      ) : (
        <>
          <T style={styles.center}>{w(`br.move.${moves[move.index] ?? moves[0]}`)}</T>
          {running ? <Countdown key={move.ends} at={move.ends! - move.seconds * 1000} ends={move.ends!} clock={Date.now} /> : <Big>{move.left === 0 ? w("br.done") : String(move.seconds)}</Big>}
          <Chips value={move.seconds} onPick={(seconds) => { if (!running) set({ seconds, ends: null, left: null }); }} options={numbers([20, 30, 60])} />
          <Row>
            <Button primary label={w(running ? "common.stop" : "common.start")} onPress={() => set(running ? { ends: null, left: null } : { ends: Date.now() + move.seconds * 1000, left: null })} />
            <Button label={w("br.another")} onPress={() => set({ ...nextMove(move.index, move.seen, moves.length), ends: null, left: null })} />
          </Row>
        </>
      )}
    </>
  );
}

function LessonRemote() {
  useTick();
  const v = get<Lesson>("tool:lessonflow", { text: "", editing: true, current: 0, ahead: [], closed: false, endsAt: null, left: null });
  const steps = lessonSteps(v.text);
  const step = steps[v.current];
  const finished = !step && !!v.closed;
  const save = (next: Lesson) => put("tool:lessonflow", next);
  return (
    <>
      {!v.editing && steps.length ? (
        <>
          <Big>{step ? step.title : finished ? w("lf.done") : "✓"}</Big>
          {step?.seconds ? <T style={styles.clock}>{clock(lesson.left(v, Date.now()) * 1000)}</T> : null}
          <Row>
            <Button label={w("lf.back")} disabled={!v.current} onPress={() => save(lesson.check(v, v.current - 1))} />
            {step ? (
              <Button primary label={w("lf.next")} onPress={() => save(lesson.check(v, v.current))} />
            ) : finished ? (
              <Button primary label={w("lf.restart")} onPress={() => save(lesson.restart(v))} />
            ) : (
              <Button primary label={w("lf.finish")} onPress={() => { save({ ...v, closed: true }); put("tool:sound", { id: "fanfare", at: engine.serverNow() }); }} />
            )}
          </Row>
          {step?.seconds ? <Button label={w(v.endsAt ? "lf.pause" : "lf.timer")} onPress={() => save(lesson.toggle(v, Date.now()))} /> : null}
          <View style={styles.block}>
            {steps.map((item, i) => (
              <Pressable key={i} accessibilityRole="checkbox" accessibilityState={{ checked: lesson.ticked(v, i) }} onPress={() => save(lesson.check(v, i))} style={styles.step}>
                <T style={styles.stepMark}>{lesson.ticked(v, i) ? "✓" : String(i + 1)}</T>
                <T style={[styles.stepTitle, lesson.ticked(v, i) && styles.stepDone]}>{item.title}</T>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}
      <ListEditor label={w("lf.label")} hint={w("lf.hint")} action={w("lf.start")} text={v.text} onSave={(text) => save(lesson.restart({ ...v, text }))} />
    </>
  );
}

function CardsRemote() {
  const v = get("tool:flashcards", { text: "", editing: true, order: [] as number[], index: 0, backFirst: false, flipped: false });
  const card = cardsOf(v.text)[v.order[v.index] ?? -1];
  const set = (more: Partial<typeof v>) => put("tool:flashcards", { ...v, ...more });
  const go = (by: number) => set({ index: (v.index + by + v.order.length) % v.order.length, flipped: false });
  return (
    <>
      {!v.editing && card ? (
        <>
          <Big>{v.flipped !== v.backFirst ? card.back : card.front}</Big>
          <T style={styles.center}>{`${v.index + 1} / ${v.order.length}`}</T>
          <Row>
            <Button label={w("fc.prev")} onPress={() => go(-1)} />
            <Button label={w("fc.next")} onPress={() => go(1)} />
          </Row>
          <Row>
            <Button primary label={w("fc.flip")} onPress={() => set({ flipped: !v.flipped })} />
            <Button label={w("fc.shuffle")} onPress={() => set({ order: shuffled(v.order), index: 0, flipped: false })} />
          </Row>
        </>
      ) : null}
      <ListEditor
        label={w("fc.label")}
        hint={w("fc.hint")}
        action={w("fc.make")}
        text={v.text}
        onSave={(text) => set({ text, editing: !cardsOf(text).length, order: cardsOf(text).map((_, i) => i), index: 0, flipped: false })}
      />
    </>
  );
}

/** Short things already drawn: numbers, words or letters. */
const Tokens = ({ items }: { items: (string | number)[] }) => (
  <View style={styles.tokens}>{items.map((item) => <View key={item} style={styles.token}><T style={styles.chipText}>{String(item)}</T></View>)}</View>
);

const cityTimes = [60, 90, 120, 180];

/** Name-City: draws a letter that was not used yet and starts the time. */
function CityRemote() {
  useTick();
  const v = get<City>("tool:namecity", { text: w("nc.defaults"), seconds: 90, editing: false, used: [], letter: null, ends: null, left: null });
  const save = (next: City) => put("tool:namecity", next);
  const running = !!v.ends && v.ends > Date.now();
  const fresh = drawLetters().some((letter) => !v.used.includes(letter));
  return (
    <>
      <Big>{v.letter ?? "?"}</Big>
      {running ? <Countdown key={v.ends} at={v.ends! - v.seconds * 1000} ends={v.ends!} clock={Date.now} /> : v.left === 0 ? <T style={styles.clock}>{w("nc.timeUp")}</T> : null}
      <Row>
        <Button primary disabled={running || !fresh} label={w(v.letter ? "nc.newLetter" : "nc.draw")} onPress={() => save(city.draw(v, drawLetters(), Date.now()))} />
        {running ? <Button label={w("nc.stop")} onPress={() => save(city.stop(v))} /> : null}
      </Row>
      {!fresh ? <T style={styles.center}>{w("nc.allUsed")}</T> : null}
      <Chips value={v.seconds} onPick={(seconds) => { if (!running) save({ ...v, seconds, left: null }); }} options={cityTimes.map((n) => [n, n < 120 ? w("nc.seconds", { n }) : w("nc.minutes", { n: n / 60 })] as const)} />
      {v.used.length ? (
        <View style={styles.block}>
          <View style={styles.pickedHead}>
            <T style={styles.pickedTitle}>{w("nc.used")}</T>
            <Button label={w("common.reset")} disabled={running} onPress={() => save(city.reset(v))} />
          </View>
          <Tokens items={v.used} />
        </View>
      ) : null}
      <ListEditor label={w("nc.categories")} hint={w("nc.categoriesHint")} text={v.text} onSave={(text) => save({ ...v, text, editing: false })} />
    </>
  );
}

function BingoRemote() {
  const v = get("tool:bingo", { mode: "numbers", max: 90, text: "", drawn: [] as (string | number)[], playing: false, cards: 30 });
  const items: (string | number)[] = v.mode === "numbers" ? Array.from({ length: v.max }, (_, i) => i + 1) : [...new Set(lines(v.text).map((line) => line.split(":")[0].trim()))];
  const left = items.filter((item) => !v.drawn.includes(item));
  const set = (more: Partial<typeof v>) => put("tool:bingo", { ...v, ...more });
  return (
    <>
      <Big>{v.drawn.length ? String(v.drawn[v.drawn.length - 1]) : "?"}</Big>
      <T style={styles.center}>{`${v.drawn.length} / ${items.length}`}</T>
      <Row>
        <Button primary disabled={!left.length} label={w("bg.draw")} onPress={() => set({ playing: true, drawn: [...v.drawn, left[below(left.length)]] })} />
        <Button label={w("bg.newGame")} onPress={() => set({ drawn: [] })} />
      </Row>
      {items.length && !left.length ? <T style={styles.center}>{w("bg.done")}</T> : null}
      {v.drawn.length > 1 ? (
        <View style={styles.block}>
          <T style={styles.pickedTitle}>{w("bg.recent")}</T>
          <Tokens items={v.drawn.slice(0, -1).reverse()} />
        </View>
      ) : null}
      <ListEditor label={w("bg.words")} text={v.text} onSave={(text) => set({ text, mode: "words", drawn: [], playing: false })} />
    </>
  );
}

/** Games whose rounds are played on the board: the phone types their lists. */
function GameRemote({ name, prefix }: { name: string; prefix?: string }) {
  const key = `tool:${name}`;
  const v = get(key, { text: "", editing: true, showAll: undefined as boolean | undefined });
  return (
    <>
      {name === "wordsearch" && !v.editing ? <Button label={w(v.showAll ? "ws.hide" : "ws.reveal")} onPress={() => put(key, { ...v, showAll: !v.showAll })} /> : null}
      <ListEditor
        label={w(prefix ? `${prefix}.label` : "list.edit")}
        hint={prefix ? w(`${prefix}.hint`) : undefined}
        text={v.text}
        // The board shows the list, ready to start the game there.
        onSave={(text) => put(key, { ...v, text, editing: true })}
      />
    </>
  );
}

const links = {
  videoplayer: { label: "video.label", action: "video.show" },
  webembed: { label: "web.label", action: "web.show" },
  musicplayer: { label: "music.label", action: "music.show" },
  qrcode: { label: "qr.label", action: "qr.make" },
};

/** Video, web page, music and QR code: an address or text typed on the phone. */
function LinkRemote({ tool }: { tool: keyof typeof links }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const { room, paused } = useEngine();
  // What the video or music tool shows now, to start and stop it.
  const media = tool === "videoplayer" ? playRef("youtube", engine.get("tool:video")) : tool === "musicplayer" ? playRef("spotify", engine.get("tool:music")) : null;
  const show = () => {
    const input = text.trim();
    if (tool === "qrcode") put("tool:qr", { text: input, shown: input });
    else {
      const url = normalizeUrl(input);
      if (tool === "videoplayer") {
        const video = url ? youTube(url) : null;
        if (!video) return setError(w("video.invalid"));
        put("tool:video", { link: input, video });
      } else if (tool === "musicplayer") {
        const item = spotify(url ?? input);
        if (!item) return setError(w("music.invalid"));
        put("tool:music", { link: input, item });
      } else {
        if (!url) return setError(t("badUrl"));
        put("tool:web", { input, url });
      }
    }
    setText("");
    setError("");
  };
  return (
    <View style={styles.block}>
      <T style={styles.label}>{w(links[tool].label)}</T>
      <Input value={text} onChangeText={(next) => { setText(next); setError(""); }} autoCapitalize="none" autoCorrect={false} />
      {error ? <T style={{ color: "#b91c1c" }}>{error}</T> : null}
      <Button primary disabled={!text.trim()} label={w(links[tool].action)} onPress={show} />
      {media && room && !paused ? <PlayButtons shareKey={tool === "videoplayer" ? "play:tool" : "play:music"} media={media} /> : null}
    </View>
  );
}

const game = (name: string, prefix?: string) => <GameRemote key={name} name={name} prefix={prefix} />;
const remotes: { [tool: string]: () => ReactNode } = {
  ...moreRemotes,
  ...docRemotes,
  timer: () => <TimerRemote />,
  stopwatch: () => <StopwatchRemote />,
  randomnames: () => <NamesRemote />,
  groupmaker: () => <ClassListRemote grouping />,
  attendance: () => <AttendanceRemote />,
  aquarium: () => <AquariumRemote />,
  classroom: () => <><PicturePad id="classroom" wide={1.5} /><ClassListRemote grouping={false} /></>,
  dicecoin: () => <DiceRemote />,
  soundboard: () => <SoundRemote />,
  metronome: () => <MetronomeRemote />,
  brainbreak: () => <BreakRemote />,
  lessonflow: () => <LessonRemote />,
  flashcards: () => <CardsRemote />,
  bingo: () => <BingoRemote />,
  crossword: () => game("crossword", "cw"),
  wordsearch: () => game("wordsearch", "ws"),
  hangman: () => game("hangman", "hm"),
  wordwheel: () => game("wordwheel", "ww"),
  categoryquiz: () => game("quiz", "cq"),
  matching: () => game("matching"),
  namecity: () => <CityRemote />,
  videoplayer: () => <LinkRemote tool="videoplayer" />,
  webembed: () => <LinkRemote tool="webembed" />,
  musicplayer: () => <LinkRemote tool="musicplayer" />,
  qrcode: () => <LinkRemote tool="qrcode" />,
  // The board itself says what can be pressed on these, as the new tools do.
  ...Object.fromEntries(["camera", "soundrecording", "localmedia", "badges"].map((id) => [id, () => <ToolRemote tool={id} />])),
};

export default function RemoteSheet({ tool, onClose }: { tool: string; onClose: () => void }) {
  useEngine();
  const { dir } = useLanguage();
  const theme = useTheme();
  const name = w(`tool.${tool}`);
  const insets = useSafeAreaInsets();
  return (
    <Modal visible animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={[styles.page, { direction: dir, backgroundColor: theme.brand[50], paddingTop: insets.top, paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right }]}>
        <View style={styles.head}>
          <T style={styles.title} numberOfLines={1}>{name}</T>
          <IconButton label={t("close")} onPress={onClose}><XIcon size={22} weight="bold" color={slate[700]} /></IconButton>
        </View>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
          {remotes[tool]?.() ?? (moduleTools.some(({ id }) => id === tool) ? <ToolRemote tool={tool} /> : null) ?? <T style={styles.center}>{t("onBoard")}</T>}
          <View style={styles.foot}>
            <Button danger label={w("common.closeNamed", { name })} onPress={() => { engine.setPanel(tool, false); onClose(); }} />
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  head: { flexDirection: "row", alignItems: "center", paddingStart: 16, paddingEnd: 6, paddingVertical: 4 },
  title: { flex: 1, fontFamily: font.bold, fontSize: 18 },
  body: { padding: 12, gap: 14, paddingBottom: 40 },
  clock: { fontFamily: font.bold, fontSize: 28, lineHeight: 38, textAlign: "center" },
  center: { textAlign: "center", color: slate[600] },
  stack: { gap: 14 },
  beside: { flexDirection: "row", gap: 20 },
  half: { flex: 1 },
  picked: { flexGrow: 1, flexBasis: "47%", maxWidth: "49.5%", flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 8, paddingVertical: 7, borderRadius: 10, backgroundColor: "#fff" },
  tokens: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  token: { minWidth: 38, alignItems: "center", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, backgroundColor: "#fff" },
  pickedHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  pickedTitle: { flex: 1, fontFamily: font.bold, fontSize: 17 },
  pickedCount: { fontSize: 13, color: slate[500] },
  chipText: { fontFamily: font.medium, fontSize: 14 },
  block: { gap: 8 },
  label: { fontFamily: font.semibold, fontSize: 14 },
  hint: { fontSize: 12, color: slate[500] },
  step: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: "#fff" },
  stepMark: { width: 24, textAlign: "center", fontFamily: font.bold, color: slate[500] },
  stepTitle: { flex: 1 },
  stepDone: { textDecorationLine: "line-through", color: slate[500] },
  sound: { width: "47%", alignItems: "center", gap: 4, paddingVertical: 16, borderRadius: 16, backgroundColor: "#fff" },
  emoji: { fontSize: 30, lineHeight: 40 },
  foot: { marginTop: 12 },
});
