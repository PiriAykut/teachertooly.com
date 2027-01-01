import { body, cut, geometryOf, ghost, joined, living, pieces, route, swarm } from "./biology3d";
import { chance, fraction } from "./biology.logic";

// The chest of a person in 3D (from scans): the diaphragm goes down, the ribs go up and out, the
// lungs fill. Every part is moved by one rule (`move`), so that they stay together.
const MID = [0, 1.36, 0], SIZE = 10; // the scan is in metres; Breathing.jsx places names the same way
export const DROP = 0.4; // how far the top of the diaphragm goes down for the deepest breath, in the scene
// What a full breath (1) does at a place: [x, y, z] in the scene's units. The same in GLSL and here.
const step = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
export function breathe(kind, full, [x, y, z]) {
  const chest = step(0.75, -0.3, y) * (kind === "skin" ? step(-4.2, -2.2, y) * step(2.3, 1.2, Math.abs(x)) : 1), wide = 1 + full * 0.14 * chest;
  const lift = kind === "ribs" ? 0.32 * step(-0.7, 0.8, z) : kind === "skin" ? 0.06 : 0;
  const sink = kind === "floor" ? DROP * step(-2, -1.05, y) : kind === "lungs" ? DROP * step(0.7, -1, y) * (0.35 + 0.65 * step(-2, -1.3, y)) : 0;
  return [x * (kind === "floor" ? 1 + full * 0.06 : wide), y + full * (lift * chest - sink), -0.35 + (z + 0.35) * (kind === "floor" ? 1 + full * 0.05 : wide)];
}
const rule = (kind) => `{ float chest = smoothstep(.75, -.3, transformed.y)${kind === "skin" ? " * smoothstep(-4.2, -2.2, transformed.y) * smoothstep(2.3, 1.2, abs(transformed.x))" : ""};
  float wide = 1. + full * .14 * chest; float y = transformed.y;
  transformed.y += full * (${kind === "ribs" ? ".32 * smoothstep(-.7, .8, transformed.z)" : kind === "skin" ? ".06" : "0."} * chest - ${kind === "floor" ? `${DROP} * smoothstep(-2., -1.05, y)` : kind === "lungs" ? `${DROP} * smoothstep(.7, -1., y) * (.35 + .65 * smoothstep(-2., -1.3, y))` : "0."});
  transformed.x *= ${kind === "floor" ? "1. + full * .06" : "wide"}; transformed.z = -.35 + (transformed.z + .35) * ${kind === "floor" ? "(1. + full * .05)" : "wide"}; }`
  // GLSL leaves smoothstep with falling edges undefined.
  .replace(/smoothstep\((-?[\d.]+), (-?[\d.]+), ([^()]+|abs\([^()]+\))\)/g, (all, a, b, x) => (Number(a) > Number(b) ? `(1. - smoothstep(${b}, ${a}, ${x}))` : all));

const stem = [[0.004, 1.571, 0.118], [0.004, 1.583, 0.09], [0.002, 1.583, 0.05], [0, 1.562, 0.012], [0, 1.53, 0.004], [0, 1.495, 0.01], [0, 1.45, -0.002], [0, 1.4, -0.011], [0.001, 1.37, -0.019]];
const ends = [
  [[-0.02, 1.352, -0.022], [-0.038, 1.332, -0.022], [-0.055, 1.3, -0.035], [-0.07, 1.24, -0.045]], [[-0.02, 1.352, -0.022], [-0.038, 1.34, -0.012], [-0.058, 1.315, 0.02], [-0.075, 1.27, 0.045]], [[-0.02, 1.354, -0.022], [-0.04, 1.36, -0.024], [-0.055, 1.385, -0.02], [-0.06, 1.41, -0.015]],
  [[0.022, 1.35, -0.023], [0.04, 1.328, -0.024], [0.058, 1.295, -0.035], [0.072, 1.235, -0.045]], [[0.022, 1.35, -0.023], [0.044, 1.335, -0.012], [0.064, 1.31, 0.02], [0.082, 1.27, 0.04]], [[0.022, 1.352, -0.023], [0.042, 1.358, -0.024], [0.055, 1.385, -0.02], [0.06, 1.41, -0.015]],
];

