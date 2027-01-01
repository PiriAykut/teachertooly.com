// Small parts the tool remotes are made of.
import { MinusIcon, PlusIcon } from "phosphor-react-native";
import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { t, type Word } from "../i18n";
import { engine, useTheme } from "../runtime";
import { Button, IconButton, Input, T, font } from "../ui/kit";
import { slate } from "../ui/themes";

export const w = (key: string, values?: Record<string, string | number>) => t(key as Word, values);
export const get = <V extends object>(key: string, start: V): V => ({ ...start, ...engine.get(key) });
export const put = (key: string, value: object) => void engine.publish(key, value);

export const Row = ({ children }: { children: ReactNode }) => <View style={styles.row}>{children}</View>;
export const Big = ({ children }: { children: ReactNode }) => <T style={styles.big} adjustsFontSizeToFit numberOfLines={2}>{children}</T>;

/** `values`: several may be chosen at once; each is then a box ticked or not. */
export function Chips<V extends string | number>({ options, value, values, onPick }: { options: (readonly [V, string])[]; value: V | null; values?: V[]; onPick: (v: V) => void }) {
  const theme = useTheme();
  const on = (id: V) => (values ? values.includes(id) : id === value);
  return (
    <Row>
      {options.map(([id, label]) => (
        <Pressable key={id} accessibilityRole={values ? "checkbox" : "button"} accessibilityState={values ? { checked: on(id) } : { selected: on(id) }} onPress={() => onPick(id)} style={[styles.chip, on(id) && { backgroundColor: theme.brand[100], borderColor: theme.brand[500] }]}>
          <T style={styles.chipText}>{label}</T>
        </Pressable>
      ))}
    </Row>
  );
}

export const numbers = (list: number[]) => list.map((n) => [n, String(n)] as const);

export function Step({ label, onLess, onMore }: { label: string; onLess: () => void; onMore: () => void }) {
  return (
    <View style={styles.step}>
      <IconButton label="−1" onPress={onLess}><MinusIcon size={22} weight="bold" color={slate[800]} /></IconButton>
      <T style={styles.stepText}>{label}</T>
      <IconButton label="+1" onPress={onMore}><PlusIcon size={22} weight="bold" color={slate[800]} /></IconButton>
    </View>
  );
}

/** A list typed on the phone. It follows the board until the teacher starts typing here. */
export function ListEditor({ label, hint, text, action, onSave }: { label: string; hint?: string; text: string; action?: string; onSave: (text: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? text;
  return (
    <View style={styles.block}>
      <T style={styles.label}>{label}</T>
      <Input multiline value={shown} onChangeText={setDraft} autoCorrect={false} style={styles.area} />
      {hint ? <T style={styles.hint}>{hint}</T> : null}
      <Button label={action ?? t("save")} disabled={!shown.trim()} onPress={() => { onSave(shown); setDraft(null); }} />
    </View>
  );
}

/** One line of text. It follows the board until typing starts here; give it a `key` per thing edited. */
export function Field({ label, text, max, onSave }: { label: string; text: string; max: number; onSave: (text: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const save = () => {
    if (draft !== null) onSave(draft);
    setDraft(null);
  };
  return (
    <View style={styles.block}>
      <T style={styles.label}>{label}</T>
      <Input accessibilityLabel={label} value={draft ?? text} maxLength={max} onChangeText={setDraft} onSubmitEditing={save} />
      {draft !== null && draft !== text ? <Button primary label={t("save")} onPress={save} /> : null}
    </View>
  );
}

export const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", alignItems: "center", gap: 8 },
  big: { fontFamily: font.black, fontSize: 48, lineHeight: 62, textAlign: "center" },
  chip: { minHeight: 40, minWidth: 48, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: slate[200], backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  chipText: { fontFamily: font.medium, fontSize: 14 },
  step: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12, backgroundColor: "#fff", borderRadius: 14, direction: "ltr" },
  stepText: { minWidth: 110, textAlign: "center", fontFamily: font.semibold },
  block: { gap: 8 },
  label: { fontFamily: font.semibold, fontSize: 14 },
  center: { textAlign: "center", color: slate[600] },
  hint: { fontSize: 12, color: slate[500] },
  area: { minHeight: 130, textAlignVertical: "top" },
});
