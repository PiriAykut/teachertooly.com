// The web's building blocks (.pf-card, .primary-button, .secondary-button, .tool-input,
// .icon-button) with the same sizes, corners, colours and the Lexend typeface.
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type TextProps, type ViewStyle } from "react-native";
import { currentLanguage } from "../i18n";
import { useTheme } from "../runtime";
import { slate } from "./themes";

export const font = {
  regular: "Lexend_400Regular", medium: "Lexend_500Medium", semibold: "Lexend_600SemiBold",
  bold: "Lexend_700Bold", black: "Lexend_800ExtraBold",
};

export function T({ style, ...props }: TextProps) {
  return <Text {...props} style={[styles.text, style]} />;
}

// Turkish keeps the dot on a capital i; the engine's own upper-casing does not follow the app's language.
const upper = (text: string) => (currentLanguage() === "tr" ? text.replace(/i/g, "İ") : text).toUpperCase();

export function Card({ title, children, style }: { title?: string; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  return (
    <View style={[styles.card, { shadowColor: theme.brand[900] }, style]}>
      {title ? <T style={styles.cardTitle}>{upper(title)}</T> : null}
      {children}
    </View>
  );
}

export function Button({ label, onPress, icon, primary, danger, disabled }: { label: string; onPress: () => void; icon?: ReactNode; primary?: boolean; danger?: boolean; disabled?: boolean }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        primary ? { backgroundColor: pressed ? theme.brand[800] : theme.brand[600] } : [styles.secondary, pressed && { backgroundColor: slate[100] }],
        pressed && { transform: [{ scale: 0.98 }] },
        disabled && (primary ? { backgroundColor: slate[300] } : { opacity: 0.45 }),
      ]}
    >
      {icon}
      <T style={[styles.buttonText, { color: disabled && primary ? slate[600] : primary ? "#fff" : danger ? "#b91c1c" : slate[800] }]}>{label}</T>
    </Pressable>
  );
}

export function IconButton({ label, onPress, children, active }: { label: string; onPress: () => void; children: ReactNode; active?: boolean }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.icon, pressed && { backgroundColor: slate[100] }, active && { backgroundColor: theme.brand[100] }]}
    >
      {children}
    </Pressable>
  );
}

export function Input({ style, ...props }: TextInputProps) {
  const theme = useTheme();
  return <TextInput placeholderTextColor={slate[400]} selectionColor={theme.brand[500]} {...props} style={[styles.input, style]} />;
}

const styles = StyleSheet.create({
  text: { fontFamily: font.regular, color: slate[900], fontSize: 16 },
  card: { backgroundColor: "#fff", borderRadius: 18, padding: 14, gap: 8, elevation: 2, shadowOpacity: 0.12, shadowRadius: 20, shadowOffset: { width: 0, height: 10 } },
  cardTitle: { fontFamily: font.bold, fontSize: 13, letterSpacing: 0.8, color: slate[500] },
  button: { minHeight: 44, borderRadius: 12, paddingHorizontal: 20, paddingVertical: 10, flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center" },
  secondary: { backgroundColor: "#fff", borderWidth: 1, borderColor: slate[200] },
  buttonText: { fontFamily: font.semibold },
  icon: { height: 44, minWidth: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", paddingHorizontal: 10 },
  input: { minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: slate[300], backgroundColor: "#fff", paddingHorizontal: 12, paddingVertical: 8, fontFamily: font.regular, fontSize: 16, color: slate[900] },
});
