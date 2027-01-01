import { BALL, BALLS, JAR, levelOf, makeBalls, moveBalls } from "./matter.logic";
import { ATOM, flames, glassOf, iceCubes, mesh, metalOf } from "./parts3d";

// Solid, liquid and gas in a closed jar on a burner. Where the particles are is not part of the
// tool's contents: every screen has its own dance, led by the same heat.

const at = (deg, far) => [Math.cos((deg * Math.PI) / 180) * far, Math.sin((deg * Math.PI) / 180) * far, 0];
// The molecules, as atoms around their middle (in units of the particle's size).
const shapes = {
  water: [["O", 0, -0.08, 0, 0.78], ["H", ...at(37.75, 0.5), 0.48], ["H", ...at(142.25, 0.5), 0.48]],
  oxygen: [["O", -0.25, 0, 0, 0.68], ["O", 0.25, 0, 0, 0.68]],
  mercury: [["Hg", 0, 0, 0, 0.96]], iron: [["Fe", 0, 0, 0, 0.96]],
  alcohol: [["C", -0.42, -0.1, 0, 0.5], ["C", 0, 0.14, 0, 0.5], ["O", 0.4, -0.1, 0, 0.5], ["H", 0.66, 0.1, 0, 0.3], ["H", -0.66, 0.08, 0, 0.3], ["H", -0.46, -0.3, 0.23, 0.3], ["H", -0.46, -0.3, -0.23, 0.3], ["H", 0, 0.34, 0.23, 0.3], ["H", 0, 0.34, -0.23, 0.3]],
};
const metals = { Hg: "#c3ccd6", Fe: "#a9adb3" };
const bodies = { water: "#7cc3f2", alcohol: "#c9b8f5", oxygen: "#9cc8f5", mercury: "#b8c2cc", iron: "#f08a3c" };

