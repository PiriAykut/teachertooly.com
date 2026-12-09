// The board's lesson plans from the phone: put one on the board, turn its pages, go to a clean
// board and back, and keep or undo what changed. The board does the work (`cmd:board`).
import { ArrowCounterClockwiseIcon, BroomIcon, CaretLeftIcon, CaretRightIcon, FloppyDiskIcon, NotebookIcon, XIcon } from "phosphor-react-native";
import { useState } from "react";
import { Alert, Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { t, useLanguage } from "../i18n";
import { engine, useEngine, useTheme } from "../runtime";
import { IconButton, T, font } from "../ui/kit";
import { slate } from "../ui/themes";
import { w } from "./bits";

type Plans = {
  list: { id: string; name: string; className?: string }[];
  session: { name: string; page: number; pages: number; clean: boolean } | null;
  busy: boolean;
};

const send = (op: string, value?: string | number) =>
  void engine.publish("cmd:board", { id: Math.random().toString(36).slice(2), at: engine.serverNow(), action: "plan", op, value });

// "float" is the page turner of a plan on the board, kept at the bottom of the screen; "open" is the
// button that picks a plan when none is on the board.
export default function PlanRemote({ part }: { part: "open" | "float" }) {
  const theme = useTheme();
  const { dir } = useLanguage();
  const insets = useSafeAreaInsets();
  const { room, paused, online } = useEngine();
  const [open, setOpen] = useState(false);
  const plans = engine.get<Plans>("meta:plans");
  // As with the boards: a command only counts while the board can receive it at once.
  if (!room || room.is_owner || paused || !online || !plans || (!plans.session && !plans.list.length)) return null;
  const { session, busy } = plans;
  const color = busy ? slate[400] : slate[700];

  if (session && part === "float") {
    const turn = (by: number) => send("page", session.clean ? session.page : session.page + by);
    const askRevert = () =>
      Alert.alert(w("plan.revert"), w("plan.revertText"), [{ text: t("cancel"), style: "cancel" }, { text: w("plan.revert"), style: "destructive", onPress: () => send("revert") }], { cancelable: true });
    const askEnd = () =>
      Alert.alert(w("plan.end"), w("plan.endText"), [
        { text: t("cancel"), style: "cancel" },
        { text: w("plan.endDiscard"), style: "destructive", onPress: () => send("end") },
        { text: w("plan.endSave"), onPress: () => send("endSave") },
      ], { cancelable: true });
    return (
      <View style={styles.card}>
        <T style={styles.name} numberOfLines={1}>{session.name}</T>
        <View style={styles.row}>
          <IconButton label={w("plan.previous")} onPress={() => turn(-1)}><CaretLeftIcon size={22} weight="bold" color={color} /></IconButton>
          <T style={styles.page}>{session.clean ? w("plan.cleanShort") : `${session.page + 1} / ${session.pages}`}</T>
          <IconButton label={w("plan.next")} onPress={() => turn(1)}><CaretRightIcon size={22} weight="bold" color={color} /></IconButton>
          <IconButton label={w(session.clean ? "plan.backToPlan" : "plan.clean")} active={session.clean} onPress={() => send("clean")}>
            <BroomIcon size={22} weight="duotone" color={theme.brand[700]} />
          </IconButton>
          <IconButton label={w("plan.save")} onPress={() => send("save")}><FloppyDiskIcon size={22} weight="duotone" color={theme.brand[700]} /></IconButton>
          <IconButton label={w("plan.revert")} onPress={askRevert}><ArrowCounterClockwiseIcon size={22} weight="bold" color={color} /></IconButton>
          <IconButton label={w("plan.end")} onPress={askEnd}><XIcon size={22} weight="bold" color="#b91c1c" /></IconButton>
        </View>
      </View>
    );
  }

  if (session || part === "float") return null;

  return (
    <>
      <Pressable accessibilityRole="button" onPress={() => setOpen(true)} style={styles.open}>
        <NotebookIcon size={20} weight="duotone" color={theme.brand[700]} />
        <T style={styles.openText}>{w("plan.title")}</T>
      </Pressable>
      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)} statusBarTranslucent navigationBarTranslucent>
        <View style={[styles.sheet, { direction: dir, backgroundColor: theme.brand[50], paddingTop: insets.top, paddingBottom: insets.bottom }]}>
          <View style={styles.head}>
            <T style={styles.title}>{w("plan.title")}</T>
            <IconButton label={t("close")} onPress={() => setOpen(false)}><XIcon size={22} weight="bold" color={slate[700]} /></IconButton>
          </View>
          <ScrollView contentContainerStyle={styles.list}>
            {plans.list.map((plan) => (
              <Pressable key={plan.id} accessibilityRole="button" disabled={busy} onPress={() => { send("project", plan.id); setOpen(false); }} style={styles.item}>
                <View style={styles.grow}>
                  <T style={styles.name}>{plan.name}</T>
                  <T style={styles.small}>{plan.className || w("plan.general")}</T>
                </View>
                <T style={{ color: theme.brand[700], fontFamily: font.semibold }}>{w("plan.project")}</T>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: "#fff", borderRadius: 16, paddingTop: 8, paddingHorizontal: 6, paddingBottom: 2, elevation: 5, shadowColor: "#000", shadowOpacity: 0.2, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  name: { fontFamily: font.semibold, fontSize: 13, textAlign: "center", color: slate[600] },
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "center" },
  page: { minWidth: 56, textAlign: "center", fontFamily: font.bold },
  open: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, minHeight: 44, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: slate[200] },
  openText: { fontFamily: font.semibold, fontSize: 14 },
  sheet: { flex: 1 },
  head: { flexDirection: "row", alignItems: "center", paddingStart: 16, paddingEnd: 6, paddingVertical: 4 },
  title: { flex: 1, fontFamily: font.bold, fontSize: 18 },
  list: { padding: 12, gap: 8 },
  item: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 56, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, backgroundColor: "#fff" },
  grow: { flex: 1, alignItems: "flex-start" },
  small: { fontSize: 12, color: slate[500] },
});
