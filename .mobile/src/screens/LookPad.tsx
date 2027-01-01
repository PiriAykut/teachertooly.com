// A surface that moves and enlarges what the board shows: one finger moves (or turns a 3D model),
// two fingers zoom. The board counts every step from where the gesture began, so a step that is
// lost on the way does no harm.
import { useEffect, useMemo, useRef, useState } from "react";
import { PanResponder, StyleSheet, View } from "react-native";
import { ArrowsOutCardinalIcon, MagnifyingGlassMinusIcon, MagnifyingGlassPlusIcon } from "phosphor-react-native";
import { follow, type LookStep } from "../board/remote";
import { t } from "../i18n";
import { useTheme } from "../runtime";
import { Button, IconButton, T, font } from "../ui/kit";
import { slate } from "../ui/themes";
import { Chips } from "./bits";

const HEIGHT = 190;
const PACE = 120;

type Props = {
  label?: string; level?: number | null; disabled?: boolean;
  /** true: a model that can be moved and turned; "only": it is only turned. */
  turns?: boolean | "only"; words?: Record<string, string>; zooms?: boolean;
  onStep: (step: LookStep) => void; onHome?: () => void;
};
export default function LookPad({ label, level = null, disabled, turns = false, words = {}, zooms = true, onStep, onHome }: Props) {
  const theme = useTheme();
  const [mode, setMode] = useState<"hand" | "turn">("hand");
  const turn = turns === "only" || (turns === true && mode === "turn");
  const latest = useRef({ onStep, disabled, turn, zooms });
  latest.current = { onStep, disabled, turn, zooms };
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sent = useRef(0);
  const path = useRef(follow());
  const pace = () => {
    if (timer.current) return;
    timer.current = setTimeout(() => {
      timer.current = null;
      sent.current = Date.now();
      latest.current.onStep(path.current.step());
    }, Math.max(0, PACE - (Date.now() - sent.current)));
  };
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const add = (dx: number, dy: number, by: number) => {
    if (latest.current.disabled) return;
    path.current.add(dx, dy, latest.current.zooms ? by : 1, latest.current.turn, Date.now());
    pace();
  };
  const pan = useMemo(() => {
    let last: { x: number; y: number; apart: number; count: number } | null = null;
    const read = (touches: { pageX: number; pageY: number }[]) => {
      const [a, b] = touches;
      if (!a) return null;
      return b ? { x: (a.pageX + b.pageX) / 2, y: (a.pageY + b.pageY) / 2, apart: Math.max(20, Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY)), count: 2 } : { x: a.pageX, y: a.pageY, apart: 1, count: 1 };
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponder: () => true,
      // The list this stands in must not scroll away under the finger.
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
      onPanResponderGrant: (event) => { last = read(event.nativeEvent.touches); },
      onPanResponderMove: (event) => {
        const now = read(event.nativeEvent.touches);
        // A finger more or less: the middle jumps, the picture must not.
        if (now && last && now.count === last.count) add((now.x - last.x) / HEIGHT, (now.y - last.y) / HEIGHT, now.apart / last.apart);
        last = now;
      },
      onPanResponderRelease: () => { last = null; },
      onPanResponderTerminate: () => { last = null; },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <View style={styles.block}>
      {label ? <T style={styles.label}>{level ? `${label} (${level}×)` : label}</T> : null}
      {turns === true ? <Chips options={[["hand", words.hand ?? ""], ["turn", words.turn ?? ""]] as const} value={mode} onPick={setMode} /> : null}
      <View {...pan.panHandlers} accessible accessibilityLabel={label ?? t("lookHint")} style={[styles.pad, { borderColor: theme.brand[200] }, disabled && styles.off]}>
        <ArrowsOutCardinalIcon size={34} color={theme.brand[500]} />
        <T style={styles.hint}>{t(zooms ? "lookHint" : "scrollHint")}</T>
      </View>
      {zooms ? (
        <View style={styles.row}>
          <IconButton label={words.smaller ?? t("pdf.zoomOut")} onPress={() => add(0, 0, 1 / 1.35)}><MagnifyingGlassMinusIcon size={22} weight="bold" color={slate[800]} /></IconButton>
          {onHome ? <Button label={words.whole ?? t("wholeView")} disabled={disabled} onPress={() => { path.current = follow(); onHome(); }} /> : null}
          <IconButton label={words.bigger ?? t("pdf.zoomIn")} onPress={() => add(0, 0, 1.35)}><MagnifyingGlassPlusIcon size={22} weight="bold" color={slate[800]} /></IconButton>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: 8 },
  label: { fontFamily: font.semibold, fontSize: 14, textAlign: "center" },
  pad: { height: HEIGHT, borderRadius: 18, borderWidth: 1, backgroundColor: "#fff", alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 20 },
  off: { opacity: 0.5 },
  hint: { fontSize: 13, color: slate[500], textAlign: "center" },
  row: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 10, direction: "ltr" },
});
