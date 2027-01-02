// A choice from a long list (a currency, a country): the chosen one, and the list narrowed by typing.
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { CaretDownIcon, CaretUpIcon, MagnifyingGlassIcon } from "phosphor-react-native";
import { matches } from "../board/search";
import { useTheme } from "../runtime";
import { Input, T, font } from "../ui/kit";
import { slate } from "../ui/themes";

type Option = { id: string | number; label: string; find?: string };
// So many are drawn at once; typing brings the others.
const MOST = 30;

export default function SearchPick({ label, value, options, disabled, onPick }: { label: string; value: string | number | null; options: Option[]; disabled?: boolean; onPick: (id: string | number) => void }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const chosen = options.find(({ id }) => id === value);
  const named = options.filter((one) => matches(one.label, query));
  const shown = [...named, ...options.filter((one) => !named.includes(one) && matches(`${one.label} ${one.find ?? ""}`, query))].slice(0, MOST);
  const Caret = open ? CaretUpIcon : CaretDownIcon;
  const close = () => { setOpen(false); setQuery(""); };
  return (
    <View style={styles.block}>
      <T style={styles.label}>{label}</T>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${chosen?.label ?? ""}`} accessibilityState={{ expanded: open, disabled }} disabled={disabled} onPress={() => (open ? close() : setOpen(true))} style={[styles.box, disabled && styles.off]}>
        <T style={styles.chosen} numberOfLines={1}>{chosen?.label ?? "–"}</T>
        <Caret size={18} weight="bold" color={slate[600]} />
      </Pressable>
      {open ? (
        <View style={styles.list}>
          <View style={styles.search}>
            <MagnifyingGlassIcon size={18} weight="bold" color={slate[400]} />
            <Input value={query} onChangeText={setQuery} accessibilityLabel={label} autoFocus autoCorrect={false} autoCapitalize="none" returnKeyType="search" style={styles.input} />
          </View>
          {shown.map((one) => (
            <Pressable key={one.id} accessibilityRole="button" accessibilityState={{ selected: one.id === value }} disabled={disabled} onPress={() => { onPick(one.id); close(); }} style={[styles.row, one.id === value && { backgroundColor: theme.brand[100] }]}>
              <T style={styles.rowText}>{one.label}</T>
            </Pressable>
          ))}
          {!shown.length ? <T style={styles.none}>–</T> : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: 6 },
  label: { fontFamily: font.semibold, fontSize: 14, textAlign: "center" },
  box: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 46, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: slate[200], backgroundColor: "#fff" },
  off: { opacity: 0.5 },
  chosen: { flex: 1, fontFamily: font.medium, fontSize: 15 },
  list: { borderRadius: 14, borderWidth: 1, borderColor: slate[200], backgroundColor: "#fff", padding: 6, gap: 2 },
  search: { flexDirection: "row", alignItems: "center", paddingStart: 8 },
  input: { flex: 1, borderWidth: 0, backgroundColor: "transparent", paddingHorizontal: 8 },
  row: { minHeight: 42, justifyContent: "center", paddingHorizontal: 12, borderRadius: 10 },
  rowText: { fontSize: 15 },
  none: { textAlign: "center", color: slate[500], paddingVertical: 8 },
});
