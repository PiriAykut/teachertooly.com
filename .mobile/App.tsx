import { Lexend_400Regular, Lexend_500Medium, Lexend_600SemiBold, Lexend_700Bold, Lexend_800ExtraBold, useFonts } from "@expo-google-fonts/lexend";
import * as Linking from "expo-linking";
import { StatusBar } from "expo-status-bar";
import { DevicesIcon, GearSixIcon, ShareNetworkIcon, SquaresFourIcon } from "phosphor-react-native";
import { useCallback, useEffect, useState } from "react";
import { AppState, Image, StyleSheet, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { t, useLanguage } from "./src/i18n";
import { parseCode } from "./src/pair/code";
import { account, aquariumDays, attendanceDays, deviceTitle, engine, useEngine, useTheme } from "./src/runtime";
import BoardScreen from "./src/screens/BoardScreen";
import ConnectScreen from "./src/screens/ConnectScreen";
import DevicesScreen from "./src/screens/DevicesScreen";
import Preferences from "./src/screens/Preferences";
import SharedScreen from "./src/screens/SharedScreen";
import { useShareInbox } from "./src/share/inbox";
import { IconButton, T, font } from "./src/ui/kit";
import { slate } from "./src/ui/themes";

export default function App() {
  const [loaded, fontError] = useFonts({ Lexend_400Regular, Lexend_500Medium, Lexend_600SemiBold, Lexend_700Bold, Lexend_800ExtraBold });
  const { room } = useEngine();
  const theme = useTheme();
  const { lang, dir } = useLanguage();
  const url = Linking.useLinkingURL();
  // The board works before pairing too; a fresh install starts on the pairing screen.
  const [tab, setTab] = useState<"board" | "shared" | "devices" | "settings">(() => (engine.state().room ? "board" : "devices"));
  // Something shared to the app shows at once what happens to it.
  useShareInbox(useCallback(() => setTab("shared"), []));

  // Syncing runs while the app is in front; coming back reads what changed meanwhile.
  useEffect(() => {
    // Signed in, the phone joins the account's board by itself, and learns when its session
    // was ended elsewhere. Offline changes nothing.
    const joinAccount = () => {
      if (account.get() && AppState.currentState === "active") engine.refresh(deviceTitle()).catch(() => {});
    };
    const check = setInterval(joinAccount, 15000);
    const begin = () => {
      engine.start();
      joinAccount();
      // What could not be saved to the account earlier goes now.
      attendanceDays.flush();
      aquariumDays.flush();
    };
    begin();
    const watch = AppState.addEventListener("change", (state) => (state === "active" ? begin() : engine.stop()));
    return () => {
      clearInterval(check);
      watch.remove();
      engine.stop();
    };
  }, []);
  // Joining shows the board; losing or leaving the pairing shows how to pair again.
  useEffect(() => setTab((now) => (now === "shared" || now === "settings" ? now : room ? "board" : "devices")), [room?.id]);
  useEffect(() => {
    if (url && parseCode(url)) setTab("devices");
  }, [url]);

  // Without its font the app still works: never a blank screen.
  if (!loaded && !fontError) return null;
  return (
    <SafeAreaProvider>
      <SafeAreaView style={[styles.screen, { direction: dir }]}>
        <StatusBar style="dark" />
        <View style={styles.header}>
          <Image source={require("./assets/icon.png")} style={styles.logo} />
          <T style={styles.title} numberOfLines={1}>TeacherTooly</T>
          <View style={styles.icons}>
            <IconButton label={t("board")} active={tab === "board"} onPress={() => setTab("board")}>
              <SquaresFourIcon size={24} weight="duotone" color={theme.brand[700]} />
            </IconButton>
            <IconButton label={t("shared")} active={tab === "shared"} onPress={() => setTab("shared")}>
              <ShareNetworkIcon size={24} weight="duotone" color={theme.brand[700]} />
            </IconButton>
            <IconButton label={t("devices")} active={tab === "devices"} onPress={() => setTab("devices")}>
              <DevicesIcon size={24} weight="duotone" color={theme.brand[700]} />
            </IconButton>
            <IconButton label={t("settings")} active={tab === "settings"} onPress={() => setTab("settings")}>
              <GearSixIcon size={24} weight="duotone" color={theme.brand[700]} />
            </IconButton>
          </View>
        </View>
        <View key={lang} style={{ flex: 1 }}>
          {tab === "board" ? <BoardScreen /> : tab === "shared" ? <SharedScreen /> : tab === "settings" ? <Preferences /> : room ? <DevicesScreen /> : <ConnectScreen />}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: slate[50] },
  header: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 2, backgroundColor: "#fff" },
  logo: { width: 28, height: 28, borderRadius: 8 },
  title: { flex: 1, fontFamily: font.bold },
  icons: { flexDirection: "row" },
});
