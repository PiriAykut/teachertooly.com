import { useEffect, useMemo, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";
import Svg, { Circle, G, Path, Text as SvgText } from "react-native-svg";
import { reelOf, wheelOf } from "../board/remote";
import { engine, useTheme } from "../runtime";
import { T, font } from "../ui/kit";
import { slate } from "../ui/themes";
import Countdown from "./Countdown";

type Stage = { names: string[]; prize: number; running: boolean; winner: string | null; at: number; ends: number };

const size = 280;
const row = 60;
const slowing = (x: number) => 1 - (1 - x) ** 2;

/** From 0 to 1 in one single run that slows down evenly, as on the board; it starts where the board already is. */
function useRun({ running, at, ends }: Stage) {
  const value = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!running) {
      value.setValue(1);
      return undefined;
    }
    const gone = Math.max(0, Math.min(0.999, (engine.serverNow() - at) / (ends - at)));
    const from = slowing(gone);
    value.setValue(from);
    const run = Animated.timing(value, {
      toValue: 1, duration: (1 - gone) * (ends - at), useNativeDriver: true,
      easing: (x) => (slowing(gone + (1 - gone) * x) - from) / (1 - from),
    });
    run.start();
    return () => run.stop();
  }, [running, at, ends]);
  return value;
}

/** The names on a wheel; the one at the pointer, on the right, is picked. */
export function NameWheel(stage: Stage) {
  const theme = useTheme();
  const { names, prize, running, at, ends } = stage;
  const run = useRun(stage);
  const list = names.join("\n");
  const seconds = Math.round((ends - at) / 1000);
  const { slices, rest, turns } = useMemo(() => wheelOf(list.split("\n"), prize, seconds, at), [list, prize, seconds, at]);
  // Drawn once per draw: the remote around it draws again as the time passes.
  const wheel = useMemo(() => {
    const palette = [[theme.main, "#fff"], [theme.accent, theme.ink], [theme.dark, "#fff"], [theme.brand[100], theme.dark], [slate[500], "#fff"]];
    return (
      <Svg width={size} height={size} viewBox="-104 -104 208 208">
        {slices.map(({ path, turn, text, size: fontSize, color }, i) => (
          <G key={i} rotation={turn} origin="0, 0">
            {path ? <Path d={path} fill={palette[color][0]} stroke="#fff" strokeWidth={0.8} /> : <Circle r={100} fill={palette[color][0]} />}
            <SvgText x={83} y={fontSize * 0.35} textAnchor="end" fontFamily={font.semibold} fontSize={fontSize} fill={palette[color][1]}>{text}</SvgText>
          </G>
        ))}
        <Circle r={101} fill="none" stroke={theme.dark} strokeWidth={3} />
      </Svg>
    );
  }, [slices, theme]);
  return (
    <View style={styles.wheel}>
      <Animated.View style={{ transform: [{ rotate: run.interpolate({ inputRange: [0, 1], outputRange: ["0deg", `${turns * 360 + rest}deg`] }) }] }}>{wheel}</Animated.View>
      <Svg width={36} height={27} viewBox="0 0 40 30" style={styles.pointer}><Path d="M2 15 24 3a14 14 0 1 1 0 24Z" fill="#dc2626" stroke="#fff" strokeWidth={2} /></Svg>
      {running ? <View style={styles.middle}><Countdown key={at} at={at} ends={ends} /></View> : null}
    </View>
  );
}

/** Names running past one after the other, for a class of any size. */
export function NameReel(stage: Stage) {
  const theme = useTheme();
  const { names, prize, running, winner, at, ends } = stage;
  const run = useRun(stage);
  const list = names.join("\n");
  const items = useMemo(() => reelOf(list.split("\n"), prize, Math.round((ends - at) / 1000)), [list, prize, at, ends]);
  const shown = running ? items : winner ? items.slice(-3) : [names[0] ?? "", "?", names[1] ?? ""];
  return (
    <View style={styles.stack}>
      {running ? <Countdown key={at} at={at} ends={ends} /> : null}
      <View style={[styles.reel, { backgroundColor: theme.brand[100] }]}>
        <View style={[styles.band, winner && !running ? { backgroundColor: theme.accent } : null]} />
        <Animated.View style={running ? { transform: [{ translateY: run.interpolate({ inputRange: [0, 1], outputRange: [0, -(items.length - 3) * row] }) }] } : null}>
          {shown.map((name, i) => (
            <T key={i} numberOfLines={1} style={[styles.name, { color: theme.brand[900], fontSize: Math.min(30, 480 / Math.max(4, name.length)) }, !running && (i === 1 ? winner && { color: theme.ink } : styles.dim)]}>{name}</T>
          ))}
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 14 },
  wheel: { alignSelf: "center", width: size, height: size, direction: "ltr" },
  pointer: { position: "absolute", right: -6, top: size / 2 - 13.5 },
  middle: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center", transform: [{ scale: 0.64 }] },
  reel: { height: row * 3, borderRadius: 20, overflow: "hidden" },
  band: { position: "absolute", left: 0, right: 0, top: row, height: row, borderRadius: 14, backgroundColor: "#fff" },
  name: { height: row, lineHeight: row, paddingHorizontal: 12, textAlign: "center", fontFamily: font.bold },
  dim: { opacity: 0.3 },
});
