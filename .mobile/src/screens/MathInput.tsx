// Functions of x typed on the phone: the keys write what a phone keyboard hides. The board shows
// the function as it is written in a book, or says what is wrong with it.
import { useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { BackspaceIcon } from "phosphor-react-native";
import { MATH_KEYS, eraseMath, writeMath } from "../board/remote";
import { t } from "../i18n";
import { useTheme } from "../runtime";
import { Button, T, font } from "../ui/kit";
import { slate } from "../ui/themes";

type Props = { label: string; text: string; max: number; lines?: boolean; letters?: boolean; action?: string; onSave: (text: string) => void };
export default function MathInput({ label, text, max, lines = false, letters = false, action, onSave }: Props) {
  const theme = useTheme();
  const [draft, setDraft] = useState<string | null>(null);
  const [forced, setForced] = useState<{ start: number; end: number } | undefined>(undefined);
  const at = useRef<{ start: number; end: number } | null>(null);
  const shown = draft ?? text;
  const change = (made: { text: string; at: number }) => {
    if (made.text.length > max) return;
    setDraft(made.text);
    at.current = { start: made.at, end: made.at };
    setForced(at.current);
  };
  const place = () => {
    const { start, end } = at.current ?? { start: shown.length, end: shown.length };
    return [Math.min(start, shown.length), Math.min(end, shown.length)] as const;
  };
  const save = () => { onSave(shown); setDraft(null); at.current = null; setForced(undefined); };
  const key = (name: string, press: () => void, child = <T style={styles.keyText}>{name}</T>) => (
    <Pressable key={name} accessibilityRole="button" accessibilityLabel={name} onPress={press} style={({ pressed }) => [styles.key, pressed && { backgroundColor: theme.brand[100] }]}>{child}</Pressable>
  );
  return (
    <View style={styles.block}>
      <T style={styles.label}>{label}</T>
      <TextInput
        accessibilityLabel={label} value={shown} maxLength={max} multiline={lines} selection={forced} autoCapitalize="none" autoCorrect={false} spellCheck={false}
        selectionColor={theme.brand[500]} style={[styles.input, lines && styles.area]}
        onChangeText={(next) => { setForced(undefined); setDraft(next); }}
        onSelectionChange={(event) => { at.current = event.nativeEvent.selection; if (forced) setForced(undefined); }}
        onSubmitEditing={lines ? undefined : save}
      />
      {MATH_KEYS.map((row, n) => (
        <ScrollView key={n} horizontal keyboardShouldPersistTaps="always" showsHorizontalScrollIndicator={false} contentContainerStyle={styles.keys}>
          {[...row, ...(letters && n === 1 ? [["a", "a"], ["b", "b"], ["c", "c"]] as const : [])].map(([name, piece]) => key(name, () => change(writeMath(shown, ...place(), piece))))}
          {n === 0 ? key(t("calc.back"), () => change(eraseMath(shown, ...place())), <BackspaceIcon size={20} weight="bold" color={slate[800]} />) : null}
        </ScrollView>
      ))}
      {action || (draft !== null && draft !== text) ? <Button primary label={action ?? t("save")} disabled={!shown.trim()} onPress={save} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: 8 },
  label: { fontFamily: font.semibold, fontSize: 14 },
  input: { minHeight: 46, borderRadius: 12, borderWidth: 1, borderColor: slate[300], backgroundColor: "#fff", paddingHorizontal: 12, paddingVertical: 8, fontFamily: font.medium, fontSize: 18, color: slate[900], textAlign: "left", writingDirection: "ltr" },
  area: { minHeight: 110, textAlignVertical: "top" },
  keys: { gap: 6, direction: "ltr" },
  key: { minWidth: 46, height: 42, paddingHorizontal: 10, borderRadius: 10, borderWidth: 1, borderColor: slate[200], backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  keyText: { fontFamily: font.semibold, fontSize: 15 },
});
