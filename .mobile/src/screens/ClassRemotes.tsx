// Attendance and the aquarium on the phone. Both work on the chosen class: the board is told
// which one, and each day is saved under it in the teacher's account.
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";
import { dayKey, feed, fromKey, levelOf, ranked, shiftDay, shortName, summary, totalsOf, type Food, type Klass, type Mark, type Marks } from "../board/classroom";
import { lines } from "../board/remote";
import { t, useLanguage } from "../i18n";
import { aquariumDays, attendanceDays, loadClasses, savedClasses, useAccount, useEngine, engine, useTheme } from "../runtime";
import { Button, T, font } from "../ui/kit";
import { slate } from "../ui/themes";
import { Chips, ListEditor, Row, put, w } from "./bits";

/** The board's own value of a tool. Nothing is written before it is there, so the phone never
    replaces what the board has with an empty start. */
function useBoardValue<V extends object>(key: string, start: V): V | null {
  const { room } = useEngine();
  const value = engine.get(key);
  return room && value ? { ...start, ...value } : null;
}

const NeedBoard = () => <T style={styles.center}>{t("needBoard")}</T>;

/** The class in hand, and the chips to change it. */
function useClass(shared: Klass | null | undefined) {
  const account = useAccount();
  const { room } = useEngine();
  const [classes, setClasses] = useState(savedClasses);
  useEffect(() => {
    loadClasses().then(setClasses);
  }, [account?.email]);
  // A board signed in as someone else keeps to its own class.
  const theirs = !!room?.host?.email && room.host.email !== account?.email;
  const label = (index: number) => classes.list[index].name || w("classes.default", { n: index + 1 });
  const index = classes.list.findIndex((item) => item.id === shared?.id);
  const at = index >= 0 ? index : Math.max(0, classes.list.findIndex((item) => item.id === classes.active));
  const mine = !theirs && classes.list.length ? classes.list[at] : null;
  const klass: Klass | null = mine ? { id: mine.id, name: label(at) } : (shared ?? null);
  const list: string = engine.get("tool:list")?.list ?? "";
  // A board without names gets the class's pupils.
  useEffect(() => {
    if (room && mine?.names && !list.trim()) put("tool:list", { list: mine.names });
  }, [room?.id, mine?.id, list]);
  return {
    klass,
    list,
    names: [...new Set(lines(list))],
    picker(onPick: (klass: Klass) => void): ReactNode {
      if (!mine || classes.list.length < 2) return klass?.name ? <T style={styles.heading}>{klass.name}</T> : null;
      return (
        <Chips
          value={mine.id}
          options={classes.list.map((item, i) => [item.id, label(i)] as const)}
          onPick={(id) => {
            const i = classes.list.findIndex((item) => item.id === id);
            put("tool:list", { list: classes.list[i].names });
            onPick({ id, name: label(i) });
          }}
        />
      );
    },
  };
}

type Aquarium = { editing: boolean; view: "tank" | "board"; range: "today" | "all"; feeds: Record<string, Record<string, Food>>; picked: string | null; klass: Klass | null };
const behaviours = [["join", "✋"], ["help", "🤝"], ["homework", "📖"], ["kind", "❤️"], ["tidy", "🧹"]] as const;