export default function matter(stage, THREE) {
  const { scene } = stage;
  const put = (geometry, material, place, parent = scene) => mesh(THREE, geometry, material, parent, place);
  const steel = metalOf(THREE), dark = metalOf(THREE, "#6b7782", 0.4);
  const [R, H] = [JAR.r + 0.04, JAR.high];

  // Burner, plate and legs.
  put(new THREE.CylinderGeometry(1.4, 1.5, 0.1, 72), new THREE.MeshStandardMaterial({ color: "#3b4652", roughness: 0.6, metalness: 0.3 }), [0, -0.68, 0]);
  for (let n = 0; n < 3; n += 1) put(new THREE.CylinderGeometry(0.045, 0.045, 0.55, 16), steel, [Math.cos(n * 2.094 + 0.5) * 1.06, -0.37, Math.sin(n * 2.094 + 0.5) * 1.06]);
  const plate = put(new THREE.CylinderGeometry(1.22, 1.22, 0.07, 72), new THREE.MeshStandardMaterial({ color: "#8b96a1", metalness: 0.9, roughness: 0.35 }), [0, -0.075, 0]);
  const fire = flames(THREE);
  fire.group.position.y = -0.6;
  const ice = iceCubes(THREE);
  ice.position.y = -0.6;
  scene.add(fire.group, ice);
  const burner = put(new THREE.TorusGeometry(0.62, 0.05, 12, 48).rotateX(Math.PI / 2), dark, [0, -0.58, 0]);

  // The jar: a round edge below, a neck ring and a stopper that the thermometer goes through.
  const wall = [[0, -0.03], [R - 0.12, -0.03], [R - 0.05, -0.012], [R - 0.012, 0.03], [R, 0.1], [R, H + 0.02]].map(([x, y]) => new THREE.Vector2(x, y));
  put(new THREE.LatheGeometry(wall, 96), glassOf(THREE), [0, 0, 0]).renderOrder = 5;
  put(new THREE.TorusGeometry(R, 0.03, 16, 96).rotateX(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: "#b9d9e6", transparent: true, opacity: 0.65, roughness: 0.05, clearcoat: 1 }), [0, H + 0.02, 0]);
  put(new THREE.CylinderGeometry(R + 0.03, R + 0.03, 0.1, 96), steel, [0, H + 0.1, 0]);
  put(new THREE.CylinderGeometry(R - 0.02, R - 0.02, 0.06, 96), new THREE.MeshStandardMaterial({ color: "#1f2933", roughness: 0.8 }), [0, H + 0.03, 0]);

  const meter = new THREE.Group();
  meter.position.set(0.52, 0, -0.72);
  scene.add(meter);
  const [low, high] = [0.45, 3.84];
  put(new THREE.CapsuleGeometry(0.055, high - low + 0.3, 8, 24), glassOf(THREE, { opacity: 0.35 }), [0, (low + high) / 2, 0], meter);
  const red = new THREE.MeshPhysicalMaterial({ color: "#d81f2a", roughness: 0.3, clearcoat: 0.6 });
  put(new THREE.SphereGeometry(0.075, 24, 16), red, [0, low - 0.16, 0], meter);
  const column = put(new THREE.CylinderGeometry(0.026, 0.026, 1, 16).translate(0, 0.5, 0), red, [0, low - 0.16, 0], meter);
  const tick = new THREE.MeshBasicMaterial({ color: "#475569" });
  for (let n = 0; n <= 16; n += 1) put(new THREE.BoxGeometry(n % 4 ? 0.05 : 0.085, 0.008, 0.008), tick, [n % 4 ? 0.02 : 0.03, low + 0.05 + (n / 16) * (high - low - 0.1), 0.056], meter);
  put(new THREE.CylinderGeometry(0.12, 0.14, 0.16, 32), new THREE.MeshStandardMaterial({ color: "#2b3a47", roughness: 0.7 }), [0, H + 0.19, 0], meter);

  // The body of the matter as the eye sees it, faint around the particles: a block, then a liquid.
  const clear = (opacity) => new THREE.MeshPhysicalMaterial({ transparent: true, opacity, roughness: 0.08, clearcoat: 1, depthWrite: false });
  const block = put(new THREE.BoxGeometry(1, 1, 1), clear(0.14), [0, 0, 0]);
  const pool = put(new THREE.CylinderGeometry(JAR.r, JAR.r, 1, 96).translate(0, 0.5, 0), clear(0.24), [0, 0, 0]);
  const face = put(new THREE.CircleGeometry(JAR.r, 96).rotateX(-Math.PI / 2), clear(0.3), [0, 0, 0]);
  const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshPhysicalMaterial({ color: "#fff", transparent: true, opacity: 0.45, roughness: 0.05, clearcoat: 1, depthWrite: false }), 26);
  bubbles.frustumCulled = false;
  scene.add(bubbles);

  let data = null, list = [], kind = null, sets = [], level = 0, time = 0;
  const turns = Array.from({ length: BALLS }, () => ({ turn: new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6), a: Math.random() * 3 - 1.5, b: Math.random() * 3 - 1.5 }));
  const place = new THREE.Object3D(), spot = new THREE.Vector3();
  const dress = () => {
    for (const set of sets) { scene.remove(set); set.geometry.dispose(); set.material.dispose(); set.dispose(); }
    const atoms = data.look === "balls" ? [["", 0, 0, 0, 0.94]] : shapes[data.kind];
    sets = atoms.map(([e, , , , size]) => {
      const metal = metals[e] ?? (data.look === "balls" && ["iron", "mercury"].includes(data.kind) && metals[{ iron: "Fe", mercury: "Hg" }[data.kind]]);
      const matter3 = new THREE.MeshPhysicalMaterial(metal ? { color: metal, metalness: 0.75, roughness: data.kind === "mercury" ? 0.12 : 0.34, clearcoat: 0.3, envMapIntensity: 1.5 } : { color: e ? ATOM[e][0] : data.color, roughness: 0.25, clearcoat: 0.7 });
      const fine = atoms.length > 3 ? (size < 0.4 ? 10 : 14) : 22;
      const set = new THREE.InstancedMesh(new THREE.SphereGeometry((BALL / 2) * size, fine, Math.round(fine * 0.7)), matter3, BALLS);
      set.frustumCulled = false;
      scene.add(set);
      return set;
    });
    sets.atoms = atoms;
  };
  const lay = (seconds) => {
    const now = data.read();
    for (let left = seconds; left > 0; left -= 0.016) moveBalls(list, now, Math.min(left, 0.016));
    time += seconds;
    sets.forEach((set, k) => {
      const [, x, y, z] = sets.atoms[k];
      list.forEach((p, n) => {
        const { turn, a, b } = turns[n];
        // Held in the solid, rolling in the liquid, spinning freely in the gas.
        if (!k && seconds && p.phase) { const fast = p.phase === 2 ? 2.4 : 0.8; turn.x += a * seconds * fast; turn.y += b * seconds * fast; }
        place.position.set(x * BALL, y * BALL, z * BALL).applyEuler(turn).add(spot.set(p.x, p.y, p.z));
        place.updateMatrix();
        set.setMatrixAt(n, place.matrix);
      });
      set.instanceMatrix.needsUpdate = true;
    });
    const firm = list.filter((p) => !p.phase);
    block.visible = firm.length > 3;
    if (block.visible) {
      const ends = ["x", "y", "z"].map((key) => [Math.min(...firm.map((p) => p.site[key])) - BALL / 2, Math.max(...firm.map((p) => p.site[key])) + BALL / 2]);
      block.scale.set(...ends.map(([a, b]) => b - a));
      block.position.set(...ends.map(([a, b]) => (a + b) / 2));
      block.material.opacity = 0.14 * (1 - now.melted * 0.7);
    }
    const aim = levelOf(list);
    level += (aim - level) * (seconds ? Math.min(1, seconds * 4) : 1);
    pool.visible = face.visible = level > 0.08;
    pool.scale.y = Math.max(0.01, level);
    face.position.y = level + 0.002;
    const boiling = now.phase === "boiling" && level > 0.15;
    bubbles.visible = boiling && data.way >= 0;
    if (bubbles.visible) for (let n = 0; n < bubbles.count; n += 1) {
      const part = (time * (0.55 + (n % 5) * 0.11) + n * 0.37) % 1, far = Math.sqrt((n + 0.5) / 26) * 0.95;
      place.position.set(Math.cos(n * 2.4) * far + Math.sin(time * 5 + n) * 0.02, part * level, Math.sin(n * 2.4) * far);
      place.scale.setScalar(0.02 + part * 0.05);
      place.updateMatrix();
      bubbles.setMatrixAt(n, place.matrix);
      place.scale.setScalar(1);
    }
    bubbles.instanceMatrix.needsUpdate = true;
    const [cold, hot] = [now.temps[0], now.temps[5]];
    column.scale.y = 0.21 + ((now.temp - cold) / (hot - cold)) * (high - low - 0.1);
    fire.run(seconds);
  };
  return {
    update(next) {
      const other = !data || data.kind !== next.kind, dressed = other || data.look !== next.look;
      data = next;
      if (other) { kind = data.kind; list = makeBalls(kind); for (let n = 0; n < 150; n += 1) moveBalls(list, data.read(), 0.016); }
      if (dressed) dress();
      for (const one of [block, pool, face]) one.material.color.set(bodies[kind]);
      pool.material.metalness = face.material.metalness = block.material.metalness = ["mercury", "iron"].includes(kind) ? 0.6 : 0;
      fire.group.visible = data.way > 0;
      ice.visible = data.way < 0;
      burner.visible = data.way >= 0;
      plate.material.emissive.set(data.way > 0 ? "#7f1d1d" : "#000000");
      // A jump to another state is carried out at once when nothing may move.
      if (data.still) for (let n = 0; n < 150; n += 1) moveBalls(list, data.read(), 0.016);
      lay(0);
    },
    frame(dt, still) {
      if (!data || (still && !data.way)) return false;
      lay(still ? 0.05 : Math.min(dt, 0.05));
      return true;
    },
  };
}
