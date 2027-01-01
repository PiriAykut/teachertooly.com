// Pieces lying freely on a table: [{ id, t, x, y }], x and y the middle as a part (0–1) of it.
import { isInt } from "./mathCore.js";

export const TABLE = { width: 700, height: 250 };
export const soundPieces = (pieces, known, max) => Array.isArray(pieces) && pieces.length <= max && new Set(pieces.map((p) => p.id)).size === pieces.length
  && pieces.every((p) => p && isInt(p.id, 1, 1e9) && known(p.t) && [p.x, p.y].every((v) => typeof v === "number" && v >= 0 && v <= 1));
const part = (v) => Number(Math.min(1, Math.max(0, v)).toFixed(4));
const nextId = (pieces) => pieces.reduce((top, p) => Math.max(top, p.id), 0) + 1;

// The first place where nothing lies yet, row by row; a full table gets a loose heap.
export function spot(pieces, t, sizeOf) {
  const [w, h] = sizeOf(t);
  const taken = pieces.map((p) => ({ x: p.x * TABLE.width, y: p.y * TABLE.height, size: sizeOf(p.t) }));
  for (let y = h / 2 + 8; y <= TABLE.height - h / 2 - 4; y += 8) {
    for (let x = w / 2 + 8; x <= TABLE.width - w / 2 - 4; x += 8) {
      if (taken.every((o) => Math.abs(o.x - x) >= (o.size[0] + w) / 2 + 4 || Math.abs(o.y - y) >= (o.size[1] + h) / 2 + 4)) return { x: part(x / TABLE.width), y: part(y / TABLE.height) };
    }
  }
  const n = pieces.length;
  return { x: part(0.1 + ((n * 37) % 80) / 100), y: part(0.2 + ((n * 23) % 60) / 100) };
}
export const withPiece = (pieces, t, place, sizeOf) => {
  const at = place && [place.x, place.y].every(Number.isFinite) ? { x: part(place.x), y: part(place.y) } : spot(pieces, t, sizeOf);
  return [...pieces, { id: nextId(pieces), t, ...at }];
};
export const moved = (pieces, { id, x, y }) => (Number.isFinite(x) && Number.isFinite(y) ? pieces.map((p) => (p.id === id ? { ...p, x: part(x), y: part(y) } : p)) : pieces);

// Rows of equal pieces in the given order, closer together when there are many.
export function arranged(pieces, order, sizeOf) {
  const sorted = [...pieces].sort((a, b) => order.indexOf(a.t) - order.indexOf(b.t) || a.id - b.id);
  for (const gap of [10, 6, 2, -8, -20, -34]) {
    const out = [];
    let [x, y, row] = [8, 8, 0];
    for (const p of sorted) {
      const [w, h] = sizeOf(p.t);
      if (x + w > TABLE.width - 4 && x > 8) { x = 8; y += row + Math.max(gap, -14); row = 0; }
      out.push({ ...p, x: part((x + w / 2) / TABLE.width), y: part((y + h / 2) / TABLE.height) });
      x += w + gap;
      row = Math.max(row, h);
    }
    if (y + row <= TABLE.height || gap === -34) return out;
  }
  return sorted;
}
export const laid = (list, order, sizeOf) => arranged(list.map((t, n) => ({ id: n + 1, t, x: 0, y: 0 })), order, sizeOf);