export function AquariumRemote() {
  useSyncExternalStore(aquariumDays.subscribe, aquariumDays.version);
  const theme = useTheme();
  const v = useBoardValue<Aquarium>("tool:aquarium", { editing: false, view: "tank", range: "today", feeds: {}, picked: null, klass: null });
  const { klass, list, names, picker } = useClass(v?.klass);
  const classId = klass?.id ?? "board";
  const [bite, setBite] = useState<{ name: string; date: string; classId: string } | null>(null);
  const local = v?.feeds[classId];
  useEffect(() => {
    aquariumDays.load();
  }, [classId, !!local]);
  if (!v) return <NeedBoard />;

  // The account's days of this class, and the board's own, which are the newer ones.
  const days: Record<string, Food> = {};
  for (const [date, day] of Object.entries(aquariumDays.days(classId))) days[date] = Object.fromEntries(day.foods.map((f) => [f.name, f.food]));
  Object.assign(days, local);
  const today = dayKey(new Date());
  const totals = totalsOf(days);
  const todays = days[today] ?? {};
  const selected = v.picked && names.includes(v.picked) ? v.picked : null;
  const set = (more: Partial<Aquarium>) => put("tool:aquarium", { ...v, klass, editing: false, ...more });
  const give = (name: string, date: string, by: number) => {
    const day = feed(days[date] ?? {}, name, by);
    const next = { ...days, [date]: day };
    if (!Object.keys(day).length) delete next[date];
    set({ feeds: { ...v.feeds, [classId]: next } });
    aquariumDays.save({ class_id: classId, class_name: (klass?.name ?? "").slice(0, 60), date, foods: Object.entries(day).map(([n, food]) => ({ name: n.slice(0, 120), food })) });
  };
  const empty = () =>
    Alert.alert(w("aq.reset"), w("aq.resetText"), [
      { text: t("cancel"), style: "cancel" },
      {
        text: w("aq.reset"),
        style: "destructive",
        onPress: () => {
          const feeds = { ...v.feeds };
          delete feeds[classId];
          set({ feeds });
          setBite(null);
          aquariumDays.remove(classId);
        },
      },
    ]);
  const rows = ranked(names, v.range === "today" ? todays : totals);

  return (
    <>
      {picker((next) => { setBite(null); set({ klass: next, picked: null }); })}
      <Chips value={v.view} onPick={(view) => set({ view })} options={[["tank", w("tool.aquarium")], ["board", w("aq.board")]]} />
      {v.view === "board" ? (
        <>
          <Chips value={v.range} onPick={(range) => set({ range })} options={[["today", w("aq.today")], ["all", w("aq.all")]]} />
          {rows.length ? (
            rows.map((row) => (
              <View key={row.name} style={styles.row}>
                <T style={styles.place}>{String(row.place)}</T>
                <T style={styles.name}>{shortName(row.name)}</T>
                <T style={styles.small}>{`${w("aq.level", { n: levelOf(totals[row.name] ?? 0) })} · ${w("aq.food", { n: row.food })}`}</T>
              </View>
            ))
          ) : (
            <T style={styles.center}>{w("aq.none")}</T>
          )}
        </>
      ) : (
        <>
          <T style={styles.center}>{selected ? `${shortName(selected)} · ${w("aq.level", { n: levelOf(totals[selected] ?? 0) })} · ${w("aq.food", { n: todays[selected] ?? 0 })}` : w("aq.pick")}</T>
          <Row>
            {behaviours.map(([id, emoji]) => (
              <Button key={id} primary disabled={!selected} label={`${emoji} ${w(`aq.b.${id}`)}`} onPress={() => { give(selected!, today, 1); setBite({ name: selected!, date: today, classId }); }} />
            ))}
          </Row>
          <Row>
            {names.map((name) => (
              <Pressable key={name} accessibilityRole="button" accessibilityState={{ selected: name === selected }} onPress={() => set({ picked: name === selected ? null : name })} style={[styles.pupil, name === selected && { backgroundColor: theme.brand[100], borderColor: theme.brand[500] }]}>
                <T style={styles.small}>{`${shortName(name)}${todays[name] ? `  ${todays[name]}` : ""}`}</T>
              </Pressable>
            ))}
          </Row>
          <Row>
            <Button label={w("aq.undo")} disabled={bite?.classId !== classId} onPress={() => { give(bite!.name, bite!.date, -1); setBite(null); }} />
            <Button danger label={w("aq.reset")} disabled={!Object.keys(days).length} onPress={empty} />
          </Row>
        </>
      )}
      <ListEditor label={w("names.label")} text={list} onSave={(text) => put("tool:list", { list: text })} />
    </>
  );
}

type Attendance = { editing: boolean; report: boolean; records: Record<string, Record<string, Marks>>; states: Record<string, "open" | "done">; date: string; klass: Klass | null };
const marks = [["p", "at.present", "#15803d"], ["a", "at.absent", "#b91c1c"], ["l", "at.late", "#b45309"]] as const;

