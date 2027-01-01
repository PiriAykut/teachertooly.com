import { body, geometryOf, ghost, joined, living, middleOf, pieces, route, swarm } from "./biology3d";
import { blend, chance, ease } from "./biology.logic";
import { ways } from "./digestion3d.data";
import { absorbed, foods, organs } from "./digestion.logic";

// The digestive organs in 3D (from scans) with the bite on its way through them. The organ where
// the food is turns to glass, so that one sees inside; its wall squeezes.
const MID = [0, 1.19, 0.02], SIZE = 10; // the scan is in metres; Digestion.jsx places names the same way
const looks = {
  gullet: { color: "#dd9a8c" }, liver: { color: "#7d2b20", grain: 9 }, gallbladder: { color: "#5f8f3a" }, stomach: { color: "#e08d86", fibre: [[1, 0.5, 0.2], 9], strength: 0.3 },
  pancreas: { color: "#e6bd6c", grain: 22, strength: 0.5 }, large: { color: "#cf8a68" }, small: { color: "#eba79a", grain: 14 }, spleen_x: { color: "#7b2d3e" },
};
const idOf = { gallbladder: "gall", spleen_x: null };
// What hides the organ we look into steps back.
const before = { stomach: ["liver"], small: ["large", "liver"], mouth: [], gullet: [], large: ["small"] };
export const tints = { bread: "#dfa75c", chicken: "#c58548", cheese: "#f2c746", beans: "#d9bb85", apple: "#e0786a" };
const drops = { starch: "#f59e0b", protein: "#8b5cf6", fat: "#fde047" };

