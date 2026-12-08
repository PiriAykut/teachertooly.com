import { useCallback, useEffect, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { currentLanguage, errorText, t } from "../i18n";
import { systemOf } from "../pair/system";
import { sessions, useAccount, type Session } from "../runtime";
import { Button, Card, T, font } from "../ui/kit";
import { slate } from "../ui/themes";

// Where the account is signed in. Ending a session here signs that device out.
export default function SessionsCard() {
  const user = useAccount();
  const [list, setList] = useState<Session[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    sessions.list().then((found) => {
      setList(found);
      setError("");
    }, (e) => setError(errorText(e)));
  }, []);
  useEffect(() => {
    if (!user) return setList(null);
    load();
    const timer = setInterval(load, 15000);
    return () => clearInterval(timer);
  }, [user?.token, load]);
  // Nothing to show until the site has answered.
  if (!user || !list) return null;

  // The app says so in its user agent; a browser says what it is.
  const system = (row: Session) =>
    [systemOf(row.user_agent) || row.platform, row.user_agent?.startsWith("TeacherTooly") && t("mobileApp")].filter(Boolean).join(" · ") || t("unknown");
  const when = (iso: string | null) => {
    try {
      return iso ? new Date(iso).toLocaleString(currentLanguage(), { dateStyle: "medium", timeStyle: "short" }) : "";
    } catch {
      return "";
    }
  };
  const end = (row: Session) =>
    Alert.alert(t("endSession"), row.name || system(row), [
      { text: t("cancel"), style: "cancel" },
      { text: t("endSession"), style: "destructive", onPress: () => sessions.end(row.id).then(setList, (e) => setError(errorText(e))) },
    ]);

  return (
    <Card title={t("sessions")}>
      <T style={styles.small}>{t("sessionsLead")}</T>
      {list.map((row) => (
        <View key={row.id} style={styles.session}>
          <View style={styles.head}>
            <T style={styles.name}>{row.name || system(row)}</T>
            {row.current ? (
              <View style={styles.badge}>
                <T style={styles.badgeText}>{t("thisDevice")}</T>
              </View>
            ) : null}
          </View>
          <T style={styles.small}>{[row.name && system(row), row.ip, when(row.last_used)].filter(Boolean).join(" · ")}</T>
          {row.current ? null : <Button danger label={t("endSession")} onPress={() => end(row)} />}
        </View>
      ))}
      {error ? <T style={styles.error} accessibilityRole="alert">{error}</T> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  session: { backgroundColor: slate[50], borderRadius: 14, padding: 10, gap: 6 },
  head: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  name: { fontFamily: font.bold, flexShrink: 1 },
  badge: { backgroundColor: "#2563eb", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2 },
  badgeText: { color: "#fff", fontSize: 12, fontFamily: font.bold },
  small: { fontSize: 12, color: slate[500] },
  error: { color: "#b91c1c" },
});
