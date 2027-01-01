/* global process */
// Makes public/models/body-*.glb (the human body of the Anatomy tool) out of BodyParts3D meshes:
//   node scripts/anatomy-model.mjs <folder with the sources> <folder with node_modules> [one file, such as skin]
// Sources: anatomy-male.glb saved as male.glb (github.com/MervinR07/open-anatomy-3d) and, for what
// it lacks, FMA<id>.stl (github.com/Kevin-Mattheus-Moerman/BodyParts3D). Needed there, not in this
// project: @gltf-transform/core, @gltf-transform/extensions, meshoptimizer.
// BodyParts3D, (c) The Database Center for Life Science, CC BY 4.0. Changed: parts joined, smoothed
// and thinned out; the spinal cord, body nerves and kidney vessels are our own simple tubes.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [from, modules] = process.argv.slice(2).map((path) => resolve(path));
const need = createRequire(join(modules, "x.js"));
const load = (name) => import(pathToFileURL(need.resolve(name)));
const [{ Document, NodeIO }, { ALL_EXTENSIONS, EXTMeshoptCompression, KHRMeshQuantization }, { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier }] = await Promise.all(["@gltf-transform/core", "@gltf-transform/extensions", "meshoptimizer"].map(load));
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });

// A mesh here is { p: [x, y, z, …], i: [a, b, c, …] } in metres: y up, z to the front.
function weld({ p, i }, step = 1e-5) {
  const seen = new Map(), at = [], out = [];
  for (let n = 0; n < p.length; n += 3) {
    const key = `${Math.round(p[n] / step)},${Math.round(p[n + 1] / step)},${Math.round(p[n + 2] / step)}`;
    if (!seen.has(key)) { seen.set(key, out.length / 3); out.push(p[n], p[n + 1], p[n + 2]); }
    at.push(seen.get(key));
  }
  const tris = [];
  for (let n = 0; n < i.length; n += 3) { const [a, b, c] = [at[i[n]], at[i[n + 1]], at[i[n + 2]]]; if (a !== b && b !== c && a !== c) tris.push(a, b, c); }
  return { p: out, i: tris };
}
const join2 = (list) => list.reduce((all, one) => { const base = all.p.length / 3; for (const v of one.p) all.p.push(v); for (const v of one.i) all.i.push(v + base); return all; }, { p: [], i: [] });
function thin(mesh, wanted) {
  if (mesh.i.length / 3 <= wanted) return mesh;
  const [index] = MeshoptSimplifier.simplify(new Uint32Array(mesh.i), new Float32Array(mesh.p), 3, wanted * 3, 0.02, []);
  const used = new Map(), p = [], i = [];
  for (const v of index) { if (!used.has(v)) { used.set(v, p.length / 3); p.push(mesh.p[v * 3], mesh.p[v * 3 + 1], mesh.p[v * 3 + 2]); } i.push(used.get(v)); }
  return { p, i };
}
// Loop subdivision: a coarse part gets a round surface.
function smooth({ p, i }) {
  const edges = new Map(), count = p.length / 3, around = Array.from({ length: count }, () => new Set()), rim = Array.from({ length: count }, () => []);
  const key = (a, b) => (a < b ? a * count + b : b * count + a);
  for (let n = 0; n < i.length; n += 3) for (let k = 0; k < 3; k++) {
    const [a, b, c] = [i[n + k], i[n + (k + 1) % 3], i[n + (k + 2) % 3]];
    const id = key(a, b);
    if (!edges.has(id)) edges.set(id, { a, b, far: [] });
    edges.get(id).far.push(c); around[a].add(b); around[b].add(a);
  }
  for (const { a, b, far } of edges.values()) if (far.length === 1) { rim[a].push(b); rim[b].push(a); }
  const out = [];
  for (let v = 0; v < count; v++) for (let d = 0; d < 3; d++) {
    const own = p[v * 3 + d];
    if (rim[v].length === 2) out.push(own * 0.75 + (p[rim[v][0] * 3 + d] + p[rim[v][1] * 3 + d]) / 8);
    else if (rim[v].length) out.push(own);
    else { const n = around[v].size, beta = n === 3 ? 3 / 16 : 3 / (8 * n); let sum = 0; for (const o of around[v]) sum += p[o * 3 + d]; out.push(own * (1 - n * beta) + sum * beta); }
  }
  for (const edge of edges.values()) {
    edge.at = out.length / 3;
    for (let d = 0; d < 3; d++) out.push(edge.far.length === 2 ? (p[edge.a * 3 + d] + p[edge.b * 3 + d]) * 3 / 8 + (p[edge.far[0] * 3 + d] + p[edge.far[1] * 3 + d]) / 8 : (p[edge.a * 3 + d] + p[edge.b * 3 + d]) / 2);
  }
  const tris = [];
  for (let n = 0; n < i.length; n += 3) { const [a, b, c] = [i[n], i[n + 1], i[n + 2]], [x, y, z] = [edges.get(key(a, b)).at, edges.get(key(b, c)).at, edges.get(key(c, a)).at]; tris.push(a, x, z, x, b, y, z, y, c, x, y, z); }
  return { p: out, i: tris };
}
// Every vertex moves towards its neighbours and partly back (Taubin): stairs of the scan go.
function iron(mesh, rounds) {
  const near = Array.from({ length: mesh.p.length / 3 }, () => new Set());
  for (let n = 0; n < mesh.i.length; n += 3) for (let k = 0; k < 3; k++) { const [a, b] = [mesh.i[n + k], mesh.i[n + (k + 1) % 3]]; near[a].add(b); near[b].add(a); }
  let p = mesh.p;
  for (let round = 0; round < rounds * 2; round++) {
    const by = round % 2 ? -0.53 : 0.5, was = p;
    p = was.map((v, n) => { const own = near[(n / 3) | 0]; if (!own.size) return v; let sum = 0; for (const o of own) sum += was[o * 3 + n % 3]; return v + (sum / own.size - v) * by; });
  }
  return { p, i: mesh.i };
}
// A tube through points, thinner towards its end.
function tube(points, r, end = r * 0.6, sides = 8) {
  const at = (t) => { const n = points.length - 1, k = Math.min(n - 1, Math.floor(t * n)), u = t * n - k, [a, b, c, d] = [points[Math.max(0, k - 1)], points[k], points[k + 1], points[Math.min(n, k + 2)]]; return [0, 1, 2].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u ** 3)); };
  const steps = (points.length - 1) * 6, p = [], i = [], unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  for (let s = 0; s <= steps; s++) {
    const here = at(s / steps), before = at(Math.max(0, s - 0.5) / steps), after = at(Math.min(steps, s + 0.5) / steps), way = unit(after.map((v, k) => v - before[k]));
    const u = unit(cross(way, Math.abs(way[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), v = cross(way, u), wide = r + (end - r) * (s / steps);
    for (let k = 0; k < sides; k++) { const a = k / sides * 2 * Math.PI; p.push(...here.map((x, j) => x + (u[j] * Math.cos(a) + v[j] * Math.sin(a)) * wide)); }
    if (s) for (let k = 0; k < sides; k++) { const a = (s - 1) * sides + k, b = (s - 1) * sides + (k + 1) % sides; i.push(a, b, a + sides, b, b + sides, a + sides); }
  }
  return { p, i };
}
// Part of a surface drawn tight like a cloth over its own edge (the figure is for classrooms of every age).
function calm(mesh, where, rounds = 1500) {
  const p = [...mesh.p], near = Array.from({ length: p.length / 3 }, () => new Set()), inside = [];
  for (let n = 0; n < mesh.i.length; n += 3) for (let k = 0; k < 3; k++) { const [a, b] = [mesh.i[n + k], mesh.i[n + (k + 1) % 3]]; near[a].add(b); near[b].add(a); }
  for (let v = 0; v < near.length; v++) if (where(p[v * 3], p[v * 3 + 1], p[v * 3 + 2])) inside.push(v);
  for (let round = 0; round < rounds; round++) for (const v of inside) for (let d = 0; d < 3; d++) { let sum = 0; for (const o of near[v]) sum += p[o * 3 + d]; p[v * 3 + d] = sum / near[v].size; }
  return { p, i: mesh.i };
}
const both = (make) => join2([1, -1].map(make));

const source = await io.read(join(from, "male.glb"));
const all = {};
for (const node of source.getRoot().listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  const m = node.getWorldMatrix(), q = [], list = mesh.listPrimitives().map((prim) => {
    const a = prim.getAttribute("POSITION"), p = [];
    for (let n = 0; n < a.getCount(); n++) { a.getElement(n, q); for (let d = 0; d < 3; d++) p.push(m[d] * q[0] + m[4 + d] * q[1] + m[8 + d] * q[2] + m[12 + d]); }
    return { p, i: [...prim.getIndices().getArray()] };
  });
  all[node.getName()] = weld(join2(list));
}
function stl(id, place) {
  const b = readFileSync(join(from, `FMA${id}.stl`)), p = [], i = [];
  for (let n = 0, count = b.readUInt32LE(80); n < count; n++) for (let v = 0; v < 3; v++) { const o = 96 + n * 50 + v * 12; i.push(p.length / 3); p.push(...place(b.readFloatLE(o), b.readFloatLE(o + 4), b.readFloatLE(o + 8))); }
  return weld({ p, i }, 5e-5);
}
// The older release stands a little differently: fitted at the jaw and at the hip bones.
const head = (x, y, z) => [x * 1.043e-3, 1.5421 + (z - 1475.6) * 1.0425e-3, 0.0313 - (y + 139.25) * 1.039e-3];
const belly = (x, y, z) => [x * 1.08e-3, 0.933 + (z - 862.8) * 0.994e-3, -(y + 110) * 1e-3];
const faces = [46759, 46760, 46782, 46783, 46785, 46786, 46812, 46813, 46841, 49001, 49002, 49004, 49005];
const cut = ({ p, i }, keep) => { const tris = []; for (let n = 0; n < i.length; n += 3) if ([0, 1, 2].every((k) => keep(p[i[n + k] * 3], p[i[n + k] * 3 + 1], p[i[n + k] * 3 + 2]))) tris.push(i[n], i[n + 1], i[n + 2]); return weld({ p, i: tris }); };

// The canal of the spine, read off the vertebrae: [height, depth].
const cord = [[1.535, -0.037], [1.5, -0.033], [1.47, -0.031], [1.44, -0.033], [1.41, -0.038], [1.38, -0.043], [1.35, -0.048], [1.32, -0.051], [1.29, -0.053], [1.26, -0.053], [1.23, -0.051], [1.2, -0.047], [1.17, -0.041], [1.14, -0.035], [1.11, -0.031]].map(([y, z]) => [0, y, z]);
const zAt = (y) => cord.reduce((best, one) => (Math.abs(one[1] - y) < Math.abs(best[1] - y) ? one : best))[2];
const arm = (k) => [[0.012 * k, 1.44, zAt(1.44)], [0.08 * k, 1.41, -0.03], [0.14 * k, 1.37, -0.035], [0.17 * k, 1.26, -0.035], [0.195 * k, 1.13, -0.03]];
const nerves = {
  armN: both((k) => join2([tube(arm(k), 0.0032, 0.0026), ...[[1.47, 0.01], [1.42, -0.01], [1.4, -0.02]].map(([y, z]) => tube([[0.008 * k, y, zAt(y)], [0.045 * k, y - 0.01, z - 0.02], [0.1 * k, 1.398, -0.032]], 0.0022)),
    tube([[0.195 * k, 1.13, -0.03], [0.225 * k, 1.03, -0.005], [0.255 * k, 0.93, 0.02], [0.27 * k, 0.86, 0.045], [0.275 * k, 0.78, 0.065]], 0.0026, 0.0012),
    tube([[0.17 * k, 1.26, -0.035], [0.215 * k, 1.13, -0.04], [0.25 * k, 1.03, -0.01], [0.285 * k, 0.92, 0.015], [0.3 * k, 0.82, 0.045]], 0.0024, 0.0012),
    tube([[0.27 * k, 0.86, 0.045], [0.255 * k, 0.82, 0.07], [0.245 * k, 0.8, 0.08]], 0.0014), tube([[0.285 * k, 0.9, 0.022], [0.295 * k, 0.82, 0.055], [0.29 * k, 0.76, 0.07]], 0.0014)])),
  legN: both((k) => join2([tube([[0.01 * k, 1.06, zAt(1.1)], [0.04 * k, 0.97, -0.065], [0.07 * k, 0.9, -0.06], [0.085 * k, 0.8, -0.04], [0.08 * k, 0.65, -0.03], [0.078 * k, 0.5, -0.035]], 0.0048, 0.0036),
    tube([[0.078 * k, 0.5, -0.035], [0.08 * k, 0.4, -0.04], [0.085 * k, 0.25, -0.035], [0.085 * k, 0.1, -0.03], [0.09 * k, 0.04, 0], [0.105 * k, 0.025, 0.07]], 0.0032, 0.0014),
    tube([[0.078 * k, 0.5, -0.035], [0.105 * k, 0.43, -0.03], [0.112 * k, 0.35, -0.005], [0.108 * k, 0.2, 0.005], [0.105 * k, 0.08, 0.02], [0.115 * k, 0.05, 0.08]], 0.0026, 0.0012),
    tube([[0.01 * k, 1.1, zAt(1.1)], [0.05 * k, 1.02, -0.02], [0.075 * k, 0.93, 0.03], [0.085 * k, 0.8, 0.03], [0.07 * k, 0.62, 0.015], [0.06 * k, 0.45, 0]], 0.0032, 0.0014),
    tube([[0.075 * k, 0.93, 0.03], [0.1 * k, 0.82, 0.045], [0.1 * k, 0.68, 0.04]], 0.0018)])),
};
// A trunk nerve runs below its rib: the lower edge of the rib cage at that height, from the back to the side.
const cage = { 1: all.ribs_l, [-1]: all.ribs_r };
nerves.ribN = both((k) => join2(Array.from({ length: 10 }, (_, n) => {
  const y0 = 1.385 - n * 0.027, z0 = zAt(y0), points = [[0.006 * k, y0, z0]];
  for (const turn of [0.35, 0.8, 1.3, 1.8, 2.3]) {
    const y = y0 - 0.02 - turn * 0.028, way = [Math.sin(turn) * k, -Math.cos(turn)], p = cage[k].p;
    let far = 0;
    for (let v = 0; v < p.length; v += 3) if (Math.abs(p[v + 1] - y) < 0.012) { const x = p[v], z = p[v + 2] + 0.0, along = x * way[0] + z * way[1], off = Math.abs(x * way[1] - z * way[0]); if (off < 0.02) far = Math.max(far, along); }
    if (far > 0.03) points.push([way[0] * (far - 0.003), y, way[1] * (far - 0.003)]);
  }
  return tube(points, 0.002, 0.001, 6);
})));
// Main vessels of the kidneys, from the large vessels to the inner side of each kidney.
const middle = (id) => { const p = all[id].p, low = [9, 9, 9], high = [-9, -9, -9]; p.forEach((v, n) => { low[n % 3] = Math.min(low[n % 3], v); high[n % 3] = Math.max(high[n % 3], v); }); return { low, high, mid: low.map((v, n) => (v + high[n]) / 2) }; };
const near = (id, y, wide = 0.02) => { const p = all[id].p; let sum = [0, 0, 0], n = 0; for (let v = 0; v < p.length; v += 3) if (Math.abs(p[v + 1] - y) < wide) { sum = sum.map((s, d) => s + p[v + d]); n++; } return n > 7 ? sum.map((s) => s / n) : near(id, y, wide + 0.02); };
const gate = (k, up) => { const { low, high, mid } = middle(k > 0 ? "kidney_l" : "kidney_r"); return [(k > 0 ? low[0] + 0.014 : high[0] - 0.014), mid[1] + up, mid[2] + 0.004]; };
const link = (id, r, up) => both((k) => { const end = gate(k, up), start = near(id, end[1] + 0.012); return tube([start, [(start[0] + end[0]) / 2, end[1] + 0.008, Math.max(start[2], end[2]) + 0.002], end], r, r * 0.8); });
const trunk = (id, y1, y2) => { let fine = all[id]; while (fine.i.length < 60000) fine = smooth(fine); return cut(fine, (x, y) => y > y1 && y < y2); };
all.aorta_low = trunk("aorta", 1.03, 1.19);
all.cava_low = trunk("vena_cava_inferior", 1.03, 1.19);

// The source has the branches of the lungs but not their surface. It is what the chest leaves room for:
// inside the ribs, above the diaphragm, beside the heart; with the clefts between the lobes.
function lungs() {
  const d = 0.004, from = [-0.15, 1.06, -0.12], n = [75, 100, 62], size = n[0] * n[1] * n[2], full = new Float32Array(size), spot = (x, y, z) => x + n[0] * (y + n[1] * z);
  const hull = (list) => { const p = [...list].sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (points) => { const out = []; for (const one of points) { while (out.length > 1 && turn(out[out.length - 2], out[out.length - 1], one) <= 0) out.pop(); out.push(one); } out.pop(); return out; }; return [...half(p), ...half(p.reverse())]; };
  // How deep a point lies inside a convex outline (negative: outside).
  const deep = (ring, x, z) => ring.reduce((least, a, k) => { const b = ring[(k + 1) % ring.length], long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return Math.min(least, ((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])) / long); }, 9);
  const slice = (mesh, y, half) => { const out = []; for (let v = 0; v < mesh.p.length; v += 3) if (Math.abs(mesh.p[v + 1] - y) < half) out.push([mesh.p[v], mesh.p[v + 2]]); return out; };
  const floor = new Float32Array(n[0] * n[2]).fill(-1), muscle = all.diaphragm.p;
  for (let v = 0; v < muscle.length; v += 3) for (let a = -3; a < 4; a++) for (let b = -3; b < 4; b++) { const x = Math.round((muscle[v] - from[0]) / d) + a, z = Math.round((muscle[v + 2] - from[2]) / d) + b; if (x >= 0 && x < n[0] && z >= 0 && z < n[2]) floor[x + n[0] * z] = Math.max(floor[x + n[0] * z], muscle[v + 1]); }
  for (let j = 0; j < n[1]; j++) {
    const y = from[1] + j * d, heart = slice(all.heart, y, 0.01), ring = heart.length > 2 ? hull(heart) : null;
    for (const side of [1, -1]) {
      const cage2 = slice(cage[side], y, 0.016);
      if (cage2.length < 20) continue;
      // The ribs of this side and the same mirrored: a whole ring.
      const around = hull([...cage2, ...cage2.map(([x, z]) => [-x, z])]);
      for (let i = 0; i < n[0]; i++) for (let k = 0; k < n[2]; k++) {
        const x = from[0] + i * d, z = from[2] + k * d;
        if (x * side < 0.012) continue;
        const spine = Math.hypot(x, (z + 0.035) * 0.8) < 0.028, neck = y > 1.37 ? Math.abs(x) < 0.02 + (y - 1.37) * 0.25 : false;
        if (spine || neck || deep(around, x, z) < 0.011 || y < floor[i + n[0] * k] + 0.005 || (ring && deep(ring, x, z) > -0.006) || y > 1.432) continue;
        const cleft = Math.abs((y - 1.27) * 0.72 + (z + 0.01) * 0.7) < 0.0026 || (side < 0 && z > -0.01 && Math.abs(y - 1.3 - (z - 0.02) * 0.1) < 0.0026);
        full[spot(i, j, k)] = cleft ? 0.15 : 1;
      }
    }
  }
  for (let round = 0; round < 2; round++) for (const step of [1, n[0], n[0] * n[1]]) { const was = full.slice(); for (let v = step; v < size - step; v++) full[v] = (was[v - step] + 2 * was[v] + was[v + step]) / 4; }
  // Surface nets: a point in every cell the surface passes through, joined across the edges.
  const at = new Map(), p = [], i = [], corners = [0, 1, n[0], n[0] + 1].flatMap((v) => [v, v + n[0] * n[1]]);
  const place = (v) => [v % n[0], Math.floor(v / n[0]) % n[1], Math.floor(v / n[0] / n[1])];
  const inner = ([x, y, z]) => x < n[0] - 1 && y < n[1] - 1 && z < n[2] - 1;
  for (let v = 0; v < size; v++) {
    if (!inner(place(v))) continue;
    const sum = [0, 0, 0]; let hits = 0;
    for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) {
      const [p1, p2] = [place(corners[a]), place(corners[b])], [f1, f2] = [full[v + corners[a]] - 0.5, full[v + corners[b]] - 0.5];
      if (p1.reduce((all2, q, n2) => all2 + Math.abs(q - p2[n2]), 0) !== 1 || f1 * f2 >= 0) continue;
      const u = f1 / (f1 - f2); p1.forEach((q, n2) => { sum[n2] += q + (p2[n2] - q) * u; }); hits++;
    }
    if (hits) { at.set(v, p.length / 3); place(v).forEach((q, n2) => p.push(from[n2] + (q + sum[n2] / hits) * d)); }
  }
  const steps = [1, n[0], n[0] * n[1]];
  for (let v = 0; v < size; v++) { const where = place(v); if (!inner(where)) continue; for (let a = 0; a < 3; a++) {
    const [b, c] = [(a + 1) % 3, (a + 2) % 3]; if (!where[b] || !where[c]) continue;
    const [f1, f2] = [full[v] > 0.5, full[v + steps[a]] > 0.5]; if (f1 === f2) continue;
    const ring = [v, v - steps[b], v - steps[b] - steps[c], v - steps[c]].map((one) => at.get(one)); if (ring.some((one) => one === undefined)) continue;
    const [q, r, s, t] = f1 ? ring : [...ring].reverse(); i.push(q, r, s, q, s, t);
  } }
  return { p, i };
}

