import { ArrowClockwiseIcon, FilePdfIcon, GlobeIcon, PaperPlaneRightIcon, ImageIcon, LinkIcon, NoteIcon, QuestionIcon, SpotifyLogoIcon, TrashIcon, YoutubeLogoIcon } from "phosphor-react-native";
import { ScrollView, StyleSheet, View } from "react-native";
import { t, type Word } from "../i18n";
import { useTheme } from "../runtime";
import { classify } from "../share/classify";
import { removeShare, sendShare, useShares } from "../share/inbox";
import type { Record, Status } from "../share/process";
import { Button, Card, IconButton, T, font } from "../ui/kit";
import { slate } from "../ui/themes";

const icons = { video: YoutubeLogoIcon, music: SpotifyLogoIcon, web: GlobeIcon, link: LinkIcon, note: NoteIcon, image: ImageIcon, pdf: FilePdfIcon, unknown: QuestionIcon };
const states: { [key in Status]: Word } = { waiting: "stWaiting", ask: "stAsk", queued: "stSending", sent: "stSent", failed: "stFailed" };

// Everything shared to the app, with where it stands. Nothing leaves this list unseen.
export default function SharedScreen() {
  const theme = useTheme();
  const records = useShares();
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Card title={t("shared")}>
        {!records.length ? <T style={{ color: slate[500] }}>{t("sharedEmpty")}</T> : null}
        {records.map((record) => (
          <Row key={record.id} record={record} color={theme.brand[700]} />
        ))}
      </Card>
    </ScrollView>
  );
}

function Row({ record, color }: { record: Record; color: string }) {
  const found = classify(record);
  const share = record.asLink && found.kind === "web" ? { ...found, kind: "link" as const } : found;
  const Icon = icons[share.kind];
  const status = record.status ?? "waiting";
  const label = "url" in share ? share.title || share.url : share.kind === "pdf" ? share.title || "PDF" : record.text || record.subject || t("image");
  return (
    <View style={styles.item}>
      <View style={styles.line}>
        <Icon size={20} weight="duotone" color={color} />
        <View style={{ flex: 1 }}>
          <T numberOfLines={1} style={styles.label}>{label}</T>
          <T style={[styles.state, status === "failed" && { color: "#b91c1c" }, status === "sent" && { color: "#15803d" }]}>{t(states[status === "waiting" && record.retryAt ? "queued" : status])}</T>
        </View>
        {status === "failed" || status === "sent" ? (
          <IconButton label={t("again")} onPress={() => sendShare(record)}>
            <ArrowClockwiseIcon size={20} weight="duotone" color={color} />
          </IconButton>
        ) : null}
        {found.kind === "web" && !record.asLink ? (
          <IconButton label={t("asLink")} onPress={() => sendShare(record, true)}>
            <LinkIcon size={20} weight="duotone" color={color} />
          </IconButton>
        ) : null}
        <IconButton label={t("remove")} onPress={() => removeShare(record.id)}>
          <TrashIcon size={20} weight="duotone" color="#b91c1c" />
        </IconButton>
      </View>
      {status === "ask" ? <Button primary label={t("send")} icon={<PaperPlaneRightIcon size={18} color="#fff" />} onPress={() => sendShare(record)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: 12, gap: 8 },
  item: { backgroundColor: slate[50], borderRadius: 12, paddingStart: 10, gap: 6 },
  line: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 52 },
  label: { fontSize: 14 },
  state: { fontFamily: font.medium, fontSize: 12, color: slate[500] },
});
