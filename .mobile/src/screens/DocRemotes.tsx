// Remotes of the document, chart and formula tools. Files are opened on the board; the phone
// turns slides and sheets, and writes charts and formulas.
import { useRef, type ReactNode } from "react";
import { lookAfter, nearestSize, PDF_SIZES, type Look, type LookStep } from "../board/remote";
import { t } from "../i18n";
import { engine } from "../runtime";
import { Button, T } from "../ui/kit";
import LookPad from "./LookPad";
import MathInput from "./MathInput";
import { Big, Chips, ListEditor, Row, Step, get, put, styles, w } from "./bits";

/** What the board read from the file a document tool shows (`meta:slides`, `meta:word`, `meta:excel`). */
type Opened = { file: string; kind: "slides" | "doc" | "sheets"; count: number; names?: string[] };

/** Moves a page with one finger and enlarges it with two; the board and the phone share its size and
    how far along it is. `size` is how many times as large it is, `onSize` is told what the hand asks for. */
function ScrollPad({ id, size, whole, onSize }: { id: string; size: number; whole: number; onSize: (wanted: number) => void }) {
  const start = useRef<{ g: string; x: number; y: number; size: number } | null>(null);
  const move = ({ g, dx, dy, by }: LookStep) => {
    if (start.current?.g !== g) start.current = { g, size, ...get(`scroll:${id}`, { x: 0, y: 0 }) };
    if (by !== 1) onSize(start.current.size * by);
    if (!dx && !dy) return;
    const part = (v: number) => Number(Math.max(0, Math.min(1, v)).toFixed(4));
    put(`scroll:${id}`, { x: part(start.current.x - dx), y: part(start.current.y - dy) });
  };
  return <LookPad onStep={move} onHome={() => onSize(whole)} />;
}

/** A closer look at a picture that is shared as it is (`look:<tool>`). */
export function PicturePad({ id, wide = 1 }: { id: string; wide?: number }) {
  const start = useRef<{ g: string; from: Look } | null>(null);
  const whole = { k: 1, x: 0.5, y: 0.5 };
  const level = get(`look:${id}`, whole).k;
  return (
    <LookPad level={Math.round(level * 10) / 10} onHome={() => put(`look:${id}`, whole)}
      onStep={(step) => {
        if (start.current?.g !== step.g) start.current = { g: step.g, from: get(`look:${id}`, whole) };
        put(`look:${id}`, lookAfter(start.current.from, step, wide));
      }} />
  );
}

function DocumentRemote({ id }: { id: "slides" | "word" | "excel" }) {
  const v = get(`tool:${id}`, { file: null as string | null, name: "", page: 0, zoom: 1 });
  const found = engine.get<Opened>(`meta:${id}`);
  const doc = found && found.file === v.file ? found : null;
  const set = (more: Partial<typeof v>) => put(`tool:${id}`, { ...v, ...more });
  const at = doc ? Math.max(0, Math.min(v.page, doc.count - 1)) : 0;
  const size = (wanted: number) => {
    const zoom = Math.round(Math.max(0.6, Math.min(2.4, wanted)) * 10) / 10;
    if (zoom !== v.zoom) set({ zoom });
  };
  if (!v.file || !doc) return <T style={styles.center}>{t("onBoard")}</T>;
  return (
    <>
      <T style={styles.center} numberOfLines={1}>{v.name}</T>
      {doc.kind === "slides" ? (
        <>
          <Big>{`${at + 1} / ${doc.count}`}</Big>
          <Row>
            <Button label={w("bw.prev")} disabled={at <= 0} onPress={() => set({ page: at - 1 })} />
            <Button primary label={w("bw.next")} disabled={at >= doc.count - 1} onPress={() => set({ page: at + 1 })} />
          </Row>
        </>
      ) : (
        <>
          {doc.names && doc.names.length > 1 ? <Chips value={at} onPick={(page) => set({ page })} options={doc.names.map((name, i) => [i, name] as const)} /> : null}
          <Step label={`${Math.round(v.zoom * 100)}%`} onLess={() => size(v.zoom - 0.2)} onMore={() => size(v.zoom + 0.2)} />
          <ScrollPad id={id} size={v.zoom} whole={1} onSize={size} />
        </>
      )}
    </>
  );
}

