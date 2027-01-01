import { glassOf, mesh, signs, swarm } from "./parts3d";
import { latticeOf } from "./bonding.logic";
import molecule from "./molecule3d";

// Shells with their outer electrons while a bond forms; at the end the crystal or the molecule
// as it stands in space. data: { kind, ionic, done, charges, shape, looks, read() → { atoms, electrons, given, glow } }
const UNIT = 50;
export default function bonding(stage, THREE) {
  const { scene, camera } = stage;
  const steps = new THREE.Group(), crystal = new THREE.Group(), real = new THREE.Group();
  scene.add(steps, crystal, real);
  const shape = molecule({ ...stage, scene: real }, THREE);
  const words = signs(stage, THREE), fine = new THREE.SphereGeometry(1, 48, 32);
  const dots = swarm(THREE, steps, 40, { r: 1, fine: 24 });
  const shells = Array.from({ length: 5 }, () => {
    const group = new THREE.Group(), glass = mesh(THREE, fine, glassOf(THREE, { opacity: 0.3, roughness: 0.15, side: THREE.FrontSide }), group), core = mesh(THREE, fine, new THREE.MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 0.8 }), group);
    const rim = mesh(THREE, new THREE.TorusGeometry(1, 0.012, 10, 96), new THREE.MeshStandardMaterial({ roughness: 0.5, transparent: true }), group);
    steps.add(group);
    return { group, glass, core, rim, name: words.add(group, { high: 24 }), sign: words.add(group, { high: 24 }) };
  });
  const gold = new THREE.MeshPhysicalMaterial({ color: "#fcd34d", emissive: "#f59e0b", emissiveIntensity: 0.25, transparent: true, opacity: 0.5, roughness: 0.3, depthWrite: false });
  const glows = Array.from({ length: 4 }, () => mesh(THREE, fine, gold, steps));
  const labels = [];
  let data = null, built = "", ions = [];
  const lay = () => {
    const { atoms, electrons, given, glow } = data.read();
    shells.forEach(({ group, glass, core, rim, name, sign }, n) => {
      const one = atoms[n];
      group.visible = Boolean(one);
      if (!one) return;
      const r = one.r / UNIT, [light, dark] = data.looks[one.e], full = 1 - (one.empty ?? 0) * 0.72;
      group.position.set(one.at[0] / UNIT, -one.at[1] / UNIT, 0);
      glass.scale.setScalar(r); rim.scale.setScalar(r);
      glass.material.color.set(light); glass.material.opacity = 0.34 * full;
      rim.material.color.set(dark); rim.material.opacity = full;
      core.scale.setScalar(one.e === "H" ? 0.2 : 0.34);
      core.material.color.set(dark);
      name.say(one.e, { color: "#ffffff", weight: 800, rim: "rgb(15 23 42 / .4)" });
      sign.sprite.visible = Boolean(one.charge) && given > 0.9;
      if (one.charge) { sign.say(`${Math.abs(one.charge) > 1 ? Math.abs(one.charge) : ""}${one.charge > 0 ? "+" : "−"}`, { color: "#ffffff", back: one.charge > 0 ? "#dc2626" : "#1d4ed8", weight: 800 }); sign.sprite.position.set(r * 0.8, r * 0.85, 0); }
    });
    electrons.forEach(({ at, of, second, moved }, n) => dots.put(n, at[0] / UNIT, -at[1] / UNIT, 0, moved ? 0.115 : 0.095, second && of === atoms[0].e && !data.ionic ? "#f59e0b" : data.looks[of][1]));
    dots.done(electrons.length);
    glows.forEach((one, n) => {
      const spot = glow[n];
      one.visible = Boolean(spot) && given > 0;
      if (!spot) return;
      one.position.set(spot.at[0] / UNIT, -spot.at[1] / UNIT, 0);
      one.rotation.z = (-spot.deg * Math.PI) / 180;
      one.scale.set(0.34, 0.24 + spot.many * 0.15, 0.3).multiplyScalar(Math.max(0.01, given));
    });
  };
  const build = () => {
    if (built === data.kind) return;
    built = data.kind;
    for (const one of [...crystal.children]) if (!one.isSprite) crystal.remove(one);
    const { atoms, ties } = latticeOf(data.kind), wide = Math.max(...atoms.flatMap(({ at }) => at.map(Math.abs))), k = 1.62 / wide;
    const rod = new THREE.MeshStandardMaterial({ color: "#a5b3c6", roughness: 0.5 }), stick = new THREE.CylinderGeometry(0.03, 0.03, 1, 12), up = new THREE.Vector3(0, 1, 0);
    const paints = {};
    ions = atoms.map(({ e, at, r }, n) => {
      paints[e] ??= new THREE.MeshPhysicalMaterial({ color: data.looks[e][1], roughness: 0.25, clearcoat: 0.8 });
      const one = mesh(THREE, fine, paints[e], crystal, at.map((v) => v * k));
      // Smaller than they are, so that the inside is seen.
      one.scale.setScalar(r * k * 0.56);
      labels[n] ??= words.add(crystal, { size: 0.3, over: false });
      labels[n].size = Math.max(0.2, r * k * 0.5);
      labels[n].say(data.charges[e], { color: "#ffffff", weight: 800, rim: "rgb(15 23 42 / .45)" });
      return one;
    });
    labels.forEach(({ sprite }, n) => { sprite.visible = n < atoms.length; });
    for (const [a, b] of ties) {
      const [p, q] = [ions[a].position, ions[b].position], one = mesh(THREE, stick, rod, crystal);
      one.position.addVectors(p, q).multiplyScalar(0.5);
      one.quaternion.setFromUnitVectors(up, q.clone().sub(p).normalize());
      one.scale.y = p.distanceTo(q);
    }
  };
  const eye = new THREE.Vector3();
  return {
    update(next) {
      data = next;
      steps.visible = !data.done;
      crystal.visible = data.done && data.ionic;
      real.visible = data.done && !data.ionic;
      if (!data.done) lay(); else if (data.ionic) build(); else shape.update(data.shape);
    },
    frame(dt, still) {
      if (!data) return false;
      let again = false;
      if (!data.done) { if (data.running) { lay(); again = true; } } else if (!data.ionic) again = shape.frame(dt, still);
      else ions.forEach((one, n) => { eye.copy(camera.position).sub(one.position).normalize(); labels[n].sprite.position.copy(one.position).addScaledVector(eye, one.scale.x + 0.03); });
      words.fit();
      return again;
    },
  };
}
