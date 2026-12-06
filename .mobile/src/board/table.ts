// The web table tool's value (pages/TableTool.jsx) and what the phone's buttons do to it.
export type Table = { cells: string[][]; colors: (string | null)[][]; header: boolean; size: "s" | "m" | "l" };
export type At = { r: number; c: number };
export type Scope = "cell" | "row" | "column";
export const MAX_ROWS = 30;
export const MAX_COLS = 12;

const fit = (grid: (string | null)[][] | undefined, rows: number, cols: number): (string | null)[][] =>
  Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => grid?.[r]?.[c] ?? null));

// Row and column changes move the colours along with the text.
const reshape = (v: Table, change: <V>(grid: V[][], empty: V) => V[][]): Table => ({
  ...v,
  cells: change<string>(v.cells, ""),
  colors: change<string | null>(fit(v.colors, v.cells.length, v.cells[0].length), null),
});

export const table = {
  fresh: (): Table => ({ cells: Array.from({ length: 4 }, () => Array(3).fill("")), colors: fit([], 4, 3), header: true, size: "m" }),
  set: (v: Table, { r, c }: At, text: string): Table => ({ ...v, cells: v.cells.map((row, ri) => (ri === r ? row.map((cell, ci) => (ci === c ? text : cell)) : row)) }),
  addRow: (v: Table, { r }: At): Table =>
    v.cells.length >= MAX_ROWS ? v : reshape(v, (grid, empty) => [...grid.slice(0, r + 1), Array(v.cells[0].length).fill(empty), ...grid.slice(r + 1)]),
  addColumn: (v: Table, { c }: At): Table =>
    v.cells[0].length >= MAX_COLS ? v : reshape(v, (grid, empty) => grid.map((row) => [...row.slice(0, c + 1), empty, ...row.slice(c + 1)])),
  removeRow: (v: Table, { r }: At): Table => (v.cells.length <= 1 ? v : reshape(v, (grid) => grid.filter((_, i) => i !== r))),
  removeColumn: (v: Table, { c }: At): Table => (v.cells[0].length <= 1 ? v : reshape(v, (grid) => grid.map((row) => row.filter((_, i) => i !== c)))),
  paint: (v: Table, { r, c }: At, scope: Scope, color: string | null): Table => ({
    ...v,
    colors: fit(v.colors, v.cells.length, v.cells[0].length).map((row, ri) =>
      row.map((value, ci) => ((scope === "cell" ? ri === r && ci === c : scope === "row" ? ri === r : ci === c) ? color : value))),
  }),
};
