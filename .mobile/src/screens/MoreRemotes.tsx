// Remotes for the day board, calendar, clock, table, poll, timetable, calculator,
// noise meter and picture reveal. Each reads and writes the web tool's own shared value.
import { BackspaceIcon, CaretLeftIcon, CaretRightIcon, MinusIcon } from "phosphor-react-native";
import { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { depth, isNumber, press, whole, type Calc } from "../board/calc";
import { MAX_COLS, MAX_ROWS, table, type At, type Scope, type Table } from "../board/table";
import { currentLanguage, t } from "../i18n";
import { engine, useTheme } from "../runtime";
import { Button, IconButton, Input, T, font } from "../ui/kit";
import { slate } from "../ui/themes";
import { PuzzleRemote } from "./PuzzleRemote";
import { Big, Chips, Field, Row, Step, get, numbers, put, styles as bits, w } from "./bits";

// These hold the teacher's own work: nothing is written before the board has sent it.
const Waiting = () => <T style={bits.center}>{t("onBoard")}</T>;

const weathers = [["sunny", "☀️"], ["partly", "⛅"], ["cloudy", "☁️"], ["rainy", "🌧️"], ["stormy", "⛈️"], ["snowy", "❄️"], ["windy", "💨"]];

function DayRemote() {
  const v = engine.get("tool:day");
  if (!v?.day) return <Waiting />;
  const today = new Date().toDateString();
  // Yesterday's weather and note do not carry over, as on the board.
  const day = v.day.date === today ? v.day : { date: today, weather: null, note: "", manual: false };
  const set = (more: object) => put("tool:day", { ...v, day: { ...day, ...more } });
  return (
    <>
      <T style={bits.label}>{w("day.weatherQuestion")}</T>
      <Chips value={day.weather} onPick={(id: string) => set({ manual: true, weather: day.weather === id ? null : id })} options={weathers.map(([id, emoji]) => [id, `${emoji} ${w(`day.weather.${id}`)}`] as const)} />
      <Field label={w("day.noteLabel")} text={day.note} max={120} onSave={(note) => set({ note })} />
    </>
  );
}

const pad = (n: number) => String(n).padStart(2, "0");
const keyOf = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

function CalendarRemote() {
  const theme = useTheme();
  const v = engine.get("tool:calendar");
  if (!v?.month) return <Waiting />;
  const lang = currentLanguage();
  const [year, month] = v.month as [number, number];
  const first = new Date(year, month, 1);
  // The web's week starts.
  const weekStart = ["en", "pt", "hi", "bn", "id", "ur", "ja"].includes(lang) ? 0 : lang === "ar" ? 6 : 1;
  const lead = (first.getDay() - weekStart + 7) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => new Date(year, month, i + 1))] as (Date | null)[];
  const set = (more: object) => put("tool:calendar", { ...v, ...more });
  const go = (by: number) => {
    const next = new Date(year, month + by, 1);
    set({ month: [next.getFullYear(), next.getMonth()] });
  };
  const today = new Date();
  const notes: { [day: string]: string } = v.notes ?? {};
  return (
    <>
      <View style={styles.monthRow}>
        <IconButton label={w("calendar.previous")} onPress={() => go(-1)}><CaretLeftIcon size={22} weight="bold" color={slate[800]} /></IconButton>
        <T style={styles.month}>{first.toLocaleDateString(lang, { month: "long", year: "numeric" })}</T>
        <IconButton label={w("calendar.next")} onPress={() => go(1)}><CaretRightIcon size={22} weight="bold" color={slate[800]} /></IconButton>
      </View>
      <View style={styles.calendar}>
        {Array.from({ length: 7 }, (_, i) => (
          <T key={`w${i}`} numberOfLines={1} style={styles.weekday}>{new Date(2024, 0, 7 + ((i + weekStart) % 7)).toLocaleDateString(lang, { weekday: "short" })}</T>
        ))}
        {cells.map((date, i) => {
          if (!date) return <View key={i} style={styles.day} />;
          const key = keyOf(date);
          return (
            <Pressable key={i} accessibilityRole="button" accessibilityState={{ selected: v.selected === key }} onPress={() => set({ selected: key })} style={[styles.day, key === keyOf(today) && styles.today, v.selected === key && { backgroundColor: theme.brand[100] }]}>
              <T style={styles.dayText}>{date.getDate()}</T>
              {notes[key] ? <View style={[styles.dot, { backgroundColor: theme.brand[600] }]} /> : null}
            </Pressable>
          );
        })}
      </View>
      <Button label={w("calendar.today")} onPress={() => set({ month: [today.getFullYear(), today.getMonth()], selected: keyOf(today) })} />
      <Field
        key={v.selected}
        label={`${w("calendar.note")} · ${v.selected}`}
        text={notes[v.selected] ?? ""}
        max={80}
        onSave={(text) => {
          const next = { ...notes };
          if (text.trim()) next[v.selected] = text;
          else delete next[v.selected];
          set({ notes: next });
        }}
      />
    </>
  );
}

