import { Linking, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { languages, setLanguage, t, useLanguage, type Word } from "../i18n";
import { setTheme, useTheme } from "../runtime";
import { Button, Card, T } from "../ui/kit";
import { slate, themes } from "../ui/themes";
import AccountCard from "./AccountCard";
import SessionsCard from "./SessionsCard";

const CONTACT_EMAIL = "info@teachertooly.com";

// The settings screen: the account, colour theme, language and contact.
export default function Preferences() {
  const theme = useTheme();
  const { picked } = useLanguage();
  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <AccountCard />
      <SessionsCard />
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
      <Card title={t("contact")}>
        <Pressable accessibilityRole="link" onPress={() => Linking.openURL(`mailto:${CONTACT_EMAIL}`).catch(() => {})}>
          <T style={{ color: theme.brand[700], textDecorationLine: "underline" }}>{CONTACT_EMAIL}</T>
        </Pressable>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 12, gap: 8 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  swatch: { width: 34, height: 34, borderRadius: 17 },
  picked: { borderWidth: 3, borderColor: slate[300] },
});
