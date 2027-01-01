// A surface that stands for the picture on the board: dragging over it changes what dragging the
// picture there would (the hour on the world map, an angle, a temperature). Every step is counted
// from where the finger came down, so a step that is lost on the way does no harm.
import { useEffect, useMemo, useRef, useState } from "react";
import { PanResponder, StyleSheet, View } from "react-native";
import { ArrowsHorizontalIcon, ArrowsOutCardinalIcon, ArrowsVerticalIcon } from "phosphor-react-native";
import { pull, type PullStep } from "../board/remote";
import { useTheme } from "../runtime";
import { T, font } from "../ui/kit";
import { slate } from "../ui/themes";
import { Chips } from "./bits";

const HEIGHT = 130;
const PACE = 120;

type Part = { id: string; x: string; y: string };
type Props = { label: string; parts: Part[]; words?: Record<string, string>; disabled?: boolean; onStep: (step: PullStep) => void };
export default function PullPad({ label, parts, words = {}, disabled, onStep }: Props) {
  const theme = useTheme();
  const [chosen, setChosen] = useState(parts[0].id);
  const part = parts.find(({ id }) => id === chosen) ?? parts[0];
  const [held, setHeld] = useState(false);
  const wide = useRef(300);
  const latest = useRef({ onStep, disabled, part });
  latest.current = { onStep, disabled, part };
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const pan = useMemo(() => {
    let hand: ReturnType<typeof pull> | null = null;
    let next: PullStep | null = null;
    let sent = 0;
    const flush = () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
      if (!next) return;
      sent = Date.now();
      latest.current.onStep(next);
      next = null;
    };
    const end = () => { flush(); hand = null; setHeld(false); };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => !latest.current.disabled,
      onMoveShouldSetPanResponder: () => !latest.current.disabled,
      // The list this stands in must not scroll away under the finger.
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
      onPanResponderGrant: () => { hand = pull(latest.current.part, Date.now()); setHeld(true); },
      onPanResponderMove: (_, { dx, dy }) => {
        const step = latest.current.disabled ? null : hand?.(dx, dy, wide.current, HEIGHT);
        if (!step) return;
        next = step;
        timer.current ??= setTimeout(flush, Math.max(0, PACE - (Date.now() - sent)));
      },
      onPanResponderRelease: end,
      onPanResponderTerminate: end,
    });
  }, []);
  const Icon = part.x && part.y ? ArrowsOutCardinalIcon : part.x ? ArrowsHorizontalIcon : ArrowsVerticalIcon;
  const lines = [[words.x, part.x], [words.y, part.y]].filter(([, what]) => what).map(([way, what]) => `${way ?? ""} ${what}`.trim());
  return (
    <View style={styles.block}>
      <T style={styles.label}>{label}</T>
      {parts.length > 1 ? <Chips options={parts.map(({ id, x, y }) => [id, [x, y].filter(Boolean).join(" / ")] as const)} value={part.id} onPick={setChosen} /> : null}
      <View {...pan.panHandlers} onLayout={(event) => { wide.current = Math.max(1, event.nativeEvent.layout.width); }} accessible accessibilityLabel={[label, ...lines].join(", ")}
        style={[styles.pad, { borderColor: theme.brand[held ? 500 : 200], backgroundColor: held ? theme.brand[50] : "#fff" }, disabled && styles.off]}>
        <Icon size={32} color={theme.brand[500]} />
        {lines.map((line) => <T key={line} style={styles.hint}>{line}</T>)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: 8 },
  label: { fontFamily: font.semibold, fontSize: 14, textAlign: "center" },
  pad: { height: HEIGHT, borderRadius: 18, borderWidth: 1, alignItems: "center", justifyContent: "center", gap: 6, paddingHorizontal: 20 },
  off: { opacity: 0.5 },
  hint: { fontSize: 13, color: slate[500], textAlign: "center" },
});
