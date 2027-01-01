// Chooses which of the paired screens is heard. The phone itself makes no sound, so it only
// points at one; nothing shows while there is a single screen.
import { CheckIcon, DeviceMobileIcon, MonitorIcon, SpeakerHighIcon } from "phosphor-react-native";
import { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { sound } from "../board/remote";
import { t } from "../i18n";
import { deviceTitle, engine, useEngine, useTheme } from "../runtime";
import { Button, Card, IconButton, T } from "../ui/kit";
import { slate } from "../ui/themes";

export default function SoundOutput() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { room, paused } = useEngine();
  const [open, setOpen] = useState(false);
  // Who is there is only known when it is asked.
  useEffect(() => { engine.refresh(deviceTitle()).catch(() => {}); }, [open]);
  const away = (id: number) => engine.get(`sound:away-${id}`) === true;
  const devices = room && !paused ? sound.devices(room.devices, away) : [];
  if (devices.length < 2) return null;
  const target = sound.pick(room!.devices, engine.get("sound:out")?.device, away);
  return (
    <>
      <IconButton label={t("soundOut")} onPress={() => setOpen(true)}>
        <SpeakerHighIcon size={22} weight="duotone" color={theme.brand[700]} />
      </IconButton>
      {open ? (
        <Modal transparent visible animationType="slide" onRequestClose={() => setOpen(false)} statusBarTranslucent navigationBarTranslucent>
          <View style={styles.shade}>
            <Pressable style={{ flex: 1 }} accessibilityLabel={t("close")} onPress={() => setOpen(false)} />
            <View style={{ paddingBottom: insets.bottom }}>
              <Card title={t("soundOut")}>
                <ScrollView style={{ maxHeight: 320 }}>
                  {devices.map((one) => {
                    const Icon = one.kind === "phone" ? DeviceMobileIcon : MonitorIcon;
                    const on = one.id === target;
                    return (
                      <Pressable key={one.id} accessibilityRole="radio" accessibilityState={{ checked: on }} style={[styles.row, on && { backgroundColor: theme.brand[100] }]}
                        onPress={() => { engine.publish("sound:out", { device: one.id }); setOpen(false); }}>
                        <Icon size={22} weight="duotone" color={on ? theme.brand[700] : slate[500]} />
                        <T numberOfLines={1} style={styles.name}>{sound.name(one) || t("unnamed")}</T>
                        {on ? <CheckIcon size={18} weight="bold" color={theme.brand[700]} /> : null}
                      </Pressable>
                    );
                  })}
                </ScrollView>
                <Button label={t("close")} onPress={() => setOpen(false)} />
              </Card>
            </View>
          </View>
        </Modal>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  shade: { flex: 1, justifyContent: "flex-end" },
  row: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48, paddingHorizontal: 12, borderRadius: 12 },
  name: { flex: 1 },
});
