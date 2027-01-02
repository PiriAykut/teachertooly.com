import { has, keep, surface } from "./spaceMaps.js";

// The pictures of the Earth and the planets take a second or more to work out: helpers beside the
// page do it, so that nothing stands still. Where they cannot run, the page does it itself.
const MOST = Math.max(1, Math.min(3, (globalThis.navigator?.hardwareConcurrency || 2) - 1));
const waiting = [];
const asked = {};
let helpers = 0;

const own = async (id) => { const { faces } = await import("./earthFaces.js"); return faces[id] ? faces[id]() : surface(id); };
function hire() {
  let helper;
  try { helper = new Worker(new URL("./maps.worker.js", import.meta.url), { type: "module" }); } catch { for (const { id, done, fail } of waiting.splice(0)) own(id).then(done, fail); return; }
  helpers += 1;
  let job = null;
  // Without work it goes, and its memory with it.
  const next = () => { job = waiting.shift() ?? null; if (job) helper.postMessage({ id: job.id }); else { helpers -= 1; helper.terminate(); } };
  helper.onmessage = ({ data }) => { job.done(data.map); next(); };
  helper.onerror = (event) => {
    event.preventDefault?.();
    helpers -= 1;
    helper.terminate();
    if (job) own(job.id).then(job.done, job.fail);
    job = null;
    if (!helpers) for (const { id, done, fail } of waiting.splice(0)) own(id).then(done, fail);
  };
  next();
}
// The pixels of "ground", "sea", "clouds" or a planet.
export const drawn = (id) => (asked[id] ??= new Promise((done, fail) => {
  waiting.push({ id, done, fail });
  if (helpers < MOST) hire();
}).finally(() => { delete asked[id]; }));
// Makes surface(id) of ./spaceMaps.js ready for these planets.
export const prepare = (ids) => Promise.all(ids.filter((id) => !has(id)).map((id) => drawn(id).then((map) => keep(id, map))));
