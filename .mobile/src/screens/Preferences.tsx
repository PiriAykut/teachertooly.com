import { Pressable, StyleSheet, View } from "react-native";
import { languages, setLanguage, t, useLanguage, type Word } from "../i18n";
import { setTheme, useTheme } from "../runtime";
import { Button, Card } from "../ui/kit";
import { slate, themes } from "../ui/themes";
import AccountCard from "./AccountCard";

// Colour theme and language; both stay on this phone.
export default function Preferences() {
  const theme = useTheme();
  const { picked } = useLanguage();
  return (
    <>
      <AccountCard />
      <Card title={t("theme")}>
        <View style={styles.row}>
          {themes.map((item) => (
            <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={t(`theme.${item.id}` as Word)} onPress={() => setTheme(item.id)} style={[styles.swatch, { backgroundColor: item.main }, item.id === theme.id && styles.picked]} />
          ))}
        </View>
      </Card>
      <Card title={t("language")}>
        <View style={styles.row}>
          <Button label={t("auto")} primary={!picked} onPress={() => setLanguage(null)} />
          {languages.map(({ id, label }) => (
            <Button key={id} label={label} primary={picked === id} onPress={() => setLanguage(id)} />
          ))}
        </View>
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  swatch: { width: 34, height: 34, borderRadius: 17 },
  picked: { borderWidth: 3, borderColor: slate[300] },
});
