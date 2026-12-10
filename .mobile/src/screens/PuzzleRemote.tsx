// The jigsaw puzzle from the phone: pick one of the ready pictures (or a random one), or send
// the phone's own, from its gallery or camera, cropped if wanted; then start, give jokers,
// reset and finish. The board does the rest.
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { CameraIcon, ImagesIcon, LightbulbIcon, ShuffleIcon, GhostIcon } from "phosphor-react-native";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Image, Pressable, StyleSheet, View } from "react-native";
import { jokersLeft, levelOf, levels, middle, newGame, resultOf, spendJoker, type Joker, type Puzzle } from "../board/puzzle";
import { puzzlePictures } from "../board/puzzlePictures";
import { currentLanguage, t } from "../i18n";
import { API_URL, engine, useTheme } from "../runtime";
import { Button, T, font } from "../ui/kit";
import { slate } from "../ui/themes";
import { Big, Chips, Row, put, styles as bits, w } from "./bits";

const categories = ["all", "space", "nature", "animals", "art", "science", "history"];
const thumb = (id: string) => ({ uri: `${API_URL.replace(/\/+$/, "")}/puzzles/thumbs/${id}.jpg` });
const nameOf = (picture: (typeof puzzlePictures)[number]) => (currentLanguage() === "tr" ? picture.tr : picture.en);
// A shared value holds about 1.4 million characters; the picture stays well under it.
const LIMIT = 900000;

/** The chosen photo made small enough to travel to the board, as the web does it. */
async function prepare(uri: string, width: number, height: number) {
  const cut = middle(width, height);
  let longest = Math.min(1280, Math.max(cut.width, cut.height));
  let quality = 0.85;
  for (;;) {
    const size = cut.width >= cut.height ? { width: longest } : { height: longest };
    const image = await ImageManipulator.manipulate(uri).crop(cut).resize(size).renderAsync();
    const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: quality, base64: true });
    const src = `data:image/jpeg;base64,${saved.base64}`;
    if (src.length <= LIMIT) return { key: `${Date.now().toString(36)}-${src.length.toString(36)}`, src, w: saved.width, h: saved.height };
    if (quality > 0.55) quality -= 0.1;
    else longest = Math.round(longest * 0.8);
  }
}

const clock = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

