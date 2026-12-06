// What a shared thing becomes on the board. The YouTube and Spotify rules are the web
// tools' own (VideoPlayer.jsx, MusicPlayer.jsx), written without the URL class, which
// React Native only half has.
import { normalizeUrl } from "../board/items.ts";

export type Share =
  | { kind: "video"; url: string; title: string; video: { id: string; start: number } }
  | { kind: "music"; url: string; title: string; item: { kind: string; id: string } }
  | { kind: "web" | "link"; url: string; title: string }
  | { kind: "note"; text: string }
  | { kind: "image" }
  | { kind: "pdf"; title: string }
  | { kind: "unknown" };

export type Shared = { text?: string; subject?: string; mime?: string; file?: boolean; name?: string };

const parts = (url: string) => {
  const found = /^https?:\/\/(?:[^/?#@]*@)?([^/?#:]+)(?::\d+)?([^?#]*)(?:\?([^#]*))?/i.exec(url);
  if (!found) return null;
  const query = new Map((found[3] ?? "").split("&").map((pair) => pair.split("=") as [string, string]));
  return { host: found[1].toLowerCase(), path: found[2], query };
};

export function youTube(url: string): { id: string; start: number } | null {
  const at = parts(url);
  if (!at) return null;
  const host = at.host.replace(/^(www|m|music)\./, "");
  let id: string | undefined;
  if (host === "youtu.be") id = at.path.slice(1).split("/")[0];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    id = at.query.get("v") ?? /^\/(?:shorts|live|embed|v)\/([\w-]{11})/.exec(at.path)?.[1];
  }
  if (!id || !/^[\w-]{11}$/.test(id)) return null;
  const time = at.query.get("t") ?? at.query.get("start") ?? "0";
  const [, h = 0, m = 0, s = 0] = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(time) ?? [];
  return { id, start: Number(h) * 3600 + Number(m) * 60 + Number(s) };
}

export function spotify(url: string): { kind: string; id: string } | null {
  const at = parts(url);
  if (at?.host !== "open.spotify.com") return null;
  const found = /^\/(?:intl-[\w-]+\/)?(?:embed\/)?(track|album|playlist|episode|show|artist)\/([A-Za-z0-9]{22})/.exec(at.path);
  return found ? { kind: found[1], id: found[2] } : null;
}

export function classify({ text = "", subject = "", mime = "", file, name = "" }: Shared, fileText?: string | null): Share {
  if (file) {
    if (mime.startsWith("image/")) return { kind: "image" };
    if (mime === "application/pdf" || /\.pdf$/i.test(name)) return { kind: "pdf", title: name || subject.trim() };
    // A text file is read like shared text; other files wait in the inbox.
    return mime.startsWith("text/") && fileText?.trim() ? classify({ text: fileText, subject }) : { kind: "unknown" };
  }
  const body = text.trim() || subject.trim();
  if (!body) return { kind: "unknown" };
  const spoken = /spotify:(track|album|playlist|episode|show|artist):([A-Za-z0-9]{22})/.exec(body);
  const found = /https?:\/\/[^\s<>"]+/i.exec(body);
  // Punctuation after an address in a sentence is not part of it.
  const url = found && normalizeUrl(found[0].replace(/[.,;:!?)\]}'»”]+$/, ""));
  if (!url) {
    if (spoken) return { kind: "music", url: spoken[0], title: subject.trim(), item: { kind: spoken[1], id: spoken[2] } };
    const bare = normalizeUrl(body);
    return bare && /^(www\.|youtu\.be\/)/i.test(body) ? classify({ text: bare, subject }) : { kind: "note", text: body };
  }
  const around = body.replace(found![0], "").trim();
  // A passage that happens to hold an address is text to keep, not a page to open.
  if (around.length > 200) return { kind: "note", text: body };
  const title = subject.trim() || around.replace(/\s+/g, " ");
  const video = youTube(url);
  if (video) return { kind: "video", url, title, video };
  const item = spotify(url);
  if (item) return { kind: "music", url, title, item };
  // Another site rarely lets the board read its file, so a PDF address stays a link card.
  return { kind: parts(url)?.path.toLowerCase().endsWith(".pdf") ? "link" : "web", url, title };
}
