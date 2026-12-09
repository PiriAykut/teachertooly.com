import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Image, Linking, Pressable, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { currentLanguage, errorText, t } from "../i18n";
import { API_URL, account, deviceTitle, engine, profile, useAccount, useTheme, type Profile } from "../runtime";
import { Button, Card, Input, T, font } from "../ui/kit";
import ProOffer from "./ProOffer";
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

/** `lead` says why to sign in, where that is the reason the card is shown. */
export default function AccountCard({ lead }: { lead?: string }) {
  const user = useAccount();
  const theme = useTheme();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // Which button is working, so only that one shows it.
  const [busy, setBusy] = useState<"" | "password" | "google" | "out" | "delete">("");
  const [error, setError] = useState("");
  const spinner = <ActivityIndicator size="small" color={theme.brand[600]} />;
  const [found, setFound] = useState<Profile | null>(null);
  useEffect(() => {
    setFound(null);
    // Offline: the name and address are still shown.
    if (user?.token) profile().then(setFound).catch(() => {});
  }, [user?.token]);

  const run = async (kind: "password" | "google" | "out" | "delete", work: () => Promise<unknown>) => {
    setBusy(kind);
    setError("");
    try {
      await work();
    } catch (e: any) {
      // The reason is for the developer's log; the teacher is told what to do.
      console.warn("sign-in", e?.code ?? e?.error ?? e?.message);
      setError(kind === "google" ? t("googleFailed") : errorText(e));
    } finally {
      setBusy("");
    }
  };

  // The account's board may be waiting; not reaching it does not undo signing in.
  const joinAccount = () => engine.refresh(deviceTitle()).catch(() => {});

  const signInWithPassword = () =>
    run("password", async () => {
      await account.signInWithPassword(email, password);
      setPassword("");
      await joinAccount();
    });
  const signInWithGoogle = () =>
    run("google", async () => {
      if (await account.signIn(currentLanguage())) await joinAccount();
    });
  // A shared phone: signing out also leaves the board. Ending the session unpairs on the site.
  const signOut = () =>
    run("out", async () => {
      await account.signOut();
      engine.drop();
    });
  const deleteAccount = () =>
    Alert.alert(t("deleteAccount"), t("deleteConfirm"), [
      { text: t("cancel"), style: "cancel" },
      {
        text: t("deleteAccount"),
        style: "destructive",
        onPress: () =>
          run("delete", async () => {
            await account.remove();
            engine.drop();
          }),
      },
    ]);

  return (
    <Card title={t("account")}>
      {user ? (
        <>
          {found?.avatar ? <Image source={{ uri: `${API_URL}${found.avatar}` }} style={styles.avatar} accessibilityIgnoresInvertColors /> : null}
          {user.name ? <T style={styles.name}>{user.name}</T> : null}
          <T style={styles.muted}>{user.email}</T>
          {found?.plan === "pro" ? (
            <T style={styles.name}>{`TeacherTooly Pro${found.pro_until ? ` · ${new Date(found.pro_until).toLocaleDateString(currentLanguage())}` : ""}`}</T>
          ) : found?.full === false ? <T style={styles.muted}>{t("freePlan")}</T> : null}
          {/* Where the paid plan is in force and this account has none, Play may sell it. */}
          {found?.full === false ? <ProOffer onProfile={setFound} /> : null}
          <Button label={t("signOut")} icon={busy === "out" ? spinner : undefined} disabled={!!busy} onPress={signOut} />
          <Pressable accessibilityRole="button" disabled={!!busy} onPress={deleteAccount} style={styles.delete}>
            {busy === "delete" ? spinner : <T style={styles.error}>{t("deleteAccount")}</T>}
          </Pressable>
        </>
      ) : (
        <>
          <T style={styles.muted}>{lead ?? t("accountLead")}</T>
          <Input value={email} onChangeText={setEmail} placeholder={t("email")} accessibilityLabel={t("email")} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" />
          <Input value={password} onChangeText={setPassword} placeholder={t("password")} accessibilityLabel={t("password")} secureTextEntry autoCapitalize="none" autoComplete="current-password" />
          <Button
            primary
            label={t("signIn")}
            icon={busy === "password" ? <ActivityIndicator size="small" color="#fff" /> : undefined}
            disabled={!!busy || !email.trim() || !password}
            onPress={signInWithPassword}
          />
          {/* Making an account, and a forgotten password, are done on the site. */}
          <Button label={t("register")} disabled={!!busy} onPress={() => Linking.openURL(`${API_URL}/register`).catch(() => {})} />
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !!busy, busy: busy === "google" }}
            disabled={!!busy}
            onPress={signInWithGoogle}
            style={({ pressed }) => [styles.google, pressed && { backgroundColor: slate[100], transform: [{ scale: 0.98 }] }, !!busy && { opacity: 0.7 }]}
          >
            <View style={styles.mark}>{busy === "google" ? spinner : <GoogleG />}</View>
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
  avatar: { width: 72, height: 72, borderRadius: 36 },
  mark: { width: 22, height: 22, alignItems: "center", justifyContent: "center" },
  muted: { color: slate[500] },
  google: { minHeight: 56, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12, borderRadius: 14, borderWidth: 1, borderColor: "#e2e8f0", backgroundColor: "#fff", paddingHorizontal: 16 },
  googleText: { fontFamily: font.semibold, fontSize: 17, color: slate[800], flexShrink: 1, textAlign: "center" },
  error: { color: "#b91c1c" },
  delete: { minHeight: 44, alignItems: "center", justifyContent: "center" },
});