const sides = (...ids) => ids.flatMap((id) => [all[`${id}_l`], all[`${id}_r`]]);
// file: { part: [meshes, triangles at most] }. Parts named as in anatomy.data.js; _x is only scenery.
const only = process.argv[4];
const files = {
  skin: { skin: [[calm(all.skin, (x, y, z) => Math.abs(x) < 0.065 && y > 0.74 && y < 0.93 && z > 0.0)], 26000] },
  skeleton: {
    skull: [[all.skull, all.mandible, all.teeth], 26000], spine: [[all.spine_cervical, all.spine_thoracic, all.spine_lumbar], 20000], ribs: [[...sides("ribs"), all.sternum], 22000], collarbone: [sides("clavicle"), 5000], scapula: [sides("scapula"), 7000],
    humerus: [sides("humerus"), 7000], forearm: [sides("forearm"), 7000], hand: [sides("hand"), 9000], pelvis: [[all.pelvis], 9000], femur: [sides("femur"), 7000], kneecap: [sides("patella"), 2500], shin: [sides("lower_leg"), 6000], foot: [sides("foot"), 9000],
  },
  muscles: {
    face: [faces.map((id) => stl(id, head)), 22000], eyes_x: [[all.eye_l, all.eye_r], 3000], neckM: [sides("neck_muscles"), 12000], deltoid: [sides("deltoid"), 7000], chest: [sides("chest_muscles"), 8000], biceps: [sides("upper_arm_muscles"), 9000], forearmM: [sides("forearm_muscles"), 16000], handM: [sides("hand_muscles"), 6000],
    abs: [[stl(13377, belly), stl(13378, belly)], 12000], side: [[all.abdominal_muscles], 12000], ribM_x: [sides("intercostals"), 14000], thigh: [sides("quadriceps"), 10000], inner: [sides("adductors"), 8000], shinM: [sides("shin_muscles"), 9000], calf: [sides("calf"), 10000], hamstrings: [sides("hamstrings"), 7000], gluteal: [sides("gluteal"), 9000],
    trapezius: [sides("trapezius"), 9000], back: [sides("back_muscles", "rotator_cuff", "shoulder_muscles"), 22000], footM_x: [sides("foot_muscles"), 7000],
  },
  circulation: {
    heart: [[all.heart, all.coronary_arteries], 15000], aorta: [[all.aorta], 5000], cava: [[all.vena_cava_superior, all.vena_cava_inferior], 4000], lungV: [[all.pulmonary_vessels], 5000], neck: [[...sides("carotid"), all.arteries_head], 14000],
    armsA: [sides("arteries_arm"), 12000], armsV: [sides("veins_arm"), 12000], legsA: [sides("arteries_leg"), 15000], legsV: [sides("veins_leg"), 17000], trunkA: [[all.arteries_thorax, all.arteries_abdomen, all.arteries_pelvis], 20000], trunkV: [[all.veins_thorax, cut(all.veins_abdomen, (x, y, z) => x > -0.03 || y < 1.06 || y > 1.215 || z < -0.05), all.veins_pelvis], 20000],
  },
  breathing: { nose: [[cut(all.skin, (x, y, z) => Math.abs(x) < 0.021 && y > 1.56 && y < 1.612 && z > 0.088 - Math.abs(x) * 0.3)], 3000], pharynx: [[all.pharynx], 8000], larynx: [[cut(all.larynx, (x, y) => Math.abs(x) < 0.05 && y > 1.43)], 9000], trachea: [[all.trachea], 4000], bronchi: [[all.bronchi, ...sides("lung")], 16000], lungs: [[lungs()], 24000], diaphragm: [[all.diaphragm], 7000] },
  digestion: {
    mouth: [[all.tongue, all.teeth], 12000], gullet: [[all.esophagus], 3000], liver: [[all.liver], 12000], gallbladder: [[all.gallbladder], 2500], stomach: [[all.stomach], 6400], pancreas: [[all.pancreas], 5000], large: [[all.colon, all.appendix], 9000], small: [[all.small_intestine], 9000], spleen_x: [[all.spleen], 3000],
  },
  nerves: { brain: [[all.brain], 30000], cerebellum: [[all.cerebellum], 7000], stem: [[all.brainstem], 5000], eyes_x: [[all.eye_l, all.eye_r, all.cranial_nerves], 9000], cord: [[tube([[0, 1.555, zAt(1.535)], ...cord], 0.0055, 0.004, 12)], 4000], armN: [[nerves.armN], 9000], ribN: [[nerves.ribN], 9000], legN: [[nerves.legN], 9000] },
  kidneys: { kidney: [sides("kidney"), 6400], adrenal: [sides("adrenal"), 2500], vesselsA: [[all.aorta_low, link("aorta", 0.0032, -0.004)], 4000], vesselsV: [[all.cava_low, link("vena_cava_inferior", 0.0044, 0.008)], 4000], ureter: [sides("ureter"), 3000], bladder: [[all.bladder], 3000] },
};
const out = process.env.OUT ? resolve(process.env.OUT) : resolve("public/models");
mkdirSync(out, { recursive: true });
for (const [file, parts] of Object.entries(files)) {
  if (only && only !== file) continue;
  const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene();
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
  let sum = 0;
  for (const [part, [list, most]] of Object.entries(parts)) {
    let whole = { p: [], i: [] };
    const total = list.reduce((n, one) => n + one.i.length / 3, 0);
    for (let one of list) {
      const share = Math.floor(Math.max(300, most * one.i.length / 3 / total));
      one = thin(one, share);
      while (one.i.length / 3 * 4 <= share * 1.3) one = smooth(one);
      whole = join2([whole, iron(one, one.i.length / 3 < 20000 ? 2 : 1)]);
    }
    const low = [9, 9, 9], high = [-9, -9, -9];
    whole.p.forEach((v, n) => { low[n % 3] = Math.min(low[n % 3], v); high[n % 3] = Math.max(high[n % 3], v); });
    const mid = low.map((v, n) => (v + high[n]) / 2), size = Math.max(...high.map((v, n) => v - low[n])) / 2;
    const [remap, count] = MeshoptEncoder.reorderMesh(new Uint32Array(whole.i), true, true);
    const index = count > 65535 ? new Uint32Array(whole.i) : new Uint16Array(whole.i), at = new Int16Array(count * 3);
    for (let n = 0; n < index.length; n++) index[n] = remap[index[n]];
    for (let v = 0; v < whole.p.length / 3; v++) if (remap[v] !== 0xffffffff) for (let d = 0; d < 3; d++) at[remap[v] * 3 + d] = Math.round((whole.p[v * 3 + d] - mid[d]) / size * 32767);
    const prim = doc.createPrimitive().setIndices(doc.createAccessor().setType("SCALAR").setArray(index).setBuffer(buffer)).setAttribute("POSITION", doc.createAccessor().setType("VEC3").setArray(at).setNormalized(true).setBuffer(buffer));
    scene.addChild(doc.createNode(part).setMesh(doc.createMesh(part).addPrimitive(prim)).setTranslation(mid).setScale([size, size, size]));
    sum += index.length / 3;
  }
  const bytes = await io.writeBinary(doc);
  writeFileSync(join(out, `body-${file}.glb`), bytes);
  console.log(file, sum, "triangles", Math.round(bytes.length / 1024), "KB");
}
