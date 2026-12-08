import { useEffect, useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { errorText, t } from "../i18n";
import { systemOf } from "../pair/system";
import { deviceTitle, engine, store, useEngine } from "../runtime";
import { Button, Card, Input, T, font } from "../ui/kit";
import { slate } from "../ui/themes";

export default function DevicesScreen() {
  const { room } = useEngine();
  const [error, setError] = useState("");
  const [name, setName] = useState(deviceTitle);
  const [saving, setSaving] = useState(false);
  // The device whose code this phone is on, or the one managing it.
  const peer = room?.manager ?? room?.host;

  const rename = async () => {
    setSaving(true);
    setError("");
    try {
      store.set("title", name.trim());
      await engine.rename(deviceTitle());
      setName(deviceTitle());
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSaving(false);
    }
  };

  // The device list is kept fresh while this screen is open.
  useEffect(() => {
    const refresh = () => engine.refresh(deviceTitle()).catch((e) => setError(errorText(e)));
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
      {peer ? (
        <Card title={t("connectedTo")}>
          {(
            [
              ["usedCode", peer.code?.replace(/^(\d{4})/, "$1 ")],
              ["deviceName", peer.name],
              ["person", peer.person],
              ["mail", peer.email],
              ["system", systemOf(peer.user_agent)],
              ["ip", peer.ip],
            ] as const
          ).map(([label, value]) => (
            <View key={label} style={styles.row}>
              <T style={styles.small}>{t(label)}</T>
              <T style={styles.value}>{value || t("unknown")}</T>
            </View>
          ))}
        </Card>
      ) : null}
      <Card title={t("ownName")}>
        <Input value={name} onChangeText={setName} maxLength={60} accessibilityLabel={t("ownName")} />
        <Button label={t("save")} disabled={saving || name.trim() === deviceTitle()} onPress={rename} />
      </Card>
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
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 12, gap: 8 },
  device: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: slate[50], borderRadius: 14, padding: 10 },
  dot: { width: 11, height: 11, borderRadius: 6, backgroundColor: slate[300] },
  small: { fontSize: 12, color: slate[500] },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  value: { fontFamily: font.semibold, flexShrink: 1, textAlign: "right" },
});
