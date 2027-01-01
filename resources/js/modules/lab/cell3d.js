import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { living } from "./biology3d";
import { chance } from "./biology.logic";
import { layout } from "./cell.data";

// A cell whose upper part is cut away. Everything is made here from simple bodies; some organelles
// are cut open too, so that their insides are seen.
export default async function cell(stage, THREE) {
  const { scene } = stage;
  const { PI } = Math;
  const root = new THREE.Group();
  scene.add(root);
  const V = (...a) => new THREE.Vector3(...a);
  let parts, kindShown = null;
  // --- Bodies ------------------------------------------------------------------
  // A skin over a grid of points: at(u, v) for 0…1, closed around in u if asked.
  const sheet = (at, across, along, around = false) => {
    const p = [], i = [], wide = across + 1;
    for (let b = 0; b <= along; b++) for (let a = 0; a <= across; a++) p.push(...at(around && a === across ? 0 : a / across, b / along));
    for (let b = 0; b < along; b++) for (let a = 0; a < across; a++) { const n = b * wide + a; i.push(n, n + 1, n + wide, n + 1, n + wide + 1, n + wide); }
    const made = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    made.setIndex(i);
    made.computeVertexNormals();
    return made;
  };
  // A flat bag (cisterna) along a line: thickness and height may change on the way; its ends are round.
  const bag = (line, thick, high, steps = 44) => {
    const around = 18, up = V(0, 1, 0), at = V(), way = V(), side = V();
    return sheet((u, v) => {
      line.getPoint(v, at); line.getTangent(v, way); side.crossVectors(way, up).normalize();
      const end = Math.sqrt(Math.max(0, 1 - (2 * v - 1) ** 14)), a = u * 2 * PI, c = Math.cos(a), s = Math.sin(a), h = Math.sign(s) * Math.abs(s) ** 0.6 * high(v) * end, t = c * thick(v) * end;
      return [at.x + side.x * t, at.y + h, at.z + side.z * t];
    }, around, steps, true);
  };
  const tube = (points, r, closed = false, steps = points.length * 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((q) => V(...q)), closed), steps, r, 10, closed);
  const many = (geometry, matter, list) => {
    const set = new THREE.InstancedMesh(geometry, matter, list.length), thing = new THREE.Object3D();
    list.forEach(({ at, size = 1, turn = null, face = null }, n) => { thing.position.set(...at); thing.rotation.set(0, 0, 0); if (face) thing.quaternion.setFromUnitVectors(V(0, 0, 1), V(...face).normalize()); else if (turn) thing.rotation.set(...turn); if (Array.isArray(size)) thing.scale.set(...size); else thing.scale.setScalar(size); thing.updateMatrix(); set.setMatrixAt(n, thing.matrix); });
    return set;
  };
  const put = (id, thing, { at = null, turn = 0, through = false } = {}) => {
    if (at) thing.position.set(...at);
    thing.rotation.y += turn;
    thing.userData = { ...thing.userData, id };
    if (through) thing.traverse((one) => { one.userData.through = true; });
    root.add(thing);
    (parts[id] ??= []).push(thing);
    return thing;
  };
  const wet = (color, more = {}) => living(THREE, { color, grain: 7, strength: 0.2, roughness: 0.36, clearcoat: 0.6, ...more });
  const glass = (color, opacity, more = {}) => new THREE.MeshPhysicalMaterial({ color, transparent: true, opacity, roughness: 0.08, clearcoat: 1, depthWrite: false, ...more });
  const group = (...things) => { const one = new THREE.Group(); one.add(...things); return one; };
  const mesh = (geometry, matter) => new THREE.Mesh(geometry, matter);

  // --- Organelles -----------------------------------------------------------------
  const nucleus = ([x, y, z, r]) => {
    const skin = wet("#8d6fd1", { grain: 5, strength: 0.3 }), lining = wet("#c9b6f2", { side: THREE.DoubleSide, strength: 0.16 }), rim = wet("#6a48b8", { side: THREE.DoubleSide });
    const inner = r * 0.9, shell = (q, matter) => [mesh(new THREE.SphereGeometry(q, 72, 30, 0, PI * 2, PI / 2, PI / 2), matter), mesh(new THREE.SphereGeometry(q, 60, 30, PI, PI * 1.5, 0, PI / 2), matter)];
    const edge = [0, 1, 2].map((n) => { const one = mesh(new THREE.RingGeometry(inner, r, 40, 1, 0, PI / 2), rim); if (n === 1) one.rotation.y = -PI / 2; if (n === 2) one.rotation.x = PI / 2; return one; });
    const pores = [];
    for (let n = 0; n < 190; n++) { const v = 1 - 2 * (n + 0.5) / 190, a = n * 2.39996, q = Math.sqrt(1 - v * v), p = [Math.cos(a) * q, v, Math.sin(a) * q]; if (!(p[0] > -0.06 && p[1] > -0.06 && p[2] > -0.06)) pores.push({ at: p.map((c) => c * r * 1.002), face: p }); }
    const pore = many(new THREE.TorusGeometry(0.036, 0.015, 8, 16), wet("#4c2f93"), pores);
    // Chromatin: long threads, loosely wound.
    const threads = Array.from({ length: 9 }, (_, n) => {
      const points = Array.from({ length: 16 }, (_, k) => { const a = k * 0.9 + n * 2.1, v = Math.sin(k * 1.3 + n) * 0.75, q = (0.45 + 0.4 * chance(k + n * 20)) * inner; return [Math.cos(a) * q * Math.sqrt(1 - v * v * 0.6), v * q, Math.sin(a) * q * Math.sqrt(1 - v * v * 0.6)]; }).filter(([a, b, c]) => !(a > 0.12 && b > 0.12 && c > 0.12));
      return points.length > 3 ? tube(points, 0.021) : null;
    }).filter(Boolean);
    const body = group(...shell(r, skin), ...shell(inner, lining), ...edge, pore, mesh(mergeGeometries(threads), wet("#7a3fc0")));
    put("nucleus", body, { at: [x, y, z], turn: -PI / 4 });
    const core = mesh(new THREE.SphereGeometry(r * 0.34, 48, 32), wet("#4b1d95", { grain: 12, strength: 0.6 }));
    core.position.set(0.1, 0.02, 0.1).multiplyScalar(r);
    put("nucleolus", group(core), { at: [x, y, z], turn: -PI / 4 });
  };
  const mitochondrion = ([x, y, z, turn, open]) => {
    const skin = wet("#e0752d", { grain: 9, strength: 0.28 }), long = 0.56, wide = 0.27;
    const shape = new THREE.SphereGeometry(1, 48, 28, 0, PI * 2, open ? PI / 2 : 0, open ? PI / 2 : PI);
    // A sausage rather than an egg.
    const at = shape.attributes.position;
    for (let n = 0; n < at.count; n++) at.setX(n, Math.sign(at.getX(n)) * Math.abs(at.getX(n)) ** 0.72);
    shape.scale(long, wide, wide);
    shape.computeVertexNormals();
    const body = [mesh(shape, skin)];
    if (open) {
      const oval = (k, h) => Array.from({ length: 48 }, (_, n) => { const a = n / 48 * 2 * PI, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** 0.72 * long * k, h, s * wide * k]; });
      const face = new THREE.Shape(oval(0.99, 0).map(([a, , b]) => new THREE.Vector2(a, b)));
      body.push(mesh(new THREE.ShapeGeometry(face).rotateX(PI / 2), wet("#ffd59c", { side: THREE.DoubleSide, strength: 0.14 })));
      body.push(mesh(tube(oval(0.985, 0.004), 0.026, true, 120), skin));
      // The inner membrane with its folds (cristae).
      const folds = [], count = 11;
      for (let n = 0; n <= count; n++) { const u = -0.84 + 1.68 * n / count, room = Math.sqrt(1 - Math.abs(u) ** 2.78) * wide * 0.78, side = n % 2 ? 1 : -1; folds.push([u * long - 0.014, 0.012, -side * room * 0.72], [u * long, 0.012, side * room * 0.84], [u * long + 0.03, 0.012, side * room * 0.84]); }
      body.push(mesh(tube(folds, 0.02, false, 260), wet("#b8451a")), mesh(tube(oval(0.87, 0.01), 0.018, true, 120), wet("#b8451a")));
    }
    put("mitochondrion", group(...body), { at: [x, y + (open ? 0.1 : 0.05), z], turn });
  };
  const chloroplast = ([x, y, z, turn, open]) => {
    const skin = wet("#3d9b3f", { grain: 8, strength: 0.34 }), long = 0.62, wide = 0.36, high = 0.27;
    const body = [mesh(new THREE.SphereGeometry(1, 56, 30, 0, PI * 2, open ? PI / 2 : 0, open ? PI / 2 : PI).scale(long, high, wide), skin)];
    if (open) {
      const oval = (k, h) => Array.from({ length: 40 }, (_, n) => [Math.cos(n / 20 * PI) * long * k, h, Math.sin(n / 20 * PI) * wide * k]);
      body.push(mesh(new THREE.CircleGeometry(0.99, 48).rotateX(-PI / 2).scale(long, 1, wide), wet("#bfe69a", { strength: 0.14 })), mesh(tube(oval(0.985, 0.004), 0.022, true, 100), skin), mesh(tube(oval(0.91, 0.004), 0.012, true, 100), wet("#2c7a33")));
      // Stacks of thylakoids (grana), joined by lamellae.
      const discs = [], places = [[-0.4, 0.02], [-0.22, -0.14], [-0.2, 0.15], [0, 0.01], [0.2, 0.16], [0.21, -0.14], [0.4, 0.02]];
      places.forEach(([a, b], n) => { for (let k = 0; k < 4 + n % 2; k++) discs.push({ at: [a, 0.012 + k * 0.034, b], size: [1, 1, 1] }); });
      body.push(many(new THREE.CylinderGeometry(0.075, 0.075, 0.024, 26), wet("#1c6b2c", { strength: 0.1 }), discs));
      body.push(mesh(mergeGeometries([[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [3, 5], [4, 6], [5, 6], [1, 5], [2, 4]].map(([a, b]) => tube([[places[a][0], 0.03, places[a][1]], [places[b][0], 0.03, places[b][1]]], 0.011))), wet("#2c7a33")));
    }
    put("chloroplast", group(...body), { at: [x, y + (open ? 0.1 : 0.06), z], turn });
  };
  const grain = new THREE.SphereGeometry(1, 12, 9);
  const roughER = ([x, , z], r, from, to) => {
    const bags = [], dots = [];
    for (let k = 0; k < 4; k++) {
      const far = r + 0.17 + k * 0.17, a0 = from + k * 0.05, a1 = to - k * 0.07;
      const line = new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, n) => { const a = a0 + (a1 - a0) * n / 11, q = far + Math.sin(n * 1.15 + k * 0.8) * 0.035; return V(x + Math.cos(a) * q, 0.14, z + Math.sin(a) * q); }));
      const tall = 0.34 - k * 0.035;
      bags.push(bag(line, () => 0.04, () => tall));
      for (let n = 0; n < 40; n++) { const at = line.getPoint(0.03 + 0.94 * (n + 0.5) / 40), h = [0.96, 0.55, 0.15][n % 3]; for (const side of [1, -1]) { const out = at.clone().sub(V(x, at.y, z)).normalize().multiplyScalar(side * (h > 0.9 ? 0.016 : 0.052)); dots.push({ at: [at.x + out.x, 0.14 + tall * h + (h > 0.9 ? 0.02 : 0), at.z + out.z], size: 0.024 }); } }
    }
    put("roughER", group(mesh(mergeGeometries(bags), wet("#3f8fb8", { grain: 5, strength: 0.24 })), many(grain, wet("#7c2d12"), dots)));
  };
  const smoothER = ([x, y, z]) => {
    const knots = Array.from({ length: 19 }, (_, n) => [(n % 5 - 2) * 0.24 + (chance(n) - 0.5) * 0.16, (chance(n + 40) - 0.35) * 0.34, (Math.floor(n / 5) - 1.5) * 0.3 + (chance(n + 80) - 0.5) * 0.16]);
    const pipes = [], seen = new Set();
    knots.forEach((a, n) => {
      const near = knots.map((b, m) => [Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), m]).filter(([, m]) => m !== n).sort((p, q) => p[0] - q[0]).slice(0, 3);
      for (const [, m] of near) { const key = [n, m].sort().join(); if (seen.has(key)) continue; seen.add(key); const b = knots[m]; pipes.push(tube([a, [(a[0] + b[0]) / 2 + (chance(n * 7 + m) - 0.5) * 0.1, (a[1] + b[1]) / 2 + 0.05, (a[2] + b[2]) / 2], b], 0.045, false, 12)); }
    });
    put("smoothER", group(mesh(mergeGeometries(pipes), wet("#2bb3a3")), many(grain, wet("#2bb3a3"), knots.map((at) => ({ at, size: 0.062 })))), { at: [x, y, z] });
  };
  const golgi = ([x, y, z, turn]) => {
    const bags = [], bubbles = [];
    for (let k = 0; k < 5; k++) {
      const long = [0.5, 0.58, 0.6, 0.54, 0.42][k], back = -0.26 + k * 0.125;
      bags.push(bag(new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, n) => { const u = n / 4 - 1; return V(u * long, 0, back + u * u * (0.2 - k * 0.012)); })), (v) => 0.034 + 0.032 * Math.abs(2 * v - 1) ** 6, () => 0.25 - Math.abs(k - 2) * 0.025, 40));
    }
    for (let n = 0; n < 15; n++) { const a = n * 2.4, q = 0.62 + 0.24 * chance(n); bubbles.push({ at: [Math.cos(a) * q * 1.1, (chance(n + 9) - 0.3) * 0.3, Math.sin(a) * q * 0.72 + 0.05], size: 0.05 + chance(n + 30) * 0.035 }); }
    put("golgi", group(mesh(mergeGeometries(bags), wet("#d64f8f")), many(new THREE.SphereGeometry(1, 20, 14), wet("#f08cb9"), bubbles)), { at: [x, y, z], turn });
  };
  const lysosome = ([x, y, z, r]) => {
    const bits = Array.from({ length: 9 }, (_, n) => { const a = n * 2.4, q = r * (0.25 + 0.4 * chance(n)); return { at: [Math.cos(a) * q, (chance(n + 5) - 0.5) * r, Math.sin(a) * q], size: [0.05, 0.03, 0.04].map((v) => v * (0.7 + chance(n + 3) * 0.8)), turn: [n, n * 2, 0] }; });
    put("lysosome", group(mesh(new THREE.SphereGeometry(r, 40, 28), glass("#e04a5f", 0.5)), mesh(new THREE.SphereGeometry(r * 0.94, 40, 28), glass("#ffb3bd", 0.35)), many(grain, wet("#8e1f33"), bits)), { at: [x, y, z] });
  };
  const centrosome = ([x, y, z]) => {
    const rod = new THREE.CylinderGeometry(0.019, 0.019, 0.38, 10), matter = wet("#7a9a1f", { strength: 0.1 });
    const one = () => many(rod, matter, Array.from({ length: 27 }, (_, n) => { const k = n % 3, b = Math.floor(n / 3) / 9 * 2 * PI, q = 0.105 + k * 0.03, t = b + k * 0.24; return { at: [Math.cos(t) * q, 0, Math.sin(t) * q] }; }));
    const [first, second] = [one(), one()];
    first.rotation.z = PI / 2; first.rotation.y = 0.5; second.position.set(0.3, 0.02, 0.18); second.rotation.x = 0.35;
    put("centrosome", group(first, second, mesh(new THREE.SphereGeometry(0.4, 32, 22).scale(1.15, 0.7, 1), glass("#d9ee8c", 0.2)).translateX(0.1)), { at: [x, y, z] });
  };
  const ribosomes = (kind, inside) => {
    const list = [], solid = Object.entries(layout[kind]).flatMap(([id, all]) => all.map(([x, , z]) => [x, z, { nucleus: 1.75, roughER: 0, vacuole: kind === "plant" ? 1.75 : 0.4, smoothER: 0.75, golgi: 0.8, centrosome: 0.5 }[id] ?? 0.62]));
    for (let n = 0; n < 420 && list.length < 120; n++) { const x = ((n * 0.7548777 + chance(n) * 0.04) % 1 - 0.5) * 7, z = ((n * 0.5698403 + chance(n + 5000) * 0.04) % 1 - 0.5) * 5.4; if (inside(x, z) && solid.every(([a, b, r]) => Math.hypot(x - a, z - b) > r)) list.push([x, z, n]); }
    // A large and a small half each.
    const big = list.map(([x, z]) => ({ at: [x, 0.035, z], size: [0.05, 0.042, 0.05] })), small = list.map(([x, z, n]) => ({ at: [x + Math.cos(n) * 0.028, 0.065, z + Math.sin(n) * 0.028], size: [0.04, 0.026, 0.04] }));
    put("ribosome", group(many(grain, wet("#8a3413"), big), many(grain, wet("#c2622e"), small)));
  };

  // --- The body of the cell ----------------------------------------------------------
  const around = (rim, k, n, y) => Array.from({ length: n }, (_, m) => { const [x, z] = rim(m / n); return { at: [x * k, y, z * k], size: 0.036 }; });
  const bowl = (rim, k, depth, round) => sheet((u, v) => { const [x, z] = rim(u), a = v * PI / 2, c = Math.max(0, Math.cos(a)) ** round; return [x * k * c, -depth * Math.sin(a) ** round, z * k * c]; }, 110, 34, true);
  const lid = (rim, k, y, dip) => sheet((u, v) => { const [x, z] = rim(u); return [x * k * (1 - v), y - dip * Math.sin((1 - v) * PI), z * k * (1 - v)]; }, 110, 24, true);
  const band = (rim, a, b, y) => sheet((u, v) => { const [x, z] = rim(u), k = a + (b - a) * v; return [x * k, y, z * k]; }, 140, 1, true);
  const build = (kind) => {
    root.traverse((one) => { one.geometry?.dispose(); one.material?.dispose?.(); });
    root.clear();
    parts = {};
    kindShown = kind;
    const plant = kind === "plant", where = layout[kind], { DoubleSide } = THREE;
    const rim = plant
      ? (u) => { const a = u * 2 * PI, c = Math.cos(a), s = Math.sin(a), e = 0.34; return [Math.sign(c) * Math.abs(c) ** e * 3.62, Math.sign(s) * Math.abs(s) ** e * 2.5]; }
      : (u) => { const a = u * 2 * PI, r = 1 + 0.025 * Math.sin(2 * a + 0.6) + 0.02 * Math.cos(3 * a); return [Math.cos(a) * 3.3 * r, Math.sin(a) * 2.72 * r]; };
    const round = plant ? 0.34 : 0.9, depth = plant ? 1.5 : 1.95, k = plant ? 0.94 : 1;
    // Two layers of molecules with their heads outwards.
    const skin = wet(plant ? "#e0a93f" : "#dd8f45", { side: DoubleSide, grain: 9, strength: 0.35 }), heads = wet(plant ? "#f0c869" : "#f3b36c", { strength: 0.1 }), n = 300;
    put("membrane", group(mesh(bowl(rim, k, depth * k, round), skin), mesh(band(rim, k, k - 0.035, 0.005), wet("#fbe3b4", { side: DoubleSide, strength: 0.1 })), many(grain, heads, [...around(rim, k, n, 0.02), ...around(rim, k - 0.033, n, 0.02)])));
    if (plant) put("wall", group(mesh(bowl(rim, 1.045, depth * 1.06, round), wet("#7fa63a", { side: DoubleSide, fibre: [[1, 0.25, 0.2], 26], strength: 0.5, clearcoat: 0.1, roughness: 0.7 })), mesh(band(rim, 1.045, 0.95, 0.03), wet("#a9c85f", { side: DoubleSide, fibre: [[1, 0, 1], 18], strength: 0.3, clearcoat: 0.1, roughness: 0.7 })), mesh(tube(Array.from({ length: 140 }, (_, m) => { const [x, z] = rim(m / 140); return [x * 1.045, 0.0, z * 1.045]; }), 0.035, true, 280), wet("#8fb148", { clearcoat: 0.1 })), mesh(tube(Array.from({ length: 140 }, (_, m) => { const [x, z] = rim(m / 140); return [x * 0.998, 0.03, z * 0.998]; }), 0.012, true, 280), wet("#6f9430"))));
    put("cytoplasm", group(mesh(lid(rim, k - 0.045, 0, 0.05), wet(plant ? "#e3f0b8" : "#fbe2c0", { side: DoubleSide, grain: 2.2, strength: 0.16, roughness: 0.22, clearcoat: 1 }))));
    where.nucleus.forEach(nucleus);
    if (plant) roughER(where.roughER[0], 0.82, -0.25, 1.75); else roughER(where.roughER[0], 1.0, -0.95, 0.95);
    where.smoothER.forEach(smoothER);
    where.golgi.forEach(golgi);
    where.mitochondrion.forEach(mitochondrion);
    where.chloroplast?.forEach(chloroplast);
    where.lysosome?.forEach(lysosome);
    where.centrosome?.forEach(centrosome);
    if (plant) {
      const [x, y, z] = where.vacuole[0], blob = new THREE.SphereGeometry(1, 72, 44), at = blob.attributes.position;
      for (let m = 0; m < at.count; m++) { const q = [at.getX(m), at.getY(m), at.getZ(m)].map((v) => Math.sign(v) * Math.abs(v) ** 0.72); at.setXYZ(m, q[0] * (1 + 0.05 * q[2]), q[1], q[2] * (1 - 0.07 * q[0])); }
      blob.scale(1.66, 0.62, 1.12);
      blob.computeVertexNormals();
      put("vacuole", group(mesh(blob, glass("#5aa9e6", 0.42, { depthWrite: true })), mesh(blob.clone().scale(0.96, 0.9, 0.96), glass("#cfeaff", 0.35))), { at: [x, y + 0.12, z] });
    } else where.vacuole.forEach(([x, y, z, r]) => put("vacuole", group(mesh(new THREE.SphereGeometry(r, 40, 28), glass("#5aa9e6", 0.5)), mesh(new THREE.SphereGeometry(r * 0.9, 40, 28), glass("#d8f0ff", 0.4))), { at: [x, y, z] }));
    ribosomes(kind, (x, z) => { return plant ? Math.abs(x) < 3.2 && Math.abs(z) < 2.15 : Math.hypot(x / 3.3, z / 2.72) < 0.9; });
    for (const [id, list] of Object.entries(parts)) for (const one of list) one.traverse((thing) => { thing.userData.id = id; });
  };
  let data = null;
  return {
    update(next) {
      data = next;
      if (kindShown !== next.kind) build(next.kind);
      for (const [id, list] of Object.entries(parts)) {
        const on = id === data.chosen, bad = data.bad.includes(id), colour = on ? (data.good ? "#16a34a" : "#0ea5e9") : bad ? "#dc2626" : "#000000";
        for (const one of list) one.traverse(({ material }) => { if (!material) return; material.emissive.set(colour); material.emissiveIntensity = on ? (["cytoplasm", "wall"].includes(id) ? 0.18 : 0.26) : bad ? 0.4 : 0; });
      }
    },
  };
}