export function PuzzleRemote() {
  const theme = useTheme();
  const value: Puzzle = { pic: null, level: "easy", game: null, result: null, ...engine.get("tool:puzzle") };
  const set = (more: Partial<Puzzle>) => put("tool:puzzle", { ...value, ...more });
  const { pic, level, game, result } = value;
  const own = engine.get("tool:puzzlepic")?.own;
  const [category, setCategory] = useState("all");
  const [crop, setCrop] = useState(true);
  const [busy, setBusy] = useState(false);

  // Joker countdowns and the clock move while a game runs.
  const [, setTick] = useState(0);
  const running = !!game;
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setTick((n) => n + 1), 500);
    return () => clearInterval(id);
  }, [running]);
  const now = engine.serverNow();

  const send = async (camera: boolean) => {
    try {
      if (camera && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return;
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], allowsEditing: crop, quality: 1 };
      const chosen = camera ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
      const asset = chosen.assets?.[0];
      if (chosen.canceled || !asset) return;
      setBusy(true);
      const ready = await prepare(asset.uri, asset.width, asset.height);
      put("tool:puzzlepic", { own: ready });
      // The picture goes first; the board starts showing it once it has it.
      put("tool:puzzle", { pic: { kind: "own", key: ready.key }, level, game: null, result: null });
    } catch {
      Alert.alert(w("pz.badPicture"));
    } finally {
      setBusy(false);
    }
  };

  const shown = category === "all" ? puzzlePictures : puzzlePictures.filter((item) => item.cat === category);
  const random = () => {
    const others = shown.filter((item) => !(pic?.kind === "stock" && pic.id === item.id));
    set({ pic: { kind: "stock", id: others[Math.floor(Math.random() * others.length)].id } });
  };
  const chosen = pic?.kind === "stock" ? puzzlePictures.find((item) => item.id === pic.id) : null;
  const preview = chosen ? thumb(chosen.id) : pic?.kind === "own" && own?.key === pic.key ? { uri: own.src as string } : null;

  const start = () => set({ result: null, game: newGame(level, engine.serverNow()) });
  const ask = (title: string, text: string, yes: string, act: () => void) =>
    Alert.alert(title, text, [{ text: w("pz.cancel"), style: "cancel" }, { text: yes, onPress: act }]);

  if (game) {
    const total = levelOf(game.level).pieces;
    const left = jokersLeft(game);
    const joker = (kind: Joker, Icon: typeof LightbulbIcon) => {
      const seconds = Math.max(0, Math.ceil((game[kind] - now) / 1000));
      return (
        <Button label={`${w(`pz.${kind}`)} · ${seconds ? `${seconds}s` : left}`} disabled={!!seconds || !left} icon={<Icon size={18} color={slate[800]} />}
          onPress={() => set({ game: spendJoker(game, kind, engine.serverNow()) })} />
      );
    };
    return (
      <>
        {preview ? <Image source={preview} style={styles.preview} resizeMode="contain" /> : null}
        <Big>{`${game.done.length} / ${total}`}</Big>
        <T style={bits.center}>{`${w("pz.left")}: ${total - game.done.length} · ${w("pz.time")}: ${clock(Math.max(0, Math.floor((now - game.startedAt) / 1000)))}`}</T>
        <Row>
          {joker("light", LightbulbIcon)}
          {joker("ghost", GhostIcon)}
        </Row>
        <Row>
          <Button label={w("pz.reset")} onPress={() => ask(w("pz.resetTitle"), w("pz.resetText"), w("pz.reset"), () => set({ game: newGame(game.level, engine.serverNow()) }))} />
          <Button primary label={w("pz.finish")} onPress={() => ask(w("pz.finishTitle"), w("pz.finishText"), w("pz.finish"), () => set({ result: resultOf(game, engine.serverNow(), pic), game: null }))} />
        </Row>
        <Button label={w("pz.change")} onPress={() => ask(w("pz.resetTitle"), w("pz.resetText"), w("pz.change"), () => set({ game: null }))} />
      </>
    );
  }

  if (result) {
    return (
      <>
        <T style={styles.title}>{w("pz.result")}</T>
        <Big>{`${result.score} / 100`}</Big>
        <T style={bits.center}>{w(`pz.${result.score === 100 ? "perfect" : result.score >= 70 ? "great" : result.score >= 40 ? "good" : "keep"}`)}</T>
        {[
          [w("pz.found"), `${result.found} / ${result.total}`],
          [w("pz.left"), result.left],
          [w("pz.time"), clock(result.seconds)],
          [w("pz.moves"), result.moves],
          [w("pz.misses"), result.misses],
          [w("pz.jokersUsed"), `${result.jokers} / ${result.jokersTotal}`],
        ].map(([label, found]) => (
          <View key={String(label)} style={styles.stat}>
            <T>{label}</T>
            <T style={styles.statValue}>{found}</T>
          </View>
        ))}
        <Row>
          <Button primary label={w("pz.again")} onPress={start} />
          <Button label={w("pz.another")} onPress={() => set({ result: null })} />
        </Row>
      </>
    );
  }

  return (
    <>
      <Row>
        <Button label={w("pz.gallery")} disabled={busy} icon={<ImagesIcon size={18} color={slate[800]} />} onPress={() => send(false)} />
        <Button label={w("pz.camera")} disabled={busy} icon={<CameraIcon size={18} color={slate[800]} />} onPress={() => send(true)} />
      </Row>
      <Chips value={crop ? "on" : ""} onPick={() => setCrop(!crop)} options={[["on", `${crop ? "✓ " : ""}${w("pz.crop")}`]]} />
      {busy ? <ActivityIndicator color={theme.brand[600]} /> : null}

      <T style={bits.label}>{w("pz.level")}</T>
      <Chips value={level} onPick={(id: string) => set({ level: id })} options={levels.map((item) => [item.id, `${w(`pz.${item.id}`)} · ${item.pieces}`] as const)} />
      {preview ? <Image source={preview} style={styles.preview} resizeMode="contain" /> : null}
      <Button primary label={w("pz.start")} disabled={!preview || busy} onPress={start} />

      <T style={bits.label}>{w("pz.pick")}</T>
      <Chips value={category} onPick={setCategory} options={categories.map((id) => [id, w(`pz.${id}`)] as const)} />
      <Button label={w("pz.random")} icon={<ShuffleIcon size={18} color={slate[800]} />} onPress={random} />
      <View style={styles.grid}>
        {shown.map((item) => {
          const on = chosen?.id === item.id;
          return (
            <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={nameOf(item)} accessibilityState={{ selected: on }}
              onPress={() => set({ pic: { kind: "stock", id: item.id } })} style={[styles.tile, on && { borderColor: theme.brand[600] }]}>
              <Image source={thumb(item.id)} style={styles.tileImage} />
              <T style={styles.tileName} numberOfLines={1}>{nameOf(item)}</T>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  title: { textAlign: "center", fontFamily: font.bold, fontSize: 20 },
  preview: { width: "100%", height: 150, borderRadius: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 8 },
  tile: { width: "48.5%", borderRadius: 12, borderWidth: 3, borderColor: "transparent", backgroundColor: "#fff", overflow: "hidden" },
  tileImage: { width: "100%", height: 92, backgroundColor: slate[200] },
  tileName: { fontSize: 12, textAlign: "center", paddingVertical: 4, paddingHorizontal: 4 },
  stat: { flexDirection: "row", justifyContent: "space-between", backgroundColor: "#fff", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  statValue: { fontFamily: font.bold },
});
