// Moving, resizing and turning what is on the board, in the web widgets' own fields and limits.
export const STEP = 60;

const limit = (value: number, min: number, max: number) => Math.round(Math.max(min, Math.min(max, value)));
const sizes: { [list: string]: [field: string, start: number, min: number, max: number][] } = {
  notes: [["size", 220, 120, 640]],
  stickers: [["size", 140, 64, 600]],
  images: [["size", 320, 64, 1600]],
  texts: [["width", 320, 120, 1600], ["fontSize", 32, 12, 160]],
  media: [["w", 420, 280, 1600]],
  shapes: [["w", 200, 30, 1600], ["h", 140, 20, 1200]],
};

export const resizable = (list: string) => list in sizes;
export const move = <V extends { x: number; y: number }>(v: V, dx: number, dy: number): V => ({
  ...v, x: Math.max(0, Math.round(v.x + dx * STEP)), y: Math.max(0, Math.round(v.y + dy * STEP)),
});
/** One step bigger (1) or smaller (-1), keeping the proportions. */
export function resize<V extends object>(v: V, list: string, direction: 1 | -1): V {
  const factor = direction > 0 ? 1.2 : 1 / 1.2;
  const next: any = { ...v };
  for (const [field, start, min, max] of sizes[list] ?? []) {
    const now = Number.isFinite(next[field]) ? next[field] : list === "media" && next.type === "pdf" ? 460 : start;
    next[field] = limit(now * factor, min, max);
  }
  return next;
}
export const turn = <V extends { angle?: number }>(v: V): V => ({ ...v, angle: ((v.angle ?? 0) + 15) % 360 });