function ClockRemote() {
  const v = get("tool:clock", { style: "analog" });
  return <Chips value={v.style} onPick={(style: string) => put("tool:clock", { style })} options={["analog", "digital"].map((id) => [id, w(`clock.${id}`)] as const)} />;
}

const fills = [["yellow", "#fef08a"], ["orange", "#fed7aa"], ["red", "#fecaca"], ["pink", "#fbcfe8"], ["purple", "#ddd6fe"], ["blue", "#bfdbfe"], ["green", "#bbf7d0"], ["gray", "#e2e8f0"]];

function TableRemote() {
  const theme = useTheme();
  const [picked, setPicked] = useState<At>({ r: 0, c: 0 });
  const [scope, setScope] = useState<Scope>("cell");
  const v: Table | undefined = engine.get("tool:table")?.table;
  if (!v?.cells?.length) return <Waiting />;
  // Rows and columns may have been removed on the board meanwhile.
  const at = { r: Math.min(picked.r, v.cells.length - 1), c: Math.min(picked.c, v.cells[0].length - 1) };
  const set = (next: Table) => put("tool:table", { table: next });
  return (
    <>
      <ScrollView horizontal contentContainerStyle={styles.grid}>
        <View>
          {v.cells.map((row, r) => (
            <View key={r} style={styles.tableRow}>
              {row.map((cell, c) => (
                <Pressable key={c} accessibilityRole="button" accessibilityLabel={w("table.cell", { row: r + 1, col: c + 1 })} onPress={() => setPicked({ r, c })} style={[styles.cell, { backgroundColor: v.colors?.[r]?.[c] ?? "#fff" }, at.r === r && at.c === c && { borderColor: theme.brand[600], borderWidth: 2 }]}>
                  <T numberOfLines={1} style={[styles.cellText, v.header && r === 0 && { fontFamily: font.bold }]}>{cell}</T>
                </Pressable>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
      <Field key={`${at.r}-${at.c}`} label={w("table.cell", { row: at.r + 1, col: at.c + 1 })} text={v.cells[at.r][at.c]} max={200} onSave={(text) => set(table.set(v, at, text))} />
      <Row>
        <Button disabled={v.cells.length >= MAX_ROWS} label={w("table.addRow")} onPress={() => { set(table.addRow(v, at)); setPicked({ r: at.r + 1, c: at.c }); }} />
        <Button disabled={v.cells[0].length >= MAX_COLS} label={w("table.addColumn")} onPress={() => { set(table.addColumn(v, at)); setPicked({ r: at.r, c: at.c + 1 }); }} />
        <Button disabled={v.cells.length <= 1} label={w("table.removeRow")} onPress={() => set(table.removeRow(v, at))} />
        <Button disabled={v.cells[0].length <= 1} label={w("table.removeColumn")} onPress={() => set(table.removeColumn(v, at))} />
      </Row>
      <Chips value={scope} onPick={setScope} options={(["cell", "row", "column"] as const).map((id) => [id, w(`table.scope.${id}`)] as const)} />
      <Row>
        {fills.map(([id, color]) => (
          <Pressable key={id} accessibilityRole="button" accessibilityLabel={w(`table.color.${id}`)} onPress={() => set(table.paint(v, at, scope, color))} style={[styles.swatch, { backgroundColor: color }]} />
        ))}
        <Pressable accessibilityRole="button" accessibilityLabel={w("table.noFill")} onPress={() => set(table.paint(v, at, scope, null))} style={[styles.swatch, styles.noFill]}>
          <T>∅</T>
        </Pressable>
      </Row>
      <Chips value={v.size} onPick={(size: Table["size"]) => set({ ...v, size })} options={(["s", "m", "l"] as const).map((id) => [id, w(`table.size.${id}`)] as const)} />
      <Chips value={v.header ? "on" : ""} onPick={() => set({ ...v, header: !v.header })} options={[["on", w("table.header")]]} />
      <Button
        danger
        label={w("table.clear")}
        onPress={() => Alert.alert(w("table.clearTitle"), w("table.clearMessage"), [{ text: t("cancel"), style: "cancel" }, { text: w("table.clear"), style: "destructive", onPress: () => set(table.fresh()) }])}
      />
    </>
  );
}

type Poll = { question: string; options: string[]; votes: number[] | null; hidden: boolean };
const presets: [string, string[]][] = [["yesno", ["poll.yes", "poll.no"]], ["abcd", ["A", "B", "C", "D"]], ["agree", ["poll.agree", "poll.unsure", "poll.disagree"]], ["mood", ["😀", "😐", "😞"]]];

function PollRemote() {
  const theme = useTheme();
  const v: Poll | null | undefined = engine.get("tool:poll");
  if (!v?.options) return <Waiting />;
  const set = (more: Partial<Poll>) => put("tool:poll", { ...v, ...more });
  const votes = v.votes;
  if (!votes) {
    const filled = v.options.map((option) => option.trim()).filter(Boolean);
    const option = (i: number, text: string) => set({ options: v.options.map((old, j) => (j === i ? text : old)) });
    return (
      <>
        <Field label={w("poll.question")} text={v.question} max={140} onSave={(question) => set({ question })} />
        <Chips value={null} onPick={(id: string) => set({ options: presets.find(([p]) => p === id)![1].map((key) => (key.startsWith("poll.") ? w(key) : key)) })} options={presets.map(([id]) => [id, w(`poll.preset.${id}`)] as const)} />
        <T style={bits.label}>{w("poll.options")}</T>
        {v.options.map((text, i) => (
          <View key={i} style={styles.optionRow}>
            <Input style={{ flex: 1 }} accessibilityLabel={w("poll.optionN", { n: i + 1 })} value={text} maxLength={40} onChangeText={(next) => option(i, next)} />
            {v.options.length > 2 ? (
              <IconButton label={w("poll.removeOption", { n: i + 1 })} onPress={() => set({ options: v.options.filter((_, j) => j !== i) })}><MinusIcon size={20} weight="bold" color="#b91c1c" /></IconButton>
            ) : null}
          </View>
        ))}
        {v.options.length < 6 ? <Button label={w("poll.addOption")} onPress={() => set({ options: [...v.options, ""] })} /> : null}
        <Button primary disabled={filled.length < 2} label={w("poll.start")} onPress={() => set({ options: filled, votes: filled.map(() => 0) })} />
      </>
    );
  }
  const total = votes.reduce((sum, count) => sum + count, 0);
  const vote = (i: number, change: number) => set({ votes: votes.map((count, j) => (j === i ? Math.max(0, count + change) : count)) });
  return (
    <>
      {v.question.trim() ? <T style={styles.question}>{v.question}</T> : null}
      {v.options.map((option, i) => (
        <View key={i} style={styles.optionRow}>
          <Pressable accessibilityRole="button" accessibilityLabel={w("poll.voteFor", { name: option })} onPress={() => vote(i, 1)} style={styles.vote}>
            <View style={[styles.bar, { backgroundColor: theme.brand[100], width: `${v.hidden || !total ? 0 : (votes[i] / total) * 100}%` }]} />
            <T numberOfLines={1} style={{ flex: 1 }}>{option}</T>
            <T style={bits.label}>{v.hidden ? "?" : votes[i]}</T>
          </Pressable>
          <IconButton label={w("poll.unvote", { name: option })} onPress={() => vote(i, -1)}><MinusIcon size={20} weight="bold" color={slate[700]} /></IconButton>
        </View>
      ))}
      <T style={bits.center}>{w("poll.total", { n: total })}</T>
      <Button primary label={w(v.hidden ? "poll.reveal" : "poll.hide")} onPress={() => set({ hidden: !v.hidden })} />
      <Row>
        <Button disabled={!total} label={w("poll.reset")} onPress={() => set({ votes: votes.map(() => 0) })} />
        <Button label={w("poll.edit")} onPress={() => set({ votes: null })} />
      </Row>
    </>
  );
}

type Timetable = { days: number; periods: { start: string; end: string }[]; cells: { [at: string]: string }; editing: boolean };
const minutesOf = (time: string) => Number(time.split(":")[0]) * 60 + Number(time.split(":")[1]);
const timeOf = (minutes: number) => `${pad(Math.floor((minutes % 1440) / 60))}:${pad(minutes % 60)}`;

function TimetableRemote() {
  const [day, setDay] = useState((new Date().getDay() + 6) % 7);
  const v: Timetable | null | undefined = engine.get("tool:timetable");
  if (!v?.periods) return <Waiting />;
  const lang = currentLanguage();
  const set = (more: Partial<Timetable>) => put("tool:timetable", { ...v, ...more });
  const shown = Math.min(day, v.days - 1);
  // 1 January 2024 was a Monday.
  const name = (d: number) => new Date(2024, 0, 1 + d).toLocaleDateString(lang, { weekday: "short" });
  const addPeriod = () => {
    const last = v.periods[v.periods.length - 1];
    const end = last ? minutesOf(last.end) || 550 : 550;
    const length = Math.max(10, end - (last ? minutesOf(last.start) || 510 : 510));
    set({ periods: [...v.periods, { start: timeOf(end + 10), end: timeOf(end + 10 + length) }] });
  };
  const removePeriod = () => {
    const p = v.periods.length - 1;
    set({ periods: v.periods.slice(0, -1), cells: Object.fromEntries(Object.entries(v.cells).filter(([key]) => !key.endsWith(`-${p}`))) });
  };
  return (
    <>
      <Chips value={shown} onPick={setDay} options={Array.from({ length: v.days }, (_, d) => [d, name(d)] as const)} />
      {v.periods.map((period, p) => (
        <Field key={`${shown}-${p}`} label={`${w("tt.period", { n: p + 1 })} · ${period.start}–${period.end}`} text={v.cells[`${shown}-${p}`] ?? ""} max={40} onSave={(text) => set({ cells: { ...v.cells, [`${shown}-${p}`]: text } })} />
      ))}
      <Button primary label={w(v.editing ? "tt.done" : "tt.edit")} onPress={() => set({ editing: !v.editing })} />
      <Row>
        <Button disabled={v.periods.length >= 12} label={w("tt.addPeriod")} onPress={addPeriod} />
        <Button disabled={v.periods.length <= 1} label={w("tt.removePeriod")} onPress={removePeriod} />
      </Row>
      <Chips value={v.days} onPick={(days: number) => set({ days })} options={[5, 6].map((n) => [n, `${name(0)}–${name(n - 1)}`] as const)} />
    </>
  );
}

const ops: { [key: string]: string } = { "+": "+", "-": "−", "*": "×", "/": "÷" };
const calcKeys = [["clear", "(", ")", "/"], ["7", "8", "9", "*"], ["4", "5", "6", "-"], ["1", "2", "3", "+"], ["0", ".", "back", "="]];

function CalculatorRemote() {
  const theme = useTheme();
  const v = get<Calc>("tool:calculator", { tokens: [], answer: null, error: false });
  const lang = currentLanguage();
  const decimal = (1.5).toLocaleString(lang).charAt(1);
  const show = (token: string) => ops[token] ?? token.replace(".", decimal);
  const format = (n: number) => n.toLocaleString(lang, { maximumFractionDigits: 10, useGrouping: Math.abs(n) >= 10000 });
  const last = v.tokens[v.tokens.length - 1];
  const preview = v.answer === null && v.tokens.length > 1 ? whole(v.tokens) : null;
  const result = v.error ? w("calc.error") : v.answer !== null ? format(v.answer) : isNumber(last) ? show(last) : preview !== null ? format(preview) : "0";
  return (
    <View style={styles.calc}>
      <T numberOfLines={1} ellipsizeMode="head" style={styles.expression}>{v.tokens.map(show).join(" ") || " "}</T>
      <Big>{result}</Big>
      {calcKeys.map((row, i) => (
        <View key={i} style={styles.tableRow}>
          {row.map((key) => (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityLabel={key === "clear" ? w("calc.clear") : key === "back" ? w("calc.back") : undefined}
              onPress={() => put("tool:calculator", press(v, key))}
              style={({ pressed }) => [styles.key, key in ops && { backgroundColor: theme.brand[100] }, key === "=" && { backgroundColor: theme.brand[600] }, pressed && { opacity: 0.6 }]}
            >
              {key === "back" ? <BackspaceIcon size={24} color={slate[800]} /> : <T style={[styles.keyText, key === "=" && { color: "#fff" }]}>{key === "clear" ? "AC" : key === "." ? decimal : key === "=" ? "=" : show(key)}</T>}
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}

function NoiseRemote() {
  const v = get("tool:noise", { limit: 70, sound: true });
  const limit = (n: number) => put("tool:noise", { ...v, limit: Math.max(30, Math.min(95, n)) });
  return (
    <>
      <Step label={`${w("noise.limit")}: ${v.limit}%`} onLess={() => limit(v.limit - 5)} onMore={() => limit(v.limit + 5)} />
      <Chips value={v.sound ? "on" : ""} onPick={() => put("tool:noise", { ...v, sound: !v.sound })} options={[["on", w("noise.alarmSound")]]} />
    </>
  );
}

function RevealRemote() {
  const v = get("tool:reveal", { mode: "tiles", size: 5 });
  return (
    <>
      <Chips value={v.mode} onPick={(mode: string) => put("tool:reveal", { ...v, mode })} options={[["tiles", w("pr.tiles")], ["blur", w("pr.blur")]]} />
      {v.mode === "tiles" ? <Chips value={v.size} onPick={(size: number) => put("tool:reveal", { ...v, size })} options={numbers([4, 5, 6])} /> : null}
      <Waiting />
    </>
  );
}

export const moreRemotes = {
  dayboard: () => <DayRemote />,
  calendar: () => <CalendarRemote />,
  classclock: () => <ClockRemote />,
  table: () => <TableRemote />,
  poll: () => <PollRemote />,
  timetable: () => <TimetableRemote />,
  calculator: () => <CalculatorRemote />,
  volumemeter: () => <NoiseRemote />,
  picturereveal: () => <RevealRemote />,
  puzzle: () => <PuzzleRemote />,
};

const styles = StyleSheet.create({
  monthRow: { flexDirection: "row", alignItems: "center", direction: "ltr" },
  month: { flex: 1, textAlign: "center", fontFamily: font.bold, fontSize: 18 },
  question: { textAlign: "center", fontFamily: font.bold, fontSize: 18 },
  calendar: { flexDirection: "row", flexWrap: "wrap", backgroundColor: "#fff", borderRadius: 16, paddingVertical: 4 },
  weekday: { width: "14.28%", textAlign: "center", fontSize: 11, color: slate[500] },
  day: { width: "14.28%", height: 42, alignItems: "center", justifyContent: "center", borderRadius: 10 },
  today: { borderWidth: 1, borderColor: slate[400] },
  dayText: { fontSize: 14 },
  dot: { width: 5, height: 5, borderRadius: 3 },
  grid: { flexGrow: 1, justifyContent: "center" },
  tableRow: { flexDirection: "row", gap: 4, marginBottom: 4 },
  cell: { width: 92, minHeight: 40, borderRadius: 8, borderWidth: 1, borderColor: slate[300], justifyContent: "center", paddingHorizontal: 6 },
  cellText: { fontSize: 13 },
  swatch: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: slate[300] },
  noFill: { backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  optionRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  vote: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, minHeight: 48, borderRadius: 12, backgroundColor: "#fff", paddingHorizontal: 12, overflow: "hidden" },
  bar: { position: "absolute", top: 0, bottom: 0, start: 0 },
  calc: { direction: "ltr" },
  expression: { textAlign: "right", color: slate[500] },
  key: { flex: 1, height: 54, borderRadius: 12, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  keyText: { fontFamily: font.semibold, fontSize: 20 },
});
