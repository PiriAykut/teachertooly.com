import { useEffect, useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { errorText, t } from "../i18n";
import { engine, store, useEngine } from "../runtime";
import { Button, Card, T, font } from "../ui/kit";
import { slate } from "../ui/themes";
import Preferences from "./Preferences";

export default function DevicesScreen() {
  const { room } = useEngine();
  const [error, setError] = useState("");

  // The device list is kept fresh while this screen is open.
  useEffect(() => {
    const refresh = () => engine.refresh(store.get("title") || "Mobil").catch((e) => setError(errorText(e)));
    refresh();
    const timer = setInterval(refresh, 5000);
    return () => clearInterval(timer);
  }, []);

  const leave = () =>
    Alert.alert(t("leave"), undefined, [
      { text: t("cancel"), style: "cancel" },
      { text: t("leave"), style: "destructive", onPress: () => engine.leave().catch((e) => setError(errorText(e))) },
    ]);

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Card title={t("devices")}>
        {room?.devices.map((d) => (
          <View key={d.id} style={styles.device}>
            <View style={[styles.dot, (d.online || d.id === room.me) && { backgroundColor: "#16a34a" }]} />
            <View style={{ flex: 1 }}>
              <T style={{ fontFamily: font.bold }}>{d.title || t("unnamed")}</T>
              <T style={styles.small}>{[d.is_owner && t("owner"), d.id === room.me ? t("me") : t(d.online ? "online" : "offline")].filter(Boolean).join(" · ")}</T>
            </View>
          </View>
        ))}
        <Button danger label={t("leave")} onPress={leave} />
        {error ? <T style={{ color: "#b91c1c" }}>{error}</T> : null}
      </Card>
      <Preferences />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 12, gap: 8 },
  device: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: slate[50], borderRadius: 14, padding: 10 },
  dot: { width: 11, height: 11, borderRadius: 6, backgroundColor: slate[300] },
  small: { fontSize: 12, color: slate[500] },
});
