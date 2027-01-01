import { CaretLeftIcon, CaretRightIcon, FilePdfIcon, GlobeIcon, ImageIcon, ArrowsOutCardinalIcon, LinkIcon, MagnifyingGlassIcon, NoteIcon, PlayCircleIcon, SpotifyLogoIcon, AngleIcon, EraserIcon, EyeClosedIcon, FlashlightIcon, PauseCircleIcon, RulerIcon, TrafficSignalIcon, YoutubeLogoIcon, ScreencastIcon, ShapesIcon, StickerIcon, TextTIcon, TrashIcon, WarningIcon, XIcon } from "phosphor-react-native";
import { useRef, useState } from "react";
import { PanResponder, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { moduleGroups, moduleTools } from "../board/modules.generated";
import { playRef, type Boards } from "../board/remote";
import { matches } from "../board/search";
import { tools } from "../board/tools";
import { currentLanguage, searchWords, t, useLanguage, type Word } from "../i18n";
import { engine, useEngine, useTheme } from "../runtime";
import { pickPdf } from "../share/inbox";
import { IconButton, Input, T, font } from "../ui/kit";
import { slate } from "../ui/themes";
import BoardsBar from "./BoardsBar";
import ItemSheet, { type Editing } from "./ItemSheet";
import PlaceSheet from "./PlaceSheet";
import PlanRemote from "./PlanRemote";
import PlayButtons from "./PlayButtons";
import RemoteSheet from "./RemoteSheet";

const kinds = [
  { list: "notes", Icon: NoteIcon, name: "note" },
  { list: "texts", Icon: TextTIcon, name: "text" },
  { list: "links", Icon: LinkIcon, name: "link" },
  { list: "images", Icon: ImageIcon, name: "image" },
  { list: "stickers", Icon: StickerIcon, name: "sticker" },
  { list: "shapes", Icon: ShapesIcon, name: "shape" },
  { list: "media", Icon: PlayCircleIcon, name: "media" },
] as const;
const mediaIcons: { [type: string]: typeof PlayCircleIcon } = { youtube: YoutubeLogoIcon, spotify: SpotifyLogoIcon, web: GlobeIcon, pdf: FilePdfIcon };
const editable = ["notes", "texts", "links"];
// The board's own helpers, with where each one starts when it is opened from here.
const helpers = [
  { key: "curtain", name: "dock.curtain", Icon: EyeClosedIcon, start: { x: 200, y: 150, w: 600, h: 360 } },
  { key: "ruler", name: "dock.ruler", Icon: RulerIcon, start: { x: 200, y: 220, angle: 0, length: 480 } },
  { key: "protractor", name: "dock.protractor", Icon: AngleIcon, start: { x: 520, y: 520, angle: 0, length: 220 } },
  { key: "traffic", name: "dock.trafficLight", Icon: TrafficSignalIcon, start: { x: 110, y: 330, size: 22, light: "red" } },
] as const;
const lamps = [["red", "#ef4444"], ["yellow", "#facc15"], ["green", "#22c55e"]] as const;

// The remote: what to add on top, then either what is on the board or the tools, so
// everything is a tap or two away without long scrolling.
export default function BoardScreen() {
  const theme = useTheme();
  const { room, paused, online, away, pending } = useEngine();
  const lang = currentLanguage();
  const [editing, setEditing] = useState<Editing | null>(null);
  const [section, setSection] = useState<"items" | "tools">("items");
  // The two are pages side by side, moved by the phone's own paging so the list follows the
  // finger. Tools lie after the items: to the right, or to the left in a right-to-left language.
  const { dir } = useLanguage();
  const [width, setWidth] = useState(useWindowDimensions().width);
  const pages = dir === "ltr" ? (["items", "tools"] as const) : (["tools", "items"] as const);
  const pager = useRef<ScrollView>(null);
  const onBoards = useRef(false);
  const latest = useRef({ width, pages });
  latest.current = { width, pages };
  const turnTo = (index: number) => pager.current?.scrollTo({ x: index * latest.current.width, animated: true });
  // Above the list there is nothing to page, so a sideways flick there turns the page too.
  const flick = useRef(
    PanResponder.create({
      // The row of boards scrolls sideways by itself.
      onMoveShouldSetPanResponderCapture: (_, g) => !onBoards.current && Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderRelease: (_, g) => {
        if (Math.abs(g.dx) > 40 || Math.abs(g.vx) > 0.3) turnTo(g.dx < 0 ? 1 : 0);
      },
    }),
  ).current;
  const [placing, setPlacing] = useState<string | null>(null);
  // The plan's page turner takes the bottom of the screen; the sync button rests above it.
  const [planHeight, setPlanHeight] = useState(0);
  const [remote, setRemote] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const traffic = engine.get("traffic");
  const spotOn = !!engine.get("tool:spot-on")?.showSpotlight;
  const chip = (label: string, Icon: typeof EraserIcon, on: boolean, onPress: () => void) => (
    <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress} style={[styles.tool, on && { backgroundColor: theme.brand[100] }]}>
      <Icon size={26} weight="duotone" color={on ? theme.brand[800] : theme.brand[600]} />
      <T numberOfLines={2} style={[styles.toolName, on && { color: theme.brand[900], fontFamily: font.semibold }]}>{label}</T>
    </Pressable>
  );
  const open = engine.panels();
  // Everything on the tools page, by id: what opens a tool and the board's own helpers.
  const chips: { [id: string]: { label: string; Icon: typeof EraserIcon; on: boolean; onPress: () => void } } = {
    ...Object.fromEntries([...tools, ...moduleTools].map(({ id, Icon }) => [id, {
      label: t(`tool.${id}` as Word), Icon, on: open.includes(id),
      // A tap opens the tool on the board and its remote here.
      onPress: () => {
        if (!open.includes(id)) engine.setPanel(id, true);
        setRemote(id);
      },
    }])),
    ...Object.fromEntries(helpers.map(({ key, name, Icon, start }) => [key, { label: t(name as Word), Icon, on: !!engine.get(key), onPress: () => engine.publish(key, engine.get(key) ? null : start) }])),
    spotlight: { label: t("dock.spotlight" as Word), Icon: FlashlightIcon, on: spotOn, onPress: () => engine.publish("tool:spot-on", { showSpotlight: !spotOn }) },
    clearink: { label: t("clearInk"), Icon: EraserIcon, on: false, onPress: () => engine.publish("ink", null) },
  };
  const grid = (ids: string[]) => <View style={styles.grid}>{ids.map((id) => chip(chips[id].label, chips[id].Icon, chips[id].on, chips[id].onPress))}</View>;
  // The web's groups, with what the phone has of each and the search finds; clearing the ink belongs to the board's tools.
  // With Lab or Studio on screen their tools are listed instead. What the site has switched off is left out.
  const boards = room && !room.is_owner ? engine.get<Boards>("meta:boards") : null;
  const groups = (moduleGroups[boards?.module ?? "board"] ?? moduleGroups.board)
    .map(({ id, ids }) => ({ id, ids: [...ids, ...(id === "board" ? ["clearink"] : [])].filter((one) => one in chips && !boards?.off?.includes(one) && matches(`${chips[one].label} ${searchWords(one)}`, query)) }))
    .filter((group) => group.ids.length);
  const items = kinds.flatMap((kind) => engine.items(kind.list).map((item) => ({ ...item, kind })));
  const down = !!room && !paused && !online;
  const elsewhere = !!room && !paused && online && away;
  const warn = down || elsewhere;
  const adds = [
    { label: t("note"), Icon: NoteIcon, onPress: () => setEditing({ list: "notes" }) },
    { label: t("text"), Icon: TextTIcon, onPress: () => setEditing({ list: "texts" }) },
    { label: t("link"), Icon: LinkIcon, onPress: () => setEditing({ list: "links" }) },
    { label: t("media"), Icon: PlayCircleIcon, onPress: () => setEditing({ list: "media" }) },
    ...(Platform.OS === "android" ? [{ label: "PDF", Icon: FilePdfIcon, onPress: () => pickPdf() }] : []),
  ];

  return (
    <View style={styles.screen}>
      <View style={styles.top} {...flick.panHandlers}>
        {/* One card: the boards, the lesson plan and what can be added. */}
        <View style={styles.panel}>
        <View onTouchStart={() => (onBoards.current = true)} onTouchEnd={() => (onBoards.current = false)} onTouchCancel={() => (onBoards.current = false)}>
          <BoardsBar />
        </View>
        <PlanRemote part="open" />

        <View style={styles.row}>
          {adds.map(({ label, Icon, onPress }) => (
            <Pressable key={label} accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.add, pressed && { backgroundColor: theme.brand[100] }]}>
              <Icon size={26} weight="duotone" color={theme.brand[600]} />
              <T numberOfLines={1} style={styles.addName}>{label}</T>
            </Pressable>
          ))}
        </View>
        </View>

        <View style={styles.tabs}>
          {([["items", t("items"), items.length], ["tools", t("tools"), open.length]] as const).map(([id, name, count]) => (
            <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: section === id }} onPress={() => turnTo(pages.indexOf(id))} style={[styles.tab, section === id && styles.picked]}>
              <T numberOfLines={1} style={[styles.tabName, section === id && { color: theme.brand[800] }]}>{count ? `${name} · ${count}` : name}</T>
            </Pressable>
          ))}
        </View>
      </View>

      <ScrollView
        ref={pager}
        horizontal
        pagingEnabled
        nestedScrollEnabled
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={16}
        style={styles.pager}
        // Also puts the open page back in place when the width or the language changes.
        onLayout={(e) => {
          const next = e.nativeEvent.layout.width;
          setWidth(next);
          pager.current?.scrollTo({ x: pages.indexOf(section) * next, animated: false });
        }}
        onScroll={(e) => {
          const next = pages[Math.round(e.nativeEvent.contentOffset.x / width)];
          if (next && next !== section) setSection(next);
        }}
      >
        {pages.map((page) => (
          <View key={page} style={{ width, direction: dir }}>
            <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled" contentContainerStyle={styles.list}>
              {page === "items" ? (
                <>
            {!items.length ? <T style={styles.empty}>{t("empty")}</T> : null}
            {items.map(({ key, value, kind }) => {
              const Icon = (kind.list === "media" && mediaIcons[value.type]) || kind.Icon;
              const page = value.page ?? 1;
              const name = value.text || value.title || value.name || value.url?.replace(/^https?:\/\/(www\.)?/, "") || value.emoji || value[lang] || value.en || t(kind.name);
              // A paired board's players can be started and stopped from here.
              const media = room && !paused && kind.list === "media" ? playRef(value.type, value) : null;
              return (
                <Pressable
                  key={key}
                  disabled={!editable.includes(kind.list)}
                  onPress={() => setEditing({ list: kind.list as Editing["list"], key, value })}
                  style={[styles.item, kind.list === "notes" && { backgroundColor: value.color }]}
                >
                  <Icon size={20} weight="duotone" color={theme.brand[700]} />
                  <T numberOfLines={1} style={styles.name}>{name}</T>
                  {value.type === "pdf" ? (
                    // The board shows the last page when this goes past it.
                    <View style={styles.pages}>
                      <IconButton label="−1" onPress={() => engine.publish(key, { ...value, page: Math.max(1, page - 1) })}>
                        <CaretLeftIcon size={20} weight="bold" color={theme.brand[700]} />
                      </IconButton>
                      <T>{page}</T>
                      <IconButton label="+1" onPress={() => engine.publish(key, { ...value, page: page + 1 })}>
                        <CaretRightIcon size={20} weight="bold" color={theme.brand[700]} />
                      </IconButton>
                    </View>
                  ) : null}
                  {media ? <PlayButtons shareKey={`play:${key.split(":")[1]}`} media={media} /> : null}
                  <IconButton label={t("place")} onPress={() => setPlacing(key)}>
                    <ArrowsOutCardinalIcon size={20} weight="duotone" color={theme.brand[700]} />
                  </IconButton>
                  <IconButton label={t("remove")} onPress={() => engine.remove(key)}>
                    <TrashIcon size={20} weight="duotone" color="#b91c1c" />
                  </IconButton>
                </Pressable>
              );
            })}
                </>
              ) : (
                <>
            <View style={styles.search}>
              <MagnifyingGlassIcon size={20} weight="bold" color={slate[400]} />
              <Input value={query} onChangeText={setQuery} placeholder={t("searchTools")} accessibilityLabel={t("searchTools")} autoCorrect={false} autoCapitalize="none" returnKeyType="search" style={styles.searchInput} />
              {query ? <IconButton label={t("remove")} onPress={() => setQuery("")}><XIcon size={18} weight="bold" color={slate[500]} /></IconButton> : null}
            </View>
            {!groups.length ? <T style={styles.empty}>{t("noTool")}</T> : null}
            {groups.map((group) => (
              <View key={group.id} style={styles.group}>
                <T accessibilityRole="header" style={styles.groupTitle}>{t(`toolgroup.${group.id}` as Word)}</T>
                {grid(group.ids)}
              </View>
            ))}
            {traffic ? (
              <View style={styles.lamps}>
                {lamps.map(([light, color]) => (
                  <Pressable key={light} accessibilityRole="button" accessibilityLabel={t(`traffic.${light}` as Word)} onPress={() => engine.publish("traffic", { ...traffic, light })} style={[styles.lamp, { backgroundColor: color, opacity: traffic.light === light ? 1 : 0.3 }]} />
                ))}
              </View>
            ) : null}
                </>
              )}
            </ScrollView>
          </View>
        ))}
      </ScrollView>
      <View pointerEvents="box-none" style={styles.planFloat} onLayout={(e) => setPlanHeight(e.nativeEvent.layout.height)}><PlanRemote part="float" /></View>
      {room ? (
        <View pointerEvents="box-none" style={[styles.float, planHeight ? { bottom: 24 + planHeight } : null]}>
          {warn || paused ? (
            <View style={styles.floatNote}>
              <T numberOfLines={elsewhere ? 4 : 2} style={styles.floatText}>{t(paused ? "paused" : down ? "down" : "away")}</T>
            </View>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t(paused ? "paused" : down ? "down" : elsewhere ? "away" : "syncing")}
            accessibilityState={{ selected: !paused }}
            onPress={() => engine.setPaused(!paused)}
            style={[styles.fab, !paused && !warn && { backgroundColor: theme.brand[600] }, warn && { backgroundColor: "#fef3c7" }]}
          >
            {warn ? <WarningIcon size={26} weight="duotone" color="#b45309" /> : paused ? <PauseCircleIcon size={26} weight="duotone" color={slate[500]} /> : <ScreencastIcon size={26} weight="duotone" color="#fff" />}
            {pending ? <View style={styles.dot} /> : null}
          </Pressable>
        </View>
      ) : null}
      {placing ? <PlaceSheet itemKey={placing} onClose={() => setPlacing(null)} /> : null}
      {remote ? <RemoteSheet tool={remote} onClose={() => setRemote(null)} /> : null}
      {editing ? <ItemSheet editing={editing} onClose={() => setEditing(null)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingTop: 8, gap: 8 },
  top: { paddingHorizontal: 12, gap: 8 },
  pager: { flex: 1, direction: "ltr" },
  panel: { backgroundColor: "#fff", borderRadius: 16, overflow: "hidden" },
  planFloat: { position: "absolute", bottom: 16, start: 16, end: 16 },
  float: { position: "absolute", bottom: 16, end: 16, alignItems: "flex-end", gap: 8 },
  floatNote: { maxWidth: 220, borderRadius: 12, backgroundColor: "#fff", paddingHorizontal: 12, paddingVertical: 8, elevation: 3 },
  floatText: { fontSize: 12, color: slate[700] },
  fab: { width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center", backgroundColor: "#fff", elevation: 5, shadowColor: "#000", shadowOpacity: 0.2, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  dot: { position: "absolute", top: 12, end: 12, width: 9, height: 9, borderRadius: 5, backgroundColor: "#f59e0b" },
  row: { flexDirection: "row", gap: 4, padding: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: slate[200] },
  add: { flex: 1, alignItems: "center", justifyContent: "center", gap: 2, minHeight: 56, borderRadius: 12 },
  addName: { fontFamily: font.medium, fontSize: 11, color: slate[700] },
  tabs: { flexDirection: "row", backgroundColor: slate[200], borderRadius: 12, padding: 3 },
  tab: { flex: 1, minHeight: 36, borderRadius: 10, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
  picked: { backgroundColor: "#fff" },
  tabName: { fontFamily: font.semibold, fontSize: 13, color: slate[600] },
  list: { gap: 6, paddingHorizontal: 12, paddingBottom: 150 },
  empty: { color: slate[500], textAlign: "center", paddingVertical: 24 },
  item: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#fff", borderRadius: 12, paddingStart: 12, minHeight: 48 },
  name: { flex: 1, fontSize: 14 },
  pages: { flexDirection: "row", alignItems: "center", direction: "ltr" },
  search: { flexDirection: "row", alignItems: "center", backgroundColor: "#fff", borderRadius: 14, paddingStart: 12, minHeight: 46 },
  searchInput: { flex: 1, borderWidth: 0, backgroundColor: "transparent", paddingHorizontal: 8 },
  group: { gap: 4, marginTop: 6 },
  groupTitle: { fontFamily: font.bold, fontSize: 15, color: slate[800], paddingHorizontal: 6 },
  grid: { flexDirection: "row", flexWrap: "wrap", backgroundColor: "#fff", borderRadius: 16, padding: 4 },
  tool: { width: "20%", alignItems: "center", gap: 2, paddingVertical: 8, paddingHorizontal: 1, borderRadius: 12 },
  lamps: { flexDirection: "row", justifyContent: "center", gap: 24, backgroundColor: "#fff", borderRadius: 16, padding: 12 },
  lamp: { width: 52, height: 52, borderRadius: 26 },
  toolName: { fontSize: 10, lineHeight: 13, textAlign: "center", color: slate[600] },
});
