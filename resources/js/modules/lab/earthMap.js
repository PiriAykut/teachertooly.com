import { invert, rings } from "./visual/earth.js";
import { ANTARCTICA, CONTINENTS, PLACES } from "./visual/places.data.js";
import { drawn } from "./mapMaker.js";

// Pictures of the Earth's surface for a ball: coasts from the site's own world map, colours by
// rule (./earthFaces.js), clouds from noise. Canvases, each made once.

export const sheet = ({ width, height, data }) => { const one = document.createElement("canvas"); one.width = width; one.height = height; one.getContext("2d").putImageData(new ImageData(data, width, height), 0, 0); return one; };

let coasts = null;
// { TR: [[[lon, lat], …], …], … }: once for the page.
export const countries = () => (coasts ??= import("../../pages/admin/worldMap.data").then(({ COUNTRIES }) => Object.fromEntries(Object.entries(COUNTRIES).map(([id, path]) => [id, rings(path).map((ring) => ring.map(([x, y]) => invert(x, y)))])))
  .catch((error) => { coasts = null; throw error; }));
const south = Array.from({ length: ANTARCTICA.length / 2 }, (_, n) => [ANTARCTICA[2 * n], ANTARCTICA[2 * n + 1]]);
export const onSheet = (width) => (lon, lat) => [((lon + 180) / 360) * width, ((90 - lat) / 360) * width];
export function trace(pen, width, ring) {
  const at = onSheet(width);
  ring.forEach(([lon, lat], n) => { const [x, y] = at(lon, lat); if (n) pen.lineTo(x, y); else pen.moveTo(x, y); });
}
const ice = (pen, width) => { trace(pen, width, south); pen.lineTo(width, width / 2); pen.lineTo(0, width / 2); pen.closePath(); };

const made = {};
const once = (id, make) => (made[id] ??= make().catch((error) => { delete made[id]; throw error; }));
const fresh = (width) => { const one = document.createElement("canvas"); one.width = width; one.height = width / 2; return [one, one.getContext("2d")]; };
// `look`: "real", or "continents" as in a school atlas. 2048 × 1024.
export const earthSheet = (look = "real") => once(look, async () => {
  const [lands, soil, water] = await Promise.all([countries(), ...(look === "real" ? [drawn("ground"), drawn("sea")] : [])]), W = 2048, [land, pen] = fresh(W), [out, top] = fresh(W);
  pen.fillStyle = pen.strokeStyle = "#000";
  pen.lineWidth = 1.2;
  if (look === "real") {
    pen.beginPath();
    for (const list of Object.values(lands)) for (const ring of list) { trace(pen, W, ring); pen.closePath(); }
    ice(pen, W);
    pen.fill("nonzero");
    pen.stroke();
    pen.globalCompositeOperation = "source-in";
    pen.imageSmoothingQuality = "high";
    pen.drawImage(sheet(soil), 0, 0, W, W / 2);
    top.imageSmoothingQuality = "high";
    top.drawImage(sheet(water), 0, 0, W, W / 2);
    // Shallow water along the coasts.
    top.shadowColor = "rgb(96 176 196 / .75)";
    top.shadowBlur = 12;
    top.drawImage(land, 0, 0);
    top.shadowBlur = 0;
    top.shadowColor = "transparent";
    top.drawImage(land, 0, 0);
    return out;
  }
  top.fillStyle = "#7db9e6";
  top.fillRect(0, 0, W, W / 2);
  for (const [id, list] of Object.entries(lands)) {
    top.beginPath();
    for (const ring of list) { trace(top, W, ring); top.closePath(); }
    top.fillStyle = top.strokeStyle = CONTINENTS[PLACES[id].continent].color;
    top.lineWidth = 1.2;
    top.fill();
    top.stroke();
  }
  top.beginPath(); ice(top, W); top.fillStyle = "#f3f7fa"; top.fill();
  return out;
});
export const cloudSheet = () => once("clouds", async () => sheet(await drawn("clouds")));