export default async function breathing(stage, THREE) {
  const { scene } = stage;
  const [parts, bones, skin] = await Promise.all([body("breathing"), body("skeleton"), body("skin")]);
  const full = { value: 0 }, uniforms = { full }, head = "uniform float full;";
  const add = (mesh, material, order = 0, through = true) => { const one = new THREE.Mesh(geometryOf(THREE, mesh, MID, SIZE), material); one.renderOrder = order; one.userData.through = through; scene.add(one); return one; };
  const soft = (kind, look) => living(THREE, { move: kind ? rule(kind) : "", head, uniforms, ...look });
  const glass = (kind, color, opacity, order, mesh) => add(mesh, soft(kind, { color, transparent: true, opacity, depthWrite: false, strength: 0.25 }), order);

  // Ribs on one side only, so that the other lung is seen with all its branches.
  add(cut(bones.ribs, (x) => x > 0.016), soft("ribs", { color: "#f1e7cd", grain: 14, strength: 0.22, roughness: 0.55, clearcoat: 0.15 }), 0);
  add(cut(bones.ribs, (x) => x < 0.02), ghost(THREE, "#857a5c", 0.7, 0.05, { move: rule("ribs"), head, uniforms }), 8);
  add(joined(bones.spine, bones.skull, bones.collarbone), ghost(THREE, "#857a5c", 0.5, 0.05), 1);
  add(skin.skin, ghost(THREE, "#7895ab", 0.6, 0.04, { move: rule("skin"), head, uniforms }), 9);
  const floor = add(parts.diaphragm, soft("floor", { color: "#b5453d", side: THREE.DoubleSide, fibre: [[0.2, 1, 0.3], 34], strength: 0.55 }), 0);
  floor.userData = { id: "diaphragm" };
  add(parts.bronchi, soft("lungs", { color: "#f4f0ea", strength: 0.16 }), 1);
  const [left, right] = pieces(parts.lungs);
  for (const one of [left, right]) glass("lungs", "#ef8f96", 0.42, 4, one);
  glass(null, "#d6e6ee", 0.5, 3, parts.trachea);
  // The rings of cartilage.
  const gristle = soft(null, { color: "#dbe8ef", strength: 0.1 });
  for (let n = 0; n < 12; n++) { const t = n / 11, ring = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.02, 10, 40, Math.PI * 1.5).rotateX(-Math.PI / 2).rotateY(Math.PI * 1.25), gristle); ring.position.set(0, (1.462 - t * 0.085 - MID[1]) * SIZE, (0.0025 - t * 0.0195 + 0.001) * SIZE); ring.userData.through = true; scene.add(ring); }
  glass(null, "#e6c98d", 0.5, 3, parts.larynx);
  glass(null, "#dd8a80", 0.38, 3, parts.pharynx);

  // Arrows for what moves: diaphragm, ribs and the air at the nose.
  const arrow = (color) => {
    const group = new THREE.Group(), matter = new THREE.MeshStandardMaterial({ color, roughness: 0.4, transparent: true });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 20), matter), tip = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.26, 28), matter);
    shaft.position.y = -0.21; tip.position.y = 0.12;
    for (const one of [shaft, tip]) { one.userData.through = true; one.renderOrder = 10; }
    group.add(shaft, tip);
    scene.add(group);
    return { group, matter };
  };
  const ribs = [-1, 1].map((side) => ({ ...arrow("#d97706"), side })), low = arrow("#b91c1c"), nose = arrow("#0284c7");
  const up = new THREE.Vector3(0, 1, 0), way = new THREE.Vector3();
  const point = ({ group, matter }, at, to, strong) => { group.visible = strong > 0.06; matter.opacity = Math.min(1, strong); group.position.set(...at); group.quaternion.setFromUnitVectors(up, way.set(...to).normalize()); };

  // Air on its way, and the air that is in the lungs.
  const air = swarm(THREE, scene, new THREE.SphereGeometry(1, 14, 10), new THREE.MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 0.6 }), 620);
  const roads = ends.map((end) => route(THREE, [...stem, ...end], MID, SIZE));
  const inside = [];
  for (const [n, lung] of [left, right].entries()) {
    const count = lung.p.length / 3, middle = [n ? -0.065 : 0.065, 0, -0.01];
    if (!count) continue;
    const sign = Math.sign(lung.p.reduce((sum, v, k) => (k % 3 ? sum : sum + v), 0));
    middle[0] = sign * 0.065;
    for (let k = 0; k < 120; k++) { const v = Math.floor(chance(k + n * 300) * count) * 3, u = 0.25 + 0.65 * Math.sqrt(chance(k + 700)); inside.push([0, 1, 2].map((d) => ((d === 1 ? lung.p[v + 1] : middle[d] + (lung.p[v + d] - middle[d]) * u) - MID[d]) * SIZE)); }
  }
  const at = new THREE.Vector3(), fresh = new THREE.Color("#0ea5e9"), used = new THREE.Color("#5b6b82");
  let data = null, time = 0;
  const lay = () => {
    const { level, amount, flow } = data.read();
    full.value = amount;
    const strong = Math.min(1, Math.abs(flow) * 2.5), inward = flow >= 0;
    air.clear();
    for (const [n, p] of inside.entries()) {
      const k = (n * 0.618) % 1;
      if (k > 0.3 + amount * 0.7) continue;
      const [x, y, z] = breathe("lungs", amount, p);
      air.add(x + Math.sin(time * 2 + n) * 0.02, y + Math.cos(time * 1.7 + n * 2) * 0.02, z, 0.026, !inward && n % 3 === 0 ? used : fresh);
    }
    if (strong > 0.03) for (const [r, road] of roads.entries()) for (let n = 0; n < 34; n++) {
      const part = fraction(level * 2.2 + (n + r * 0.37) / 34);
      road.at(part, at);
      const wide = part < 0.62 ? 0.055 : 0.03, [x, y, z] = breathe("lungs", amount, [at.x + (chance(n + r * 50) - 0.5) * 2 * wide, at.y + (chance(n + 200) - 0.5) * 0.05, at.z + (chance(n + 90 + r) - 0.5) * 2 * wide]);
      air.add(x, y, z, 0.027 * strong * Math.min(1, part * 20, (1 - part) * 10), !inward && n % 3 === 0 ? used : fresh);
    }
    air.done();
    const arrows = data.arrows ? strong : 0;
    for (const one of ribs) { const [x, y, z] = breathe("ribs", amount, [one.side * 1.36, -0.9, 0.2]); point(one, [x + one.side * (inward ? 0.3 : 0.55), y + (inward ? 0.1 : 0.2), z], inward ? [one.side, 0.55, 0] : [-one.side, -0.55, 0], arrows); }
    point(low, [-0.55, -1.15 - amount * DROP + (inward ? -0.55 : -0.25), 0.95], [0, inward ? -1 : 1, 0], arrows);
    point(nose, [0.04, inward ? 1.66 : 1.5, 1.52], [0, inward ? 1 : -1, inward ? -0.35 : 0.35], arrows);
  };
  return {
    update(next) {
      data = next;
      if (next.free) floor.userData.drag = "diaphragm"; else delete floor.userData.drag;
      lay();
    },
    frame(dt, still) {
      if (!data?.running) return false;
      if (!still) time += dt;
      lay();
      return true;
    },
  };
}
