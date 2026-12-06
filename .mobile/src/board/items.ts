// Board entries as the web draws them. Positions are the board's pixels; until the board
// publishes its size, new things go near its upper left, a step apart.
export const noteColors = ["#fde68a", "#fbcfe8", "#bae6fd", "#bbf7d0", "#ddd6fe", "#fed7aa"];

const spot = (n: number) => ({ x: 160 + (n % 5) * 40, y: 140 + (n % 5) * 40 });

export const newNote = (text: string, color: string, n: number) => ({
  ...spot(n), size: 220, color, tilt: (n % 5) - 2, text,
});
export const newText = (text: string, n: number) => ({
  ...spot(n), text, width: 320, fontSize: 32, fontId: "clear", color: "#1e293b", background: null,
});
export const newLink = (url: string, title: string, n: number) => ({ ...spot(n), url, title: title.slice(0, 60) });

// Media windows sit two across, so several are seen at once.
const place = (n: number) => ({ x: 80 + (n % 2) * 480 + Math.floor(n / 4) * 30, y: 110 + (Math.floor(n / 2) % 2) * 300 + Math.floor(n / 4) * 30 });
export function newMedia(content: { type: "youtube" | "spotify" | "web" | "pdf" } & Record<string, unknown>, title: string, there: { value: { x: number; y: number } }[]) {
  // The first free place, so a new window never lands exactly on one that is there.
  let n = 0;
  while (there.some(({ value }) => value.x === place(n).x && value.y === place(n).y)) n += 1;
  return { ...place(n), w: content.type === "pdf" ? 460 : 420, ...content, title: title.slice(0, 80) };
}

// Same rule as the web's utils/url.js: only http(s), so "javascript:" can't get through.
export function normalizeUrl(input: string): string | null {
  const text = input.trim();
  if (!text || /\s/.test(text)) return null;
  const full = /^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`;
  const found = /^https?:\/\/(?:[^/?#@]*@)?([^/?#:]+)(:\d+)?([/?#].*)?$/i.exec(full);
  if (!found || (!found[1].includes(".") && found[1] !== "localhost")) return null;
  return full;
}
