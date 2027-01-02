// The remote of every tool of Board, Lab and Studio. The board says what can be pressed
// (`remote:<tool>`); a press goes back as a command, which the board checks before doing it.
import { useEffect, useState } from "react";
import { Alert, StyleSheet, Switch, View } from "react-native";
import { controlsOf, stepped, toolCommand, type Boards, type Control } from "../board/remote";
import { t } from "../i18n";
import { engine, useEngine, useTheme } from "../runtime";
import { Button, T, font } from "../ui/kit";
import { slate } from "../ui/themes";
import LookPad from "./LookPad";
import MathInput from "./MathInput";
import { Chips, Field, Step } from "./bits";
import PullPad from "./PullPad";
import SearchPick from "./SearchPick";
import Slide from "./Slide";

const own = (control: Control) => `${control.type}:${control.id}`;

export default function ToolRemote({ tool }: { tool: string }) {
  const { room, online, paused } = useEngine();
  const theme = useTheme();
  const [sent, setSent] = useState<string | null>(null);
  const answer = engine.get<{ id: string; ok: boolean }>("ack:tool");
  const refused = !!sent && answer?.id === sent && !answer.ok;
  const controls = controlsOf(engine.get(`remote:${tool}`));
  useEffect(() => setSent(null), [tool]);

  if (!room || room.is_owner) return <T style={styles.center}>{t("needBoard")}</T>;
  if (engine.get<Boards>("meta:boards")?.off?.includes(tool)) return <T style={styles.center}>{t("module.toolOff")}</T>;
  if (!controls) return <T style={styles.center}>{t("toolOpening")}</T>;
  if (!controls.length) return <T style={styles.center}>{t("onBoard")}</T>;

  const send = (control: Control, value?: unknown) => {
    const command = toolCommand(tool, control.id, value, engine.serverNow());
    setSent(command.id);
    void engine.publish("cmd:tool", command);
  };
  const press = (control: Control) => {
    if (!control.confirm) return send(control);
    Alert.alert(control.label, control.confirm, [{ text: t("cancel"), style: "cancel" }, { text: control.label, style: "destructive", onPress: () => send(control) }], { cancelable: true });
  };
  // A command only counts while the board can receive it at once.
  const idle = !online || paused;
  return (
    <View style={styles.list}>
      {controls.map((control) => {
        if (control.type === "info") return <T key={own(control)} style={styles.info}>{`${control.label}: ${control.value}`}</T>;
        if (control.type === "button") return <Button key={own(control)} primary={control.main} label={control.label} disabled={idle || control.disabled} onPress={() => press(control)} />;
        if (control.type === "look") {
          return <LookPad key={own(control)} label={control.label} level={control.value} turns={control.turns} words={control.words} disabled={idle} onStep={(step) => send(control, step)} onHome={() => send(control, { home: true })} />;
        }
        if (control.type === "pull") return <PullPad key={own(control)} label={control.label} parts={control.parts} words={control.words} disabled={idle} onStep={(step) => send(control, step)} />;
        if (control.type === "text" && control.math) return <MathInput key={own(control)} label={control.label} text={control.value} max={80} letters={tool === "functions"} onSave={(text) => send(control, text)} />;
        if (control.type === "text") return <Field key={own(control)} label={control.label} text={control.value} max={400} onSave={(text) => send(control, text)} />;
        if (control.type === "step" && control.slide) return <Slide key={own(control)} control={control} disabled={idle || control.disabled} onSlide={(value) => send(control, value)} />;
        if (control.type === "step") {
          const go = (up: boolean) => {
            const next = stepped(control, up);
            if (next !== null && !idle) send(control, next);
          };
          return <Step key={own(control)} label={`${control.label}: ${control.value}`} onLess={() => go(false)} onMore={() => go(true)} />;
        }
        if (control.type === "toggle") {
          return (
            <View key={own(control)} style={styles.toggle}>
              <T style={styles.toggleText}>{control.label}</T>
              <Switch accessibilityLabel={control.label} value={control.value} disabled={idle || control.disabled} onValueChange={(on) => send(control, on)}
                trackColor={{ false: slate[300], true: theme.brand[500] }} thumbColor="#fff" />
            </View>
          );
        }
        if (control.all?.length) return <SearchPick key={own(control)} label={control.label} value={control.value} options={control.all} disabled={idle || control.disabled} onPick={(id) => send(control, id)} />;
        return (
          <View key={own(control)} style={styles.block}>
            <T style={styles.label}>{control.label}</T>
            <Chips<string | number> options={control.options.map(({ id, label }) => [id, label] as const)} value={control.value} values={control.values} onPick={(id) => { if (!idle) send(control, id); }} />
          </View>
        );
      })}
      {refused ? <T style={styles.refused}>{t("toolRefused")}</T> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 12 },
  block: { gap: 6 },
  toggle: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 44 },
  toggleText: { flex: 1, fontFamily: font.medium, fontSize: 15 },
  label: { fontFamily: font.semibold, fontSize: 14, textAlign: "center" },
  info: { textAlign: "center", color: slate[700] },
  center: { textAlign: "center", color: slate[600] },
  refused: { textAlign: "center", color: "#b91c1c" },
});
