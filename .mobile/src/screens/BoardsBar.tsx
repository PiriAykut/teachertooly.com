import { BroomIcon, PlusIcon, TrashIcon } from "phosphor-react-native";
import { Alert, Pressable, ScrollView, StyleSheet, View } from "react-native";
import type { BoardAction, Boards } from "../board/remote";
import { t, type Word } from "../i18n";
import { engine, useEngine, useTheme } from "../runtime";
import { IconButton, T, font } from "../ui/kit";
import { slate } from "../ui/themes";

const w = (key: string, values?: Record<string, string | number>) => t(key as Word, values);

const send = (action: BoardAction, board?: string) =>
  void engine.publish("cmd:board", { id: Math.random().toString(36).slice(2), at: engine.serverNow(), action, board });

// The modules' own colours, as on the web.
const moduleColors: { [id: string]: string } = { board: "#2465ca", lab: "#078a6b", studio: "#8549c5" };

const ask = (title: string, text: string, yes: string, onYes: () => void) =>
  Alert.alert(title, text, [{ text: t("cancel"), style: "cancel" }, { text: yes, style: "destructive", onPress: onYes }], { cancelable: true });

/** The owner's boards: tap one to put it on screen; add, clear or delete from here. */
export default function BoardsBar() {
  const theme = useTheme();
  const { room, paused, online } = useEngine();
  const boards = engine.get<Boards>("meta:boards");
  // A command only counts while the board can receive it at once.
  if (!room || room.is_owner || paused || !online || !boards) return null;
  const { ids, active, shared } = boards;
  const modules = boards.modules ?? [];
  return (
    <View>
    {modules.length > 1 ? (
      <View style={styles.modules} accessibilityRole="tablist" accessibilityLabel={w("module.modules")}>
        {modules.map((id) => (
          <Pressable
            key={id}
            accessibilityRole="tab"
            accessibilityState={{ selected: id === boards.module }}
            onPress={() => { if (id !== boards.module) send("module", id); }}
            style={[styles.module, id === boards.module && { backgroundColor: moduleColors[id] ?? theme.brand[600] }]}
          >
            <T numberOfLines={1} style={[styles.moduleName, { color: id === boards.module ? "#fff" : moduleColors[id] ?? slate[700] }]}>{w(`module.short.${id}`)}</T>
          </Pressable>
        ))}
      </View>
    ) : null}
    <View style={styles.bar}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.boards}>
        {ids.map((id, i) => (
          <Pressable
            key={id}
            accessibilityRole="button"
            accessibilityLabel={w("boards.boardN", { n: i + 1 })}
            accessibilityState={{ selected: id === active }}
            onPress={() => send("show", id)}
            // Dashed: on screen, but not the board this phone sees. A tap shares it.
            style={[styles.board, id === active && { borderColor: theme.brand[600], backgroundColor: theme.brand[100] }, id === active && id !== shared && styles.apart]}
          >
            <T style={styles.number}>{i + 1}</T>
          </Pressable>
        ))}
        {boards.canAdd ? (
          <IconButton label={w("boards.add")} onPress={() => send("add")}>
            <PlusIcon size={20} weight="bold" color={theme.brand[700]} />
          </IconButton>
        ) : null}
      </ScrollView>
      <IconButton label={w("settings.clear")} onPress={() => ask(w("settings.clearTitle"), w("settings.clearConfirm"), w("settings.clearYes"), () => send("clear"))}>
        <BroomIcon size={20} weight="duotone" color={slate[700]} />
      </IconButton>
      {ids.length > 1 ? (
        <IconButton
          label={w("boards.deleteN", { n: ids.indexOf(active) + 1 })}
          onPress={() => ask(w("boards.deleteTitle"), w("boards.deleteText"), w("boards.deleteYes"), () => send("delete", active))}
        >
          <TrashIcon size={20} weight="duotone" color="#b91c1c" />
        </IconButton>
      ) : null}
    </View>
    </View>
  );
}

const styles = StyleSheet.create({
  modules: { flexDirection: "row", gap: 6, padding: 6 },
  module: { flex: 1, minHeight: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: slate[100] },
  moduleName: { fontFamily: font.semibold, fontSize: 15 },
  bar: { flexDirection: "row", alignItems: "center", paddingStart: 8, paddingVertical: 2, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: slate[200] },
  boards: { alignItems: "center", gap: 6, paddingVertical: 2 },
  board: { minWidth: 40, height: 36, borderRadius: 10, borderWidth: 1.5, borderColor: slate[200], alignItems: "center", justifyContent: "center" },
  apart: { borderStyle: "dashed" },
  number: { fontFamily: font.semibold, fontSize: 14 },
});
