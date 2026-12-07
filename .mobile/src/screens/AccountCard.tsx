import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { currentLanguage, t } from "../i18n";
import { account, engine, store, useAccount, useTheme } from "../runtime";
import { Button, Card, T, font } from "../ui/kit";
import { slate } from "../ui/themes";

// The same button as the site's: white, bordered, with the colored G.
function GoogleG() {
  return (
    <Svg width={22} height={22} viewBox="0 0 48 48">
      <Path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <Path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <Path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <Path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </Svg>
  );
}

export default function AccountCard() {
  const user = useAccount();
  const theme = useTheme();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async (work: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (e: any) {
      // The reason is for the developer's log; the teacher is told to try again.
      console.warn("google sign-in", e?.code ?? e?.error ?? e?.message);
      setError(t("googleFailed"));
    } finally {
      setBusy(false);
    }
  };

  const signIn = () =>
    run(async () => {
      if (await account.signIn(currentLanguage())) await engine.refresh(store.get("title") || "Mobil");
    });

  return (
    <Card title={t("account")}>
      {user ? (
        <>
          {user.name ? <T style={styles.name}>{user.name}</T> : null}
          <T style={styles.muted}>{user.email}</T>
          <Button label={t("signOut")} icon={busy ? <ActivityIndicator size="small" color={theme.brand[600]} /> : undefined} disabled={busy} onPress={() => run(() => account.signOut())} />
        </>
      ) : (
        <>
          <T style={styles.muted}>{t("accountLead")}</T>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: busy, busy }}
            disabled={busy}
            onPress={signIn}
            style={({ pressed }) => [styles.google, pressed && { backgroundColor: slate[100], transform: [{ scale: 0.98 }] }, busy && { opacity: 0.7 }]}
          >
            <View style={styles.mark}>{busy ? <ActivityIndicator size="small" color={theme.brand[600]} /> : <GoogleG />}</View>
            <T style={styles.googleText}>{t("googleSignIn")}</T>
          </Pressable>
        </>
      )}
      {error ? <T style={styles.error} accessibilityRole="alert">{error}</T> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  name: { fontFamily: font.semibold },
  mark: { width: 22, height: 22, alignItems: "center", justifyContent: "center" },
  muted: { color: slate[500] },
  google: { minHeight: 56, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12, borderRadius: 14, borderWidth: 1, borderColor: "#e2e8f0", backgroundColor: "#fff", paddingHorizontal: 16 },
  googleText: { fontFamily: font.semibold, fontSize: 17, color: slate[800], flexShrink: 1, textAlign: "center" },
  error: { color: "#b91c1c" },
});
