import { useEffect, useRef, useState } from "react";
import {
  PiArrowCounterClockwiseBold,
  PiColumnsPlusRightBold,
  PiDropSlashBold,
  PiRowsPlusBottomBold,
  PiTextAaBold,
  PiTrashBold,
} from "react-icons/pi";
import { useI18n } from "../i18n";
import ConfirmDialog from "../components/ConfirmDialog";
import { useShare } from "../pair";

const storageKey = "ftt-table";
const MAX_ROWS = 30;
const MAX_COLS = 12;
const sizes = [
  { id: "s", rem: 1 },
  { id: "m", rem: 1.35 },
  { id: "l", rem: 1.8 },
];

// Light fills so dark text stays easy to read from the back of the room.
const fills = [
  { id: "yellow", color: "#fef08a" }, { id: "orange", color: "#fed7aa" }, { id: "red", color: "#fecaca" },
  { id: "pink", color: "#fbcfe8" }, { id: "purple", color: "#ddd6fe" }, { id: "blue", color: "#bfdbfe" },
  { id: "green", color: "#bbf7d0" }, { id: "gray", color: "#e2e8f0" },
];
const scopes = ["cell", "row", "column"];

const blank = (rows, cols, empty = "") => Array.from({ length: rows }, () => Array(cols).fill(empty));
const fresh = () => ({ cells: blank(4, 3), colors: blank(4, 3, null), header: true, size: "m" });
// Keeps the colour grid the same shape as the text grid (and repairs older saves).
const fit = (grid, rows, cols) =>
  Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => grid?.[r]?.[c] ?? null));

const load = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
    if (Array.isArray(saved?.cells) && saved.cells.length && Array.isArray(saved.cells[0])) {
      return { ...fresh(), ...saved, colors: fit(saved.colors, saved.cells.length, saved.cells[0].length) };
    }
  } catch {
    // Unreadable storage: start with an empty table.
  }
  return fresh();
};

