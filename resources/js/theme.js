import { useSyncExternalStore } from "react";

// Color themes. Each needs only a main color, a deep shade and an accent; the full
// 50–950 scale the interface uses is mixed from them, so adding a theme is one line.
// `ink` is the text color that reads on the accent.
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

const DEFAULT = "ocean";
const storageKey = "ftt-theme";

const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (rgb) => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
const mix = (a, b, amount) => toRgb(a).map((v, i) => v + (toRgb(b)[i] - v) * amount);

// 50–500 lighten toward white, 700–800 deepen toward the theme's own dark, 950 toward black.
const scaleOf = ({ main, dark }) => ({
  50: mix(main, "#ffffff", 0.92),
  100: mix(main, "#ffffff", 0.84),
  200: mix(main, "#ffffff", 0.68),
  300: mix(main, "#ffffff", 0.48),
  400: mix(main, "#ffffff", 0.26),
  500: mix(main, "#ffffff", 0.1),
  600: toRgb(main),
  700: mix(main, dark, 0.33),
  800: mix(main, dark, 0.66),
  900: toRgb(dark),
  950: mix(dark, "#000000", 0.4),
});

const withScale = (theme) => {
  const scale = scaleOf(theme);
  return { ...theme, scale: Object.fromEntries(Object.entries(scale).map(([step, rgb]) => [step, toHex(rgb)])), rgb: scale };
};

const find = (id) => withScale(themes.find((theme) => theme.id === id) ?? themes.find((theme) => theme.id === DEFAULT));

// The browser tab icon follows the theme too.
const faviconOf = (theme) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="120" fill="${theme.main}"/><path fill="#fff" d="M96 144h176v64h-56v176h-64V208H96z"/><path fill="#fff" d="M240 224h176v64h-56v96h-64v-96h-56z"/><circle fill="#ffc83d" cx="372" cy="166" r="32"/></svg>`)}`;

const apply = (theme) => {
  const root = document.documentElement.style;
  for (const [step, rgb] of Object.entries(theme.rgb)) root.setProperty(`--brand-${step}`, rgb.map(Math.round).join(" "));
  root.setProperty("--sun", toRgb(theme.accent).join(" "));
  root.setProperty("--sun-ink", toRgb(theme.ink).join(" "));
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme.main);
  const icon = document.querySelector('link[rel="icon"][type="image/svg+xml"]');
  if (icon) icon.href = faviconOf(theme);
};

let current = find((() => {
  try {
    return localStorage.getItem(storageKey);
  } catch {
    return null;
  }
})());
apply(current);

// Lab and Studio have colours of their own while they are open; the teacher's choice stays
// and is back on Board.
let over = null;
export const setModuleTheme = (theme) => {
  if ((over?.id ?? null) === (theme?.id ?? null)) return;
  over = theme && withScale(theme);
  apply(over ?? current);
};

const listeners = new Set();

export const setTheme = (id) => {
  current = find(id);
  apply(over ?? current);
  try {
    localStorage.setItem(storageKey, current.id);
  } catch {
    // Applied for this visit even if it can't be remembered.
  }
  listeners.forEach((listener) => listener());
};

export const useTheme = () => useSyncExternalStore((listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
}, () => current);
