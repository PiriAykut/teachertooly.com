import { ArrowCounterClockwiseIcon, PauseIcon, PlayIcon } from "phosphor-react-native";
import { StyleSheet, View } from "react-native";
import { play, type PlayRef } from "../board/remote";
import { t, type Word } from "../i18n";
import { engine, useTheme } from "../runtime";
import { IconButton } from "../ui/kit";
import SoundOutput from "./SoundOutput";

/** Play, pause and start over for a video or music player open on the board. */
export default function PlayButtons({ shareKey, media }: { shareKey: string; media: PlayRef }) {
  const theme = useTheme();
  const value = engine.get(shareKey);
  const playing = play.playing(value, media);
  const Icon = playing ? PauseIcon : PlayIcon;
  return (
    <View style={styles.row}>
      <IconButton label={t("common.reset" as Word)} onPress={() => engine.publish(shareKey, play.restart(media, engine.serverNow()))}>
        <ArrowCounterClockwiseIcon size={20} weight="bold" color={theme.brand[700]} />
      </IconButton>
      <IconButton label={t((playing ? "common.pause" : "common.start") as Word)} onPress={() => engine.publish(shareKey, play.toggle(value, media, engine.serverNow()))}>
        <Icon size={22} weight="fill" color={theme.brand[700]} />
      </IconButton>
      <SoundOutput />
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: "row", justifyContent: "center", direction: "ltr" } });
