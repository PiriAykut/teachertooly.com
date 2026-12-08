// Moves, resizes and turns one thing on the board. The sheet stays low, so the list
// behind stays in view.
import { ArrowClockwiseIcon, ArrowDownIcon, ArrowLeftIcon, ArrowRightIcon, ArrowUpIcon, MinusIcon, PlusIcon } from "phosphor-react-native";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { move, resizable, resize, turn } from "../board/geometry";
import { t, type Word } from "../i18n";
import { engine, useEngine } from "../runtime";
import { Button, Card, IconButton } from "../ui/kit";
import { slate } from "../ui/themes";

export default function PlaceSheet({ itemKey, onClose }: { itemKey: string; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  useEngine();
  const list = itemKey.split(":")[0];
  // Removed on the board meanwhile: there is nothing left to place.
  const change = (next: (now: any) => object) => {
    const now = engine.get(itemKey);
    if (now) engine.publish(itemKey, next(now));
  };
  const button = (label: string, Icon: typeof PlusIcon, onPress: () => void) => (
    <IconButton label={label} onPress={onPress}><Icon size={26} weight="bold" color={slate[800]} /></IconButton>
  );
  return (
    <Modal transparent visible animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={styles.shade}>
        <Pressable style={{ flex: 1 }} accessibilityLabel={t("close")} onPress={onClose} />
        <View style={{ paddingBottom: insets.bottom }}>
          <Card title={t("place")}>
            {engine.get(itemKey) ? (
              <View style={styles.row}>
                {button("←", ArrowLeftIcon, () => change((v) => move(v, -1, 0)))}
                {button("↑", ArrowUpIcon, () => change((v) => move(v, 0, -1)))}
                {button("↓", ArrowDownIcon, () => change((v) => move(v, 0, 1)))}
                {button("→", ArrowRightIcon, () => change((v) => move(v, 1, 0)))}
                {resizable(list) ? (
                  <>
                    <View style={styles.gap} />
                    {button(t("pdf.zoomOut" as Word), MinusIcon, () => change((v) => resize(v, list, -1)))}
                    {button(t("pdf.zoomIn" as Word), PlusIcon, () => change((v) => resize(v, list, 1)))}
                  </>
                ) : null}
                {list === "shapes" ? button("↻", ArrowClockwiseIcon, () => change(turn)) : null}
              </View>
            ) : null}
            <Button label={t("close")} onPress={onClose} />
          </Card>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  shade: { flex: 1, justifyContent: "flex-end" },
  row: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", alignItems: "center", direction: "ltr" },
  gap: { width: 12 },
});
