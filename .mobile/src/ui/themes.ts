// The web's colour themes and the way it mixes each 50–950 scale (src/theme.js).
export const themes = [
  { id: "ocean", main: "#1d5fd1", dark: "#0f2f6b", accent: "#ffb020", ink: "#3d2a00" },
  { id: "teal", main: "#0b8fa3", dark: "#063b46", accent: "#ff7a59", ink: "#4a1606" },
  { id: "purple", main: "#5b45d6", dark: "#2a1f6e", accent: "#ff8a4c", ink: "#4a1d06" },
  { id: "lavender", main: "#7c6fd6", dark: "#2e2766", accent: "#ffd166", ink: "#3a2c00" },
  { id: "pink", main: "#d63a73", dark: "#4f0f2a", accent: "#2fb5a0", ink: "#06332b" },
  { id: "coral", main: "#e0503a", dark: "#5c1a10", accent: "#1aa58f", ink: "#06332b" },
  { id: "orange", main: "#e8590c", dark: "#3d1a05", accent: "#2563eb", ink: "#ffffff" },
  { id: "bordo", main: "#9b2f4e", dark: "#3b0f1d", accent: "#e8b04a", ink: "#3a2600" },
  { id: "green", main: "#0f6f5c", dark: "#0a2f29", accent: "#ffc94a", ink: "#0a2f29" },
  { id: "navy", main: "#1f2a44", dark: "#111827", accent: "#f5c443", ink: "#3a2a00" },
  { id: "lime", main: "#3f7d0e", dark: "#1c3606", accent: "#ff6b8a", ink: "#4a0a1c" },
  { id: "mono", main: "#111827", dark: "#000000", accent: "#ef4444", ink: "#ffffff" },
];

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a: string, b: string, amount: number) =>
  "#" + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * amount).toString(16).padStart(2, "0")).join("");

export function paletteOf(id: string | null) {
  const theme = themes.find((t) => t.id === id) ?? themes[0];
  const { main, dark } = theme;
  return {
    ...theme,
    brand: {
      50: mix(main, "#ffffff", 0.92), 100: mix(main, "#ffffff", 0.84), 200: mix(main, "#ffffff", 0.68),
      500: mix(main, "#ffffff", 0.1), 600: main, 700: mix(main, dark, 0.33), 800: mix(main, dark, 0.66),
      900: dark, 950: mix(dark, "#000000", 0.4),
    },
  };
}
export type Palette = ReturnType<typeof paletteOf>;

// The Tailwind slate shades the web uses.
export const slate = {
  50: "#f8fafc", 100: "#f1f5f9", 200: "#e2e8f0", 300: "#cbd5e1", 400: "#94a3b8",
  500: "#64748b", 600: "#475569", 700: "#334155", 800: "#1e293b", 900: "#0f172a",
};