// A small spreadsheet for the board: type in the cells, add or remove rows and
// columns where the cursor is, and paste a block copied from Excel or Sheets.
export default function TableTool() {
  const { t } = useI18n();
  const [table, setTable] = useState(load);
  const [active, setActive] = useState({ r: 0, c: 0 });
  const [confirmClear, setConfirmClear] = useState(false);
  const [scope, setScope] = useState("cell");
  useShare("tool:table", { table }, { table: setTable });
  const gridRef = useRef(null);
  const { cells, colors, header, size } = table;
  const rows = cells.length;
  const cols = cells[0].length;

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(table));
    } catch {
      // Kept for this visit only.
    }
  }, [table]);

  const setCells = (update) => setTable((current) => {
    const next = update(current.cells);
    return { ...current, cells: next, colors: fit(current.colors, next.length, next[0].length) };
  });
  // Row and column changes move the colours along with the text.
  const reshape = (update) => setTable((current) => ({
    ...current, cells: update(current.cells, ""), colors: update(current.colors, null),
  }));

  const paint = (color) => {
    const { r, c } = active;
    setTable((current) => ({
      ...current,
      colors: current.colors.map((row, ri) => row.map((value, ci) => {
        const hit = scope === "cell" ? ri === r && ci === c : scope === "row" ? ri === r : ci === c;
        return hit ? color : value;
      })),
    }));
    focusCell(r, c);
  };

  const focusCell = (r, c) => {
    requestAnimationFrame(() => gridRef.current?.querySelector(`[data-cell="${r}-${c}"]`)?.focus());
  };

  const setCell = (r, c, value) =>
    setCells((grid) => grid.map((row, ri) => (ri === r ? row.map((cell, ci) => (ci === c ? value : cell)) : row)));

  const addRow = () => {
    if (rows >= MAX_ROWS) return;
    const at = active.r + 1;
    reshape((grid, empty) => [...grid.slice(0, at), Array(cols).fill(empty), ...grid.slice(at)]);
    setActive({ r: at, c: active.c });
    focusCell(at, active.c);
  };

  const addColumn = () => {
    if (cols >= MAX_COLS) return;
    const at = active.c + 1;
    reshape((grid, empty) => grid.map((row) => [...row.slice(0, at), empty, ...row.slice(at)]));
    setActive({ r: active.r, c: at });
    focusCell(active.r, at);
  };

  const removeRow = () => {
    if (rows <= 1) return;
    reshape((grid) => grid.filter((_, ri) => ri !== active.r));
    const r = Math.min(active.r, rows - 2);
    setActive({ r, c: active.c });
    focusCell(r, active.c);
  };

  const removeColumn = () => {
    if (cols <= 1) return;
    reshape((grid) => grid.map((row) => row.filter((_, ci) => ci !== active.c)));
    const c = Math.min(active.c, cols - 2);
    setActive({ r: active.r, c });
    focusCell(active.r, c);
  };

  // A block copied from a spreadsheet arrives as tab- and newline-separated text:
  // spread it over the cells from here, growing the table as far as the limits allow.
  const paste = (event, r, c) => {
    const text = event.clipboardData.getData("text/plain");
    if (!/[\t\n]/.test(text.trim())) return;
    event.preventDefault();
    const block = text.replace(/\r/g, "").replace(/\n$/, "").split("\n").map((line) => line.split("\t"));
    setCells((grid) => {
      const needRows = Math.min(MAX_ROWS, Math.max(grid.length, r + block.length));
      const needCols = Math.min(MAX_COLS, Math.max(grid[0].length, c + Math.max(...block.map((line) => line.length))));
      const next = Array.from({ length: needRows }, (_, ri) =>
        Array.from({ length: needCols }, (_, ci) => grid[ri]?.[ci] ?? ""));
      block.forEach((line, dr) => line.forEach((value, dc) => {
        if (next[r + dr] && c + dc < needCols) next[r + dr][c + dc] = value.trim();
      }));
      return next;
    });
  };

  const onKeyDown = (event, r, c) => {
    const move = { ArrowUp: [-1, 0], ArrowDown: [1, 0], Enter: [event.shiftKey ? -1 : 1, 0] }[event.key];
    if (!move) return;
    event.preventDefault();
    let nr = r + move[0];
    if (nr >= rows && event.key === "Enter" && rows < MAX_ROWS) {
      // Enter on the last row starts a new one, like a spreadsheet.
      reshape((grid, empty) => [...grid, Array(cols).fill(empty)]);
    } else {
      nr = Math.max(0, Math.min(rows - 1, nr));
    }
    focusCell(nr, c + move[1]);
  };

  const fontSize = sizes.find((item) => item.id === size)?.rem ?? 1.35;

  return (
    <div className="tool-stack">
      <div className="table-wrap" style={{ fontSize: `${fontSize}rem` }}>
        <table className="board-table" ref={gridRef} aria-label={t("tool.table")}>
          <tbody>
            {cells.map((row, r) => (
              <tr key={r} data-header={header && r === 0}>
                {row.map((cell, c) => (
                  <td key={c} data-active={active.r === r && active.c === c}
                    style={colors[r]?.[c] ? { background: colors[r][c] } : undefined}>
                    <input
                      data-cell={`${r}-${c}`}
                      className="table-cell"
                      value={cell}
                      maxLength={200}
                      aria-label={t("table.cell", { row: r + 1, col: c + 1 })}
                      onFocus={() => setActive({ r, c })}
                      onChange={(event) => setCell(r, c, event.target.value)}
                      onPaste={(event) => paste(event, r, c)}
                      onKeyDown={(event) => onKeyDown(event, r, c)}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="tool-hint">{t("table.hint")}</p>
      <div className="tool-actions flex flex-wrap items-center gap-1.5">
        <button type="button" className="chip" onClick={addRow} disabled={rows >= MAX_ROWS}>
          <PiRowsPlusBottomBold aria-hidden="true" /> {t("table.addRow")}
        </button>
        <button type="button" className="chip" onClick={addColumn} disabled={cols >= MAX_COLS}>
          <PiColumnsPlusRightBold aria-hidden="true" /> {t("table.addColumn")}
        </button>
        <button type="button" className="chip" onClick={removeRow} disabled={rows <= 1}>
          <PiTrashBold aria-hidden="true" /> {t("table.removeRow")}
        </button>
        <button type="button" className="chip" onClick={removeColumn} disabled={cols <= 1}>
          <PiTrashBold aria-hidden="true" /> {t("table.removeColumn")}
        </button>
      </div>

      <div className="tool-actions flex flex-wrap items-center gap-1.5">
        <div className="flex gap-1" role="radiogroup" aria-label={t("table.colorScope")}>
          {scopes.map((id) => (
            <button key={id} type="button" role="radio" className="chip" aria-checked={scope === id} aria-pressed={scope === id}
              onClick={() => { setScope(id); focusCell(active.r, active.c); }}>
              {t(`table.scope.${id}`)}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label={t("table.fill")}>
          {fills.map(({ id, color }) => (
            <button key={id} type="button" className="color-swatch h-8 w-8" style={{ background: color }}
              aria-label={t("table.fillWith", { color: t(`table.color.${id}`) })} title={t(`table.color.${id}`)} onClick={() => paint(color)} />
          ))}
          <button type="button" className="color-swatch flex h-8 w-8 items-center justify-center bg-white text-slate-500"
            aria-label={t("table.noFill")} title={t("table.noFill")} onClick={() => paint(null)}>
            <PiDropSlashBold aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="tool-actions flex flex-wrap items-center gap-1.5">
        <button type="button" className="chip" role="switch" aria-checked={header} aria-pressed={header}
          onClick={() => setTable((current) => ({ ...current, header: !current.header }))}>
          {t("table.header")}
        </button>
        <div className="flex gap-1" role="radiogroup" aria-label={t("table.textSize")}>
          {sizes.map(({ id }) => (
            <button key={id} type="button" role="radio" className="chip" aria-checked={size === id} aria-pressed={size === id}
              title={t(`table.size.${id}`)} onClick={() => setTable((current) => ({ ...current, size: id }))}>
              <PiTextAaBold aria-hidden="true" className={id === "s" ? "text-sm" : id === "l" ? "text-xl" : "text-base"} />
              <span className="sr-only">{t(`table.size.${id}`)}</span>
            </button>
          ))}
        </div>
        <button type="button" className="chip ms-auto" onClick={() => setConfirmClear(true)}>
          <PiArrowCounterClockwiseBold aria-hidden="true" /> {t("table.clear")}
        </button>
      </div>

      <ConfirmDialog
          open={confirmClear}
          title={t("table.clearTitle")}
          message={t("table.clearMessage")}
          confirmLabel={t("table.clear")}
          cancelLabel={t("settings.cancel")}
          onConfirm={() => {
            setTable(fresh());
            setActive({ r: 0, c: 0 });
            setConfirmClear(false);
          }}
          onCancel={() => setConfirmClear(false)}
        />
    </div>
  );
}
