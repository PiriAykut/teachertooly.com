// An amount that is dragged, such as how deep the lungs on the board breathe. The board is told a
// few times a second while the finger moves, and once more when it lets go.
import { useEffect, useRef, useState } from "react";
import { PanResponder, StyleSheet, View } from "react-native";
import { slidTo, stepped } from "../board/remote";
import { useTheme } from "../runtime";
import { T, font } from "../ui/kit";
import { slate } from "../ui/themes";

const EVERY = 180;
const KNOB = 26;

type Props = { control: { label: string; value: number; min: number; max: number; step: number }; disabled?: boolean; onSlide: (value: number) => void };

export default function Slide({ control, disabled, onSlide }: Props) {
  const theme = useTheme();
  const [drag, setDrag] = useState<number | null>(null);
  const width = useRef(1);
  const from = useRef(0);
  const sent = useRef({ at: 0, value: NaN });
  const latest = useRef({ control, disabled, onSlide });
  latest.current = { control, disabled, onSlide };
  // What was set here stays until the board answers with it, or for a moment when it does not.
  useEffect(() => { setDrag(null); }, [control.value]);
  const tell = (value: number, last: boolean) => {
    setDrag(value);
    const now = Date.now();
    if (value === sent.current.value || (!last && now - sent.current.at < EVERY)) return;
    sent.current = { at: now, value };
    latest.current.onSlide(value);
  };
  const at = (x: number) => slidTo(latest.current.control, (x - KNOB / 2) / Math.max(1, width.current - KNOB));
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => !latest.current.disabled,
    // A finger going up or down scrolls the page.
    onMoveShouldSetPanResponder: (_, { dx, dy }) => !latest.current.disabled && Math.abs(dx) > Math.abs(dy),
    onPanResponderTerminationRequest: (_, { dx, dy }) => Math.abs(dy) > Math.abs(dx),
    onPanResponderGrant: (event) => { from.current = event.nativeEvent.locationX; sent.current.value = NaN; },
    onPanResponderMove: (_, { dx }) => tell(at(from.current + dx), false),
    onPanResponderRelease: (_, { dx }) => tell(at(from.current + dx), true),
  })).current;
  const value = drag ?? control.value;
  const part = (value - control.min) / (control.max - control.min || 1);
  const go = (up: boolean) => { const next = stepped({ ...control, value }, up); if (next !== null && !disabled) { sent.current.value = NaN; tell(next, true); } };
  return (
    <View style={[styles.block, disabled && styles.off]}>
      <View style={styles.head}><T style={styles.label}>{control.label}</T><T style={styles.value}>{String(value)}</T></View>
      <View {...pan.panHandlers} style={styles.touch} onLayout={(event) => { width.current = event.nativeEvent.layout.width; }}
        accessible accessibilityRole="adjustable" accessibilityLabel={control.label} accessibilityValue={{ min: control.min, max: control.max, now: value }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]} onAccessibilityAction={(event) => go(event.nativeEvent.actionName === "increment")}>
        <View pointerEvents="none" style={styles.track}><View style={[styles.fill, { width: `${part * 100}%`, backgroundColor: theme.brand[500] }]} /></View>
        <View pointerEvents="none" style={styles.rail}><View style={{ flex: part }} /><View style={[styles.knob, { borderColor: theme.brand[500] }]} /><View style={{ flex: 1 - part }} /></View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: 2 },
  off: { opacity: 0.5 },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: 12 },
  label: { flex: 1, fontFamily: font.medium, fontSize: 15 },
  value: { fontFamily: font.bold, fontSize: 15 },
  // From left to right in every language, as the finger's place is counted.
  touch: { height: 44, justifyContent: "center", direction: "ltr" },
  track: { height: 8, borderRadius: 4, backgroundColor: slate[300], overflow: "hidden" },
  fill: { height: 8 },
  rail: { position: "absolute", left: 0, right: 0, flexDirection: "row", alignItems: "center" },
  knob: { width: KNOB, height: KNOB, borderRadius: KNOB / 2, borderWidth: 4, backgroundColor: "#fff" },
});