export default async function digestion(stage, THREE) {
  const { scene } = stage;
  const [parts, bones, skin] = await Promise.all([body("digestion"), body("skeleton"), body("skin")]);
  const time = { value: 0 }, bite = { value: new THREE.Vector3(0, 99, 0) };
  // A ring of muscle opens before the food and closes behind it; the stomach kneads.
  const moves = {
    stomach: (power) => `transformed += normal * ${power} * (.07 * sin(transformed.y * 5. + transformed.x * 3. + time * 2.2) - .02);`,
    gullet: (power) => `{ float far = transformed.y - bite.y; transformed += normal * ${power} * (.07 * exp(-far * far * 14.) - .05 * exp(-(far - .38) * (far - .38) * 26.)); }`,
    small: (power) => `{ float far = distance(transformed, bite); transformed += normal * ${power} * (.035 * exp(-far * far * 5.) + .014 * sin(transformed.x * 9. + transformed.y * 7. - time * 3.)); }`,
    large: (power) => `{ float far = distance(transformed, bite); transformed += normal * ${power} * (.05 * exp(-far * far * 3.) + .012 * sin(transformed.y * 6. + transformed.x * 6. - time * 1.5)); }`,
  };
  const meshes = [];
  const jaw = new THREE.Group(); // what moves down when one chews
  scene.add(jaw);
  const show = (name, mesh, look, { parent = scene, solid = false } = {}) => {
    const id = Object.hasOwn(idOf, name) ? idOf[name] : name, power = { value: 0 };
    const matter = living(THREE, { grain: 11, strength: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.25, ...look, move: moves[name]?.("power") ?? "", head: "uniform float time; uniform vec3 bite; uniform float power;", uniforms: { time, bite, power } });
    const one = new THREE.Mesh(geometryOf(THREE, mesh, MID, SIZE), matter);
    one.userData = id && Object.hasOwn(organs, id) ? { id } : { through: id === null };
    parent.add(one);
    meshes.push({ name, one, matter, power, solid });
  };
  for (const [name, mesh] of Object.entries(parts)) if (name !== "mouth") show(name, mesh, looks[name]);
  // The mouth: gums, teeth (short from front to back) and the tongue with its glands.
  const sorts = {};
  for (const piece of pieces(parts.mouth)) {
    const z = piece.p.filter((_, n) => n % 3 === 2), low = middleOf(piece)[1] < 1.538, wide = Math.max(...piece.p.filter((_, n) => n % 3 === 0)) - Math.min(...piece.p.filter((_, n) => n % 3 === 0));
    const sort = wide > 0.06 ? "gum" : Math.max(...z) - Math.min(...z) < 0.022 ? "tooth" : "tongue";
    (sorts[`${sort}${low || sort === "tongue" ? "Low" : ""}`] ??= []).push(piece);
  }
  for (const [sort, list] of Object.entries(sorts)) show("mouth", joined(...list), sort.startsWith("tooth") ? { color: "#fbf6e6", strength: 0.08, clearcoat: 1 } : { color: sort.startsWith("gum") ? "#e58f95" : "#cf5b6c" }, { parent: sort.endsWith("Low") ? jaw : scene, solid: sort.startsWith("tooth") });
  for (const [mesh, look, order] of [[joined(bones.spine, bones.skull, bones.ribs, bones.pelvis), ghost(THREE, "#857a5c", 0.42, 0.03), 1], [skin.skin, ghost(THREE, "#7895ab", 0.6, 0.04), 9]]) { const one = new THREE.Mesh(geometryOf(THREE, mesh, MID, SIZE), look); one.userData.through = true; one.renderOrder = order; scene.add(one); }

  const roads = Object.fromEntries(Object.entries(ways).map(([id, list]) => [id, route(THREE, Array.from({ length: list.length / 3 }, (_, n) => [list[n * 3] / 1000, 1 + list[n * 3 + 1] / 1000, list[n * 3 + 2] / 1000]), MID, SIZE)]));
  const crumb = swarm(THREE, scene, new THREE.IcosahedronGeometry(1, 2), new THREE.MeshPhysicalMaterial({ roughness: 0.6, clearcoat: 0.25 }), 160);
  const juice = swarm(THREE, scene, new THREE.SphereGeometry(1, 14, 10), new THREE.MeshPhysicalMaterial({ roughness: 0.15, clearcoat: 1 }), 90);
  const at = new THREE.Vector3(), way = new THREE.Vector3(), colour = new THREE.Color();
  const gates = { bile: route(THREE, [[-0.04, 1.14, 0.05], [-0.03, 1.145, 0.035], [-0.028, 1.125, 0.03], [-0.025, 1.11, 0.03]], MID, SIZE), pancreas: route(THREE, [[0.06, 1.145, 0.01], [0.02, 1.13, 0.025], [-0.01, 1.115, 0.035], [-0.025, 1.108, 0.032]], MID, SIZE) };
  let data = null;
  const lay = () => {
    const { at: done, here } = data.read(), part = organs[here], along = (done - part.from) / (part.to - part.from), t = time.value;
    const mash = ease(done, 18, 38), waste = ease(done, 72, 90), road = roads[here];
    colour.set(blend(blend(tints[data.food], "#e6cd92", mash * 0.75), "#7a4a22", waste));
    road.at(along, bite.value);
    jaw.position.y = here === "mouth" ? -0.09 * (0.5 + 0.5 * Math.sin(t * 6)) * ease(done, 0, 2) : 0;
    crumb.clear();
    juice.clear();
    const spread = { mouth: 0.1, gullet: 0.055, stomach: 0.3, small: 0.05, large: 0.1 }[here], loose = { mouth: 0.13, gullet: 0.045, stomach: 0.26, small: 0.05, large: 0.12 }[here], many = here === "stomach" ? 120 : 80;
    for (let n = 0; n < many; n++) {
      const u = along + (chance(n) - 0.5) * 2 * spread;
      road.at(Math.min(1, Math.max(0, u)), at);
      const room = here === "stomach" && (u > 0.68 || u < 0.14) ? loose * 0.42 : loose;
      const mix = here === "stomach" ? t * 1.6 : here === "mouth" ? t * 3 : 0;
      at.x += (chance(n + 50) - 0.5) * 2 * room + Math.sin(mix + n) * room * 0.25; at.y += (chance(n + 90) - 0.5) * 2 * room + Math.cos(mix * 1.1 + n * 2) * room * 0.25; at.z += (chance(n + 130) - 0.5) * 2 * room;
      // Half of it goes into the blood on the way through the small intestine.
      const left = n % 2 ? 1 - absorbed(done) : 1;
      crumb.add(at.x, at.y, at.z, (0.055 + chance(n + 7) * 0.03) * (1 - mash * 0.35) * left, colour, way.set(chance(n) - 0.5, chance(n + 1) - 0.5, 0.4).normalize(), 0.75);
    }
    // Juices: saliva, gastric juice, bile and pancreatic juice.
    if (here === "small" && along < 0.45) for (const [id, paint] of [["bile", "#5f8a24"], ["pancreas", "#f3dc8a"]]) for (let n = 0; n < 12; n++) { const u = (t * 0.35 + n / 12) % 1; gates[id].at(u, at); juice.add(at.x + (chance(n) - 0.5) * 0.06, at.y, at.z + 0.05, 0.035 * Math.min(1, (1 - u) * 5), paint); }
    if (here === "stomach" || here === "mouth") for (let n = 0; n < 26; n++) { const u = (t * 0.4 + chance(n)) % 1; road.at(Math.min(1, Math.max(0, along + (chance(n + 3) - 0.5) * 0.5)), at); const r = (here === "stomach" ? 0.42 : 0.2) * (1 - u), a = n * 2.4; juice.add(at.x + Math.cos(a) * r, at.y + Math.sin(a) * r, at.z + Math.sin(n) * r * 0.6, 0.026 * Math.sin(Math.PI * u), here === "stomach" ? "#d9e86a" : "#bfe6f5"); }
    // What is small enough passes through the wall.
    if (done > 52 && done < 73) for (let n = 0; n < 42; n++) {
      const kind = ["starch", "protein", "fat"][n % 3];
      if (foods[data.food][kind] < 2) continue;
      const u = (t * 0.5 + chance(n)) % 1;
      road.at(Math.min(1, Math.max(0, along + (chance(n + 20) - 0.5) * 0.14)), at);
      const a = n * 2.4;
      juice.add(at.x + Math.cos(a) * u * 0.55, at.y + Math.sin(a) * u * 0.55, at.z + u * 0.5, 0.042 * Math.sin(Math.PI * Math.min(1, u * 1.1)), drops[kind]);
    }
    crumb.done();
    juice.done();
  };
  const dress = () => {
    const { here } = data.read();
    for (const { name, one, matter, power, solid } of meshes) {
      const inside = name === here, aside = before[here].includes(name);
      const opacity = solid ? 1 : inside ? { mouth: 0.6, gullet: 0.5, stomach: 0.46, small: 0.66, large: 0.6 }[name] : aside ? 0.2 : 1, clear = opacity < 1;
      if (matter.transparent !== clear) { matter.transparent = clear; matter.needsUpdate = true; }
      matter.depthWrite = !aside; // only the nearest wall of the glass organ
      matter.opacity = opacity;
      one.renderOrder = clear ? (inside ? 4 : 5) : 0;
      matter.emissive.set(inside ? "#0d9488" : "#000000");
      matter.emissiveIntensity = 0.12;
      power.value = inside ? 1 : 0;
    }
  };
  let was = null;
  const look = () => { const { here } = data.read(); if (here !== was) { was = here; dress(); } lay(); };
  return {
    update(next) { data = next; was = null; look(); },
    frame(dt, still) {
      if (!data?.running) return false;
      if (!still) time.value += dt;
      look();
      return true;
    },
  };
}
