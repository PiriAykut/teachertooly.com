// Light as three parts: how much red, green and blue there is in it (0–1).
export const filters = { none: [1, 1, 1], red: [1, 0, 0], green: [0, 1, 0], blue: [0, 0, 1], yellow: [1, 1, 0], cyan: [0, 1, 1], magenta: [1, 0, 1] };
// What part of each the thing throws back.
export const things = { tomato: [0.95, 0.08, 0.05], leaf: [0.1, 0.72, 0.12], banana: [1, 0.85, 0.06], ball: [0.06, 0.22, 0.95], shirt: [1, 1, 1], hat: [0.05, 0.05, 0.05] };
export const through = (light, part) => light.map((one, n) => one * part[n]);
export const ink = (light, shade = 1) => `rgb(${light.map((one) => Math.round(Math.min(1, Math.max(0, one * shade)) * 255)).join(" ")})`;
// A name for what the eye sees.
export function nameOf(light) {
  const [r, g, b] = light;
  const top = Math.max(r, g, b);
  if (top < 0.13) return "black";
  const [x, y, z] = [r / top, g / top, b / top];
  const low = Math.min(x, y, z);
  if (low > 0.8) return top > 0.8 ? "white" : "grey";
  const flat = [x, y, z].map((one) => (one - low) / (1 - low));
  const [p, q, s] = flat;
  const main = p === 1 ? (q > 0.68 ? "yellow" : q > 0.3 ? "orange" : s > 0.75 ? "magenta" : s > 0.35 ? "pink" : "red") : q === 1 ? (p > 0.68 ? "yellow" : s > 0.6 ? "cyan" : "green") : (p > 0.75 ? "magenta" : p > 0.3 ? "purple" : q > 0.75 ? "cyan" : q > 0.35 ? "sky" : "blue");
  return main;
}
export const targets = [[100, 100, 0], [0, 100, 100], [100, 0, 100], [100, 50, 0], [50, 0, 100], [100, 50, 50], [0, 50, 100], [50, 50, 50], [50, 100, 0], [100, 100, 50]];
export const nearness = (a, b) => Math.max(0, Math.round(100 - a.reduce((sum, one, n) => sum + Math.abs(one - b[n]), 0) * 0.6));
