import { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { engine, useTheme } from "../runtime";
import { font } from "../ui/kit";
import { w } from "./bits";

const RingCircle = Animated.createAnimatedComponent(Circle);
const ringLength = 2 * Math.PI * 66;

/** The seconds still to go, in a ring that empties. `clock` is the one `ends` is told by; the
    remote around it draws again as time passes. Give it a `key` per countdown. */
export default function Countdown({ at, ends, clock = engine.serverNow }: { at: number; ends: number; clock?: () => number }) {
  const theme = useTheme();
  const left = Math.max(1, Math.min(Math.ceil((ends - clock()) / 1000), Math.round((ends - at) / 1000)));
  const gone = useRef(new Animated.Value(0)).current;
  const beat = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const rest = Math.max(0, ends - clock());
    gone.setValue(Math.max(0, 1 - rest / (ends - at)));
    // The ring is drawn by the SVG library, which the native driver cannot move.
    const run = Animated.timing(gone, { toValue: 1, duration: rest, easing: Easing.linear, useNativeDriver: false });
    run.start();
    return () => run.stop();
  }, [at, ends]);
  useEffect(() => {
    beat.setValue(1.35);
    const run = Animated.timing(beat, { toValue: 1, duration: 300, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    run.start();
    return () => run.stop();
  }, [left]);
  return (
    <View accessibilityRole="timer" accessibilityLabel={w("names.seconds", { n: left })} style={styles.ring}>
      <Svg width={150} height={150} viewBox="0 0 150 150" style={styles.ringTurn}>
        <Circle cx={75} cy={75} r={66} fill="#fff" stroke={theme.brand[100]} strokeWidth={12} />
        <RingCircle cx={75} cy={75} r={66} fill="none" stroke={theme.brand[600]} strokeWidth={12} strokeDasharray={[ringLength, ringLength]} strokeDashoffset={gone.interpolate({ inputRange: [0, 1], outputRange: [0, ringLength] })} />
      </Svg>
      <Animated.Text style={[styles.ringText, { color: theme.brand[900], transform: [{ scale: beat }] }]}>{left}</Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { alignSelf: "center", width: 150, height: 150, alignItems: "center", justifyContent: "center" },
  ringTurn: { position: "absolute", transform: [{ rotate: "-90deg" }] },
  ringText: { fontFamily: font.black, fontSize: 52, lineHeight: 66 },
});
