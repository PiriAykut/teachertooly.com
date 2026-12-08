import { CameraView, useCameraPermissions } from "expo-camera";
import * as Linking from "expo-linking";
import { DevicesIcon, QrCodeIcon } from "phosphor-react-native";
import { useEffect, useRef, useState } from "react";
import { Modal, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { errorText, t, useLanguage } from "../i18n";
import { parseCode } from "../pair/code";
import { API_URL, deviceTitle, engine, store, useAccount, useTheme } from "../runtime";
import { Button, Card, Input, T, font } from "../ui/kit";
import { slate } from "../ui/themes";
import AccountCard from "./AccountCard";
import Preferences from "./Preferences";

// A link stays "the app's link" after it was used: without this, leaving would join again.
let usedLink: string | null = null;

export default function ConnectScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const user = useAccount();
  const { dir } = useLanguage();
  const [code, setCode] = useState("");
  const [title, setTitle] = useState(() => store.get("title") ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [permission, ask] = useCameraPermissions();
  const scanned = useRef(false);
  const url = Linking.useLinkingURL();

  // A scanned or linked code waiting to be joined (for signing in, when need be).
  const [pending, setPending] = useState<string | null>(null);
  useEffect(() => {
    const found = url && url !== usedLink && parseCode(url);
    if (!found) return;
    usedLink = url;
    setCode(found);
    setPending(found);
  }, [url]);

  const join = async (value: string) => {
    setBusy(true);
    setError("");
    try {
      store.set("title", title.trim());
      await engine.join(value, deviceTitle());
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!pending || !user) return;
    setPending(null);
    join(pending);
  }, [pending, user]);

  const openScanner = async () => {
    setError("");
    if (!permission?.granted && !(await ask()).granted) return setError(t("camera"));
    scanned.current = false;
    setScanning(true);
  };

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <View style={styles.head}>
        <DevicesIcon size={44} weight="duotone" color={theme.brand[600]} />
        <View style={{ flex: 1 }}>
          <T style={styles.h1}>{t("pairTitle")}</T>
          <T style={{ color: slate[500] }}>{t("pairLead")}</T>
        </View>
      </View>
      {!user ? <AccountCard lead={t("login_required")} /> : (
      <Card title={t("join")}>
        <Button primary label={t("scan")} disabled={busy || !API_URL} onPress={openScanner} icon={<QrCodeIcon size={22} color="#fff" weight="duotone" />} />
        <T style={styles.label}>{t("code")}</T>
        <Input
          value={code.replace(/^(\d{4})(?=\d)/, "$1 ")}
          onChangeText={(v) => setCode(v.replace(/\D/g, "").slice(0, 8))}
          keyboardType="number-pad"
          placeholder="0000 0000"
          accessibilityLabel={t("code")}
          style={styles.code}
        />
        <T style={styles.label}>{t("name")}</T>
        <Input value={title} onChangeText={setTitle} maxLength={60} placeholder={t("namePlaceholder")} accessibilityLabel={t("name")} />
        <Button label={t("join")} disabled={busy || code.length !== 8 || !API_URL} onPress={() => join(code)} />
        {error || !API_URL ? <T style={styles.error} accessibilityRole="alert">{error || t("noApi")}</T> : null}
      </Card>
      )}

      <Preferences account={!!user} />

      <Modal visible={scanning} animationType="slide" onRequestClose={() => setScanning(false)} statusBarTranslucent navigationBarTranslucent>
        <View style={[styles.scanner, { direction: dir, paddingTop: insets.top, paddingBottom: insets.bottom }]}>
          <CameraView
            style={{ flex: 1 }}
            barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
            onBarcodeScanned={({ data }) => {
              if (scanned.current) return;
              scanned.current = true;
              setScanning(false);
              const found = parseCode(data);
              if (!found) return setError(t("notQr"));
              setCode(found);
              setPending(found);
            }}
          />
          <View style={{ padding: 20 }}>
            <Button label={t("close")} onPress={() => setScanning(false)} />
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 12, gap: 8 },
  head: { flexDirection: "row", alignItems: "center", gap: 14 },
  h1: { fontFamily: font.black, fontSize: 28 },
  label: { fontFamily: font.semibold, fontSize: 14, color: slate[600] },
  code: { textAlign: "center", fontFamily: font.bold, fontSize: 28, letterSpacing: 5 },
  error: { color: "#b91c1c" },
  scanner: { flex: 1, backgroundColor: "#000" },
});