export function AttendanceRemote() {
  useSyncExternalStore(attendanceDays.subscribe, attendanceDays.version);
  const { lang } = useLanguage();
  const account = useAccount();
  const v = useBoardValue<Attendance>("tool:attendance", { editing: false, report: false, records: {}, states: {}, date: dayKey(new Date()), klass: null });
  const { klass, list, names, picker } = useClass(v?.klass);
  const classId = klass?.id ?? "board";
  const id = `${classId}|${v?.date}`;
  // Read again when the board says this day was finished.
  useEffect(() => {
    attendanceDays.load();
  }, [classId, v?.states[id] === "done"]);
  if (!v) return <NeedBoard />;

  const kept = attendanceDays.days(classId);
  const days: Record<string, Marks> = { ...v.records[classId] };
  for (const [date, day] of Object.entries(kept)) {
    if (v.states[`${classId}|${date}`] !== "open") days[date] = Object.fromEntries(day.marks.map((m) => [m.name, m.mark]));
  }
  const date = v.date;
  const day = days[date] ?? {};
  const marked = names.filter((name) => day[name]).length;
  const done = marked > 0 && v.states[id] !== "open" && (account ? !!kept[date] : v.states[id] === "done");
  const finished = Object.fromEntries(Object.entries(days).filter(([key]) => v.states[`${classId}|${key}`] !== "open"));
  const past = summary(finished, names);

  const set = (more: Partial<Attendance>) => put("tool:attendance", { ...v, klass, editing: false, ...more });
  const setDay = (next: Marks) => {
    const records = { ...v.records[classId], [date]: next };
    if (!Object.keys(next).length) delete records[date];
    set({ records: { ...v.records, [classId]: records }, states: { ...v.states, [id]: "open" } });
  };
  const choose = (name: string, mark: Mark) => {
    const next = { ...day };
    if (next[name] === mark) delete next[name];
    else next[name] = mark;
    setDay(next);
  };
  const finish = async () => {
    const full: Marks = Object.fromEntries(names.map((name) => [name, day[name] ?? "p"]));
    setDay(full);
    // The account has it before the board is told, so the board finds it there.
    await attendanceDays.save({ class_id: classId, class_name: (klass?.name ?? "").slice(0, 60), date, marks: names.map((name) => ({ name: name.slice(0, 120), mark: full[name] })) });
    const now = engine.get("tool:attendance") as Attendance | null;
    // Changed again meanwhile: it stays open.
    if (now && JSON.stringify(now.records[classId]?.[date]) === JSON.stringify(full)) put("tool:attendance", { ...now, states: { ...now.states, [id]: "done" } });
  };
  const clear = () => {
    if (!kept[date]) return setDay({});
    Alert.alert(w("at.clear"), w("at.clearSaved"), [
      { text: t("cancel"), style: "cancel" },
      { text: w("at.clear"), style: "destructive", onPress: () => { attendanceDays.remove(classId, date); setDay({}); } },
    ]);
  };

  return (
    <>
      {picker((next) => set({ klass: next }))}
      {v.report ? (
        <>
          {past.dates.length ? (
            <>
              <T style={styles.center}>{`${w("at.days", { n: past.dates.length })} · ${w("at.average")} ${past.rate === null ? "—" : `${Math.round(past.rate * 100)}%`}`}</T>
              {past.students.map((student) => (
                <View key={student.name} style={styles.row}>
                  <T style={styles.name}>{student.name}</T>
                  {marks.map(([mark, , color]) => <T key={mark} style={[styles.count, { color }]}>{String(student[mark])}</T>)}
                </View>
              ))}
              <T style={styles.center}>{marks.map(([, key]) => w(key)).join(" · ")}</T>
            </>
          ) : (
            <T style={styles.center}>{w("at.noRecords")}</T>
          )}
          <Button label={w("at.back")} onPress={() => set({ report: false })} />
        </>
      ) : (
        <>
          <T style={styles.heading}>{fromKey(date).toLocaleDateString(lang, { weekday: "long", day: "numeric", month: "long" })}</T>
          <Row>
            <Button label={w("at.prev")} onPress={() => set({ date: shiftDay(date, -1) })} />
            <Button label={w("at.next")} onPress={() => set({ date: shiftDay(date, 1) })} />
            {date !== dayKey(new Date()) ? <Button label={w("at.today")} onPress={() => set({ date: dayKey(new Date()) })} /> : null}
          </Row>
          <T style={styles.center}>{`${marks.map(([mark, key]) => `${w(key)} ${names.filter((name) => day[name] === mark).length}`).join(" · ")} · ${w("at.unmarked")} ${names.length - marked}`}</T>
          {names.map((name) => (
            <View key={name} style={styles.card}>
              <T style={styles.name}>{name}</T>
              <View style={styles.choices}>
                {marks.map(([mark, key, color]) => (
                  <Pressable key={mark} accessibilityRole="button" accessibilityState={{ selected: day[name] === mark }} onPress={() => choose(name, mark)} style={[styles.choice, day[name] === mark && { backgroundColor: color, borderColor: color }]}>
                    <T style={[styles.small, day[name] === mark && { color: "#fff" }]}>{w(key)}</T>
                  </Pressable>
                ))}
              </View>
            </View>
          ))}
          {done ? (
            <T style={styles.saved}>{attendanceDays.isWaiting(classId, date) ? w("at.waiting") : w(account ? "at.savedAccount" : "at.savedDevice")}</T>
          ) : names.length ? (
            <>
              <Button primary label={w("at.finish")} onPress={finish} />
              <T style={styles.center}>{w("at.finishHint")}</T>
            </>
          ) : null}
          <Row>
            <Button label={w("at.allPresent")} disabled={marked === names.length} onPress={() => setDay(Object.fromEntries(names.map((name) => [name, day[name] ?? "p"])))} />
            <Button label={w("at.report")} onPress={() => set({ report: true })} />
            <Button danger label={w("at.clear")} disabled={!marked} onPress={clear} />
          </Row>
        </>
      )}
      <ListEditor label={w("names.label")} text={list} onSave={(text) => put("tool:list", { list: text })} />
    </>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: "center", color: slate[600] },
  heading: { textAlign: "center", fontFamily: font.bold, fontSize: 17 },
  saved: { textAlign: "center", fontFamily: font.semibold, color: "#15803d" },
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, backgroundColor: "#fff" },
  place: { width: 24, fontFamily: font.bold, color: slate[500] },
  name: { flex: 1, fontFamily: font.medium },
  count: { width: 28, textAlign: "center", fontFamily: font.bold },
  small: { fontFamily: font.medium, fontSize: 13 },
  pupil: { minHeight: 40, paddingHorizontal: 12, justifyContent: "center", borderRadius: 12, borderWidth: 1, borderColor: slate[200], backgroundColor: "#fff" },
  card: { gap: 8, padding: 12, borderRadius: 12, backgroundColor: "#fff" },
  choices: { flexDirection: "row", gap: 8 },
  choice: { flex: 1, minHeight: 40, alignItems: "center", justifyContent: "center", borderRadius: 10, borderWidth: 1, borderColor: slate[200] },
});
