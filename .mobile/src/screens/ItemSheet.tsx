import { useState } from "react";
import { KeyboardAvoidingView, Modal, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { newLink, newMedia, newNote, newText, normalizeUrl, noteColors } from "../board/items";
import { classify } from "../share/classify";
import { t, useLanguage } from "../i18n";
import { engine } from "../runtime";
import { Button, Card, Input, T } from "../ui/kit";
import { slate } from "../ui/themes";

export type Editing = { list: "notes" | "texts" | "links" | "media"; key?: string; value?: any };

// Adds or edits a note, a text or a link card; adds a video, music or page window.
export default function ItemSheet({ editing, onClose }: { editing: Editing; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { list, key, value } = editing;
  const { dir } = useLanguage();
  const [text, setText] = useState<string>(value?.text ?? "");
  const [color, setColor] = useState<string>(value?.color ?? noteColors[0]);
  const [url, setUrl] = useState<string>(value?.url ?? "");
  const [title, setTitle] = useState<string>(value?.title ?? "");
  const [error, setError] = useState("");

  const save = () => {
    const n = engine.items(list).length;
    if (list === "media") {
      const found = classify({ text: url.trim(), subject: title });
      const address = "url" in found ? found.url : normalizeUrl(url);
      if (!address) return setError(t("badUrl"));
      const content =
        found.kind === "video" ? { type: "youtube" as const, url: address, video: found.video }
        : found.kind === "music" ? { type: "spotify" as const, url: address, item: found.item }
        : { type: "web" as const, url: address };
      engine.add("media", newMedia(content, title.trim(), engine.items("media")));
      return onClose();
    }
    const address = list === "links" ? normalizeUrl(url) : null;
    if (list === "links" && !address) return setError(t("badUrl"));
    if (list !== "links" && !text.trim()) return;
    const changed = list === "notes" ? { text, color } : list === "texts" ? { text } : { url: address!, title: title.trim() };
    // Editing keeps what was not changed here (place, size), as it is now on the board.
    if (key) engine.publish(key, { ...(engine.get(key) ?? value), ...changed });
    else engine.add(list, list === "notes" ? newNote(text, color, n) : list === "texts" ? newText(text, n) : newLink(address!, title.trim(), n));
    onClose();
  };

  return (
    <Modal transparent visible animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={[styles.shade, { direction: dir }]}>
        <Pressable style={{ flex: 1 }} accessibilityLabel={t("cancel")} onPress={onClose} />
        <View style={{ paddingBottom: insets.bottom }}>
          <Card title={t(list === "notes" ? "note" : list === "texts" ? "text" : list === "media" ? "media" : "link")}>
            {list === "links" || list === "media" ? (
              <>
                <Input value={url} onChangeText={setUrl} autoCapitalize="none" keyboardType="url" placeholder={t("url")} autoFocus />
                <Input value={title} onChangeText={setTitle} maxLength={60} placeholder={t("title")} />
              </>
            ) : (
              <Input value={text} onChangeText={setText} multiline autoFocus placeholder={t("write")} style={[styles.area, list === "notes" && { backgroundColor: color }]} />
            )}
            {list === "notes" ? (
              <View style={styles.row}>
                {noteColors.map((c) => (
                  <Pressable key={c} accessibilityRole="button" accessibilityLabel={c} onPress={() => setColor(c)} style={[styles.swatch, { backgroundColor: c }, c === color && styles.picked]} />
                ))}
              </View>
            ) : null}
            {error ? <T style={{ color: "#b91c1c" }}>{error}</T> : null}
            <View style={styles.row}>
              {key ? <Button danger label={t("remove")} onPress={() => { engine.remove(key); onClose(); }} /> : null}
              <View style={{ flex: 1 }} />
              <Button label={t("cancel")} onPress={onClose} />
              <Button primary label={t(key ? "save" : "add")} onPress={save} />
            </View>
          </Card>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  shade: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(15,23,42,0.35)" },
  area: { minHeight: 140, textAlignVertical: "top" },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 10, alignItems: "center" },
  swatch: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: slate[300] },
  picked: { borderWidth: 3, borderColor: slate[800] },
});