// The PDF viewer: pages counted from 1; zoom 0 fits the page, up to the web's last step.
function PdfRemote() {
  const v = get("tool:pdfviewer", { file: null as string | null, name: "", page: 1, zoom: 0 });
  const found = engine.get<{ file: string; count: number }>("meta:pdfviewer");
  const count = found && found.file === v.file ? found.count : 0;
  const set = (more: Partial<typeof v>) => put("tool:pdfviewer", { ...v, ...more });
  const at = Math.max(1, Math.min(v.page, count));
  if (!v.file || !count) return <T style={styles.center}>{t("onBoard")}</T>;
  return (
    <>
      <T style={styles.center} numberOfLines={1}>{v.name}</T>
      <Big>{`${at} / ${count}`}</Big>
      <Row>
        <Button label={w("bw.prev")} disabled={at <= 1} onPress={() => set({ page: at - 1 })} />
        <Button primary label={w("bw.next")} disabled={at >= count} onPress={() => set({ page: at + 1 })} />
      </Row>
      <ScrollPad id="pdfviewer" size={PDF_SIZES[v.zoom] ?? 1} whole={1} onSize={(wanted) => { const zoom = nearestSize(wanted); if (zoom !== v.zoom) set({ zoom }); }} />
    </>
  );
}

const ranges = [2, 5, 10, 20, 50, 100];
const kinds = ["bar", "line", "pie", "func"] as const;

function ChartRemote() {
  const v = get("tool:chart", { kind: "bar" as (typeof kinds)[number], title: "", data: "", funcs: "", range: 10, editing: true });
  const set = (more: Partial<typeof v>) => put("tool:chart", { ...v, ...more });
  const func = v.kind === "func";
  const zoom = (by: number) => set({ range: ranges[Math.max(0, Math.min(ranges.length - 1, ranges.indexOf(v.range) + by))] ?? 10 });
  return (
    <>
      <Chips value={v.kind} onPick={(kind) => set({ kind })} options={kinds.map((kind) => [kind, w(`bw.${kind}`)] as const)} />
      {func ? <Step label={`x: ±${v.range}`} onLess={() => zoom(-1)} onMore={() => zoom(1)} /> : null}
      {func
        ? <MathInput key="funcs" lines label={w("bw.funcs")} action={w("bw.show")} text={v.funcs} max={400} onSave={(text) => set({ funcs: text, editing: false })} />
        : <ListEditor key="data" label={w("bw.data")} action={w("bw.show")} text={v.data} onSave={(text) => set({ data: text, editing: false })} />}
      {v.editing ? null : <PicturePad id="chart" />}
    </>
  );
}

function MathRemote() {
  const v = get("tool:mathpad", { text: "", editing: true, shown: 0 });
  const set = (more: Partial<typeof v>) => put("tool:mathpad", { ...v, ...more });
  const count = v.text.split("\n").filter((line) => line.trim()).length;
  const at = v.shown ? Math.min(v.shown, count) : count;
  return (
    <>
      {!v.editing && count > 1 ? (
        <>
          <Button label={w(v.shown ? "bw.all" : "bw.step")} onPress={() => set({ shown: v.shown ? 0 : 1 })} />
          {v.shown ? (
            <>
              <Big>{`${at} / ${count}`}</Big>
              <Row>
                <Button label={w("bw.prev")} disabled={at <= 1} onPress={() => set({ shown: at - 1 })} />
                <Button primary label={w("bw.next")} disabled={at >= count} onPress={() => set({ shown: at + 1 })} />
              </Row>
            </>
          ) : null}
        </>
      ) : null}
      <ListEditor label={w("bw.formulas")} hint={w("bw.mathHint")} action={w("bw.show")} text={v.text} onSave={(text) => set({ text, editing: false })} />
    </>
  );
}

export const docRemotes: { [tool: string]: () => ReactNode } = {
  pdfviewer: () => <PdfRemote />,
  slides: () => <DocumentRemote key="slides" id="slides" />,
  word: () => <DocumentRemote key="word" id="word" />,
  excel: () => <DocumentRemote key="excel" id="excel" />,
  chart: () => <ChartRemote />,
  mathpad: () => <MathRemote />,
};
