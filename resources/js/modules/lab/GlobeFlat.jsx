/* eslint-disable react/prop-types */
import { useEffect, useMemo, useRef, useState } from "react";
import { useRemoteLook } from "../kit/bus";
import useHands from "../kit/hands";
import { lookWords, useKitWords } from "../kit/ui";
import { earthSheet } from "./earthMap";
import { LINES } from "./globeLines";
import { seenAt, turnedBy, vector } from "./visual/earth";
import { clamp } from "./visual/sound";
import { ANTARCTICA, CONTINENTS, OCEANS, PLACES } from "./visual/places.data";
import { inDegrees } from "./visual/useEarth";
import { pick } from "../../words";

// The flat map, and the globe as a drawing where there is no 3D.
const SIZE = { globe: [600, 420], flat: [720, 360] };
const south = Array.from({ length: ANTARCTICA.length / 2 }, (_, n) => [ANTARCTICA[2 * n], ANTARCTICA[2 * n + 1]]);

// Draws everything; lon, lat: the middle of the view; sun: where it is overhead.
function paint(canvas, { s, lon, lat, sun, countries, sheet, w, lang }) {
  const ctx = canvas.getContext?.("2d");
  if (!ctx) return;
  const [W, H] = SIZE[s.shape];
  const ratio = canvas.width / W;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const globe = s.shape === "globe";
  const r = (H / 2 - 12) * s.zoom;
  const turn = turnedBy(lon, lat);
  const flat = (a, b) => [((a + 180) / 360) * W, ((90 - b) / 180) * H, 1];
  // Behind the edge a point is drawn on the edge itself, so that coasts close along it.
  const at = globe ? (a, b) => {
    const [x, y, z] = turn(a, b);
    if (z >= 0) return [W / 2 + x * r, H / 2 + y * r, z];
    const far = Math.hypot(x, y) || 1;
    return [W / 2 + (x / far) * r, H / 2 + (y / far) * r, z];
  } : flat;
  const disc = () => { ctx.beginPath(); if (globe) ctx.arc(W / 2, H / 2, r, 0, 2 * Math.PI); else ctx.rect(0, 0, W, H); };
  ctx.save();
  if (globe) { ctx.beginPath(); ctx.roundRect(0, 0, W, H, 16); ctx.clip(); ctx.fillStyle = "#0b1b33"; ctx.fillRect(0, 0, W, H); }
  disc();
  ctx.clip();
  const sea = globe ? ctx.createRadialGradient(W / 2 - r * 0.35, H / 2 - r * 0.4, r * 0.1, W / 2, H / 2, r) : null;
  if (sea) { sea.addColorStop(0, "#9fd0f5"); sea.addColorStop(1, "#4b93cf"); }
  ctx.fillStyle = sea ?? "#a9d3f2";
  ctx.fillRect(0, 0, W, H);

  const area = (ring, fill, close = null) => {
    let seen = !globe;
    ctx.beginPath();
    ring.forEach(([a, b], n) => { const [x, y, z] = at(a, b); if (z > 0) seen = true; if (n) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
    if (close) close();
    if (!seen) return;
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };
  const edge = (points, color, wide, dash = []) => {
    ctx.beginPath();
    let on = false;
    points.forEach(([a, b], n) => {
      const [x, y, z] = at(a, b);
      // The cut at 180° is in the data, not on the Earth.
      const cut = n > 0 && Math.abs(Math.abs(a) - 180) < 0.35 && Math.abs(Math.abs(points[n - 1][0]) - 180) < 0.35;
      if (z <= 0 || cut) { on = z > 0; if (on) ctx.moveTo(x, y); return; }
      if (on) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      on = true;
    });
    ctx.setLineDash(dash);
    ctx.strokeStyle = color;
    ctx.lineWidth = wide;
    ctx.stroke();
    ctx.setLineDash([]);
  };
  // The flat map can wear the same picture as the 3D globe.
  const real = !globe && sheet;
  if (real) { ctx.imageSmoothingQuality = "high"; ctx.drawImage(sheet, 0, 0, W, H); }
  if (!real) area(south, "#f8fafc", globe ? null : () => { ctx.lineTo(W, H); ctx.lineTo(0, H); });
  if (!real) edge(south, "#94a3b8", 0.8);
  for (const [id, list] of Object.entries(countries)) {
    const color = CONTINENTS[PLACES[id].continent].color;
    for (const ring of list) {
      if (!real) area(ring, color);
      if (!real || s.borders) edge([...ring, ring[0]], s.borders ? "#ffffff" : color, s.borders ? 0.9 : 0.8);
    }
  }
  const along = (b) => Array.from({ length: 121 }, (_, n) => [-180 + n * 3, b]);
  const upright = (a) => Array.from({ length: 61 }, (_, n) => [a, -90 + n * 3]);
  if (s.grid) {
    for (let a = -180; a < 180; a += 30) edge(upright(a), "rgb(15 23 42 / .32)", a === 0 ? 2 : 1);
    for (let b = -60; b <= 60; b += 30) edge(along(b), "rgb(15 23 42 / .32)", 1);
  }
  if (s.circles) for (const [id, b, color] of LINES) edge(along(b), color, id === "equator" ? 2.4 : 1.7, id === "equator" ? [] : [7, 5]);
  if (s.shade) {
    // The dark side, soft at its edge (twilight, down to 18° below the horizon).
    const [cols, rows] = globe ? [168, 168] : [180, 90];
    const dark = document.createElement("canvas");
    dark.width = cols;
    dark.height = rows;
    const pen = dark.getContext("2d");
    const image = pen.createImageData(cols, rows);
    const [sx, sy, sz] = turn(...sun);
    const star = vector(...sun);
    for (let j = 0; j < rows; j += 1) {
      for (let i = 0; i < cols; i += 1) {
        let lit;
        if (globe) {
          const [x, y] = [((i + 0.5) / cols) * 2 - 1, ((j + 0.5) / rows) * 2 - 1];
          const d = x * x + y * y;
          lit = d >= 1 ? (x * sx + y * sy) / Math.sqrt(d) : x * sx + y * sy + Math.sqrt(1 - d) * sz;
        } else {
          const p = vector(((i + 0.5) / cols) * 360 - 180, 90 - ((j + 0.5) / rows) * 180);
          lit = p[0] * star[0] + p[1] * star[1] + p[2] * star[2];
        }
        image.data[(j * cols + i) * 4] = 4;
        image.data[(j * cols + i) * 4 + 1] = 12;
        image.data[(j * cols + i) * 4 + 2] = 38;
        image.data[(j * cols + i) * 4 + 3] = 178 * clamp(0.12 - lit / 0.31, 0, 1);
      }
    }
    pen.putImageData(image, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    if (globe) ctx.drawImage(dark, W / 2 - r, H / 2 - r, 2 * r, 2 * r);
    else ctx.drawImage(dark, 0, 0, W, H);
  }
  if (s.shade) {
    const [x, y, z] = at(...sun);
    if (z > 0) { ctx.beginPath(); ctx.arc(x, y, 9, 0, 2 * Math.PI); ctx.fillStyle = "#fde047"; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = "#a16207"; ctx.stroke(); for (let n = 0; n < 8; n += 1) { const t = (n * Math.PI) / 4; ctx.beginPath(); ctx.moveTo(x + 13 * Math.cos(t), y + 13 * Math.sin(t)); ctx.lineTo(x + 18 * Math.cos(t), y + 18 * Math.sin(t)); ctx.stroke(); } }
  }
  if (s.spot) {
    const [x, y, z] = at(...s.spot);
    if (z > 0) { ctx.beginPath(); ctx.arc(x, y - 16, 9, Math.PI * 0.8, Math.PI * 2.2); ctx.lineTo(x, y); ctx.closePath(); ctx.fillStyle = "#dc2626"; ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke(); ctx.beginPath(); ctx.arc(x, y - 16, 3.5, 0, 2 * Math.PI); ctx.fillStyle = "#fff"; ctx.fill(); }
  }
  ctx.restore();
  // Names last, so that the edge of the globe does not cut them; none over another.
  const family = getComputedStyle(canvas).fontFamily;
  const taken = [];
  const write = (text, x, y, font, size, color) => {
    const list = text.split("\n");
    ctx.font = `${font} ${size}px ${family}`;
    const wide = Math.max(...list.map((line) => ctx.measureText(line).width)) / 2 + 3;
    const box = [x - wide, y - size, x + wide, y + (list.length - 1) * size * 1.1 + 4];
    if (box[0] < 2 || box[2] > W - 2 || box[1] < 0 || box[3] > H || taken.some((other) => box[0] < other[2] && box[2] > other[0] && box[1] < other[3] && box[3] > other[1])) return;
    taken.push(box);
    ctx.textAlign = "center";
    ctx.lineJoin = "round";
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "rgb(255 255 255 / .85)";
    ctx.fillStyle = color;
    list.forEach((line, n) => { ctx.strokeText(line, x, y + n * size * 1.1); ctx.fillText(line, x, y + n * size * 1.1); });
  };
  if (s.names) {
    for (const [list, color, size, font] of [[CONTINENTS, "#0f172a", 16, "700"], [OCEANS, "#1e3a8a", 14, "italic 600"]]) {
      for (const one of Object.values(list)) {
        const [x, y, z] = at(...one.at);
        if (z >= 0.4) write(pick(one, lang).replace(" ", "\n"), x, y, font, size, color);
      }
    }
  }
  if (s.circles) {
    for (const [id, b, color] of LINES) {
      for (const shift of globe ? [-34, 34, -12] : [-150 - lon]) { const [x, y, z] = at(lon + shift, b); const before = taken.length; if (z > 0.25) write(w(id), x, y - 5, "600", 12, color); if (taken.length > before) break; }
    }
  }
}

export default function GlobeFlat({ s, act, w, lang, earth, lon, sun, running, watching, onHome }) {
  const canvas = useRef(null);
  const held = useRef(null);
  const [, redraw] = useState(0);
  const [sheet, setSheet] = useState(null);
  const countries = useMemo(() => inDegrees(earth), [earth]);
  const [W, H] = SIZE[s.shape];
  const real = s.shape === "flat" && s.look === "real";
  useEffect(() => {
    let gone = false;
    if (real) earthSheet("real").then((one) => { if (!gone) setSheet(one); }, () => {});
    return () => { gone = true; };
  }, [real]);
  useEffect(() => { if (canvas.current) paint(canvas.current, { s, lon, lat: s.lat, sun, countries, sheet: real ? sheet : null, w, lang }); });
  useEffect(() => { document.fonts?.ready?.then(() => redraw((n) => n + 1)); }, []);
  const placeAt = (x, y) => (s.shape === "flat" ? [(x / W) * 360 - 180, 90 - (y / H) * 180] : seenAt((x - W / 2) / ((H / 2 - 12) * s.zoom), (y - H / 2) / ((H / 2 - 12) * s.zoom), lon, s.lat));
  const where = (event) => { const box = canvas.current.getBoundingClientRect(); return [((event.clientX - box.left) / box.width) * W, ((event.clientY - box.top) / box.height) * H]; };
  // The flat map leaves this to the tool's frame (<Stage>).
  const k = useKitWords();
  const look = watching || s.shape === "flat" ? null : {
    level: s.zoom, turns: "only", words: lookWords(k), from: () => ({ lon, lat: s.lat, zoom: s.zoom }), limit: (start, by) => clamp(start.zoom * by, 1, 4) / start.zoom, home: onHome,
    move: (start, { dx, dy, by }) => {
      const zoom = clamp(start.zoom * by, 1, 4), turn = (62 * H) / ((H / 2 - 12) * zoom);
      act("zoom", zoom);
      if (!running) act("turn", { lon: start.lon - dx * turn, lat: start.lat + dy * turn });
    },
  };
  useRemoteLook("globe", look);
  const hands = useHands(look);
  const pointers = watching ? {} : {
    onPointerDown: (event) => {
      if (event.button > 0 || !event.isPrimary) return;
      const [x, y] = where(event);
      event.currentTarget.setPointerCapture(event.pointerId);
      held.current = { x, y, lon, lat: s.lat, far: false };
    },
    onPointerMove: (event) => {
      const from = held.current;
      if (!from) return;
      const [x, y] = where(event);
      if (!from.far && Math.hypot(x - from.x, y - from.y) < 6) return;
      from.far = true;
      if (s.shape === "flat") return;
      if (running) act("run");
      const k = 62 / ((H / 2 - 12) * s.zoom);
      act("turn", { lon: from.lon - (x - from.x) * k, lat: from.lat + (y - from.y) * k });
    },
    onPointerUp: () => {
      const from = held.current;
      held.current = null;
      if (from && !from.far) act("spot", placeAt(from.x, from.y));
    },
    onPointerCancel: () => { held.current = null; },
    onKeyDown: (event) => {
      const way = { ArrowLeft: [-6, 0], ArrowRight: [6, 0], ArrowUp: [0, 6], ArrowDown: [0, -6] }[event.key];
      if (way) { event.preventDefault(); act("turn", { lon: lon + way[0], lat: s.lat + way[1] }); } else if (event.key === "Enter") act("spot", [lon, s.lat]);
    },
  };
  // The flat map is looked at closer by enlarging it: it is drawn finer.
  const fine = s.shape === "flat" ? 3 : 2;
  return <div ref={hands}><canvas ref={canvas} width={W * fine} height={H * fine} className="lab-globe" role="img" aria-label={w("drawing")} tabIndex={watching ? undefined : 0} data-flat={s.shape === "flat" || undefined} {...pointers} /></div>;
}
