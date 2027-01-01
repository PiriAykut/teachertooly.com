import { ATOM, mesh, signs } from "./parts3d";

// Balls and sticks (or balls as large as their clouds) where they really stand in space.
const WAALS = { H: 1.1, C: 1.7, N: 1.55, O: 1.52, F: 1.47, Cl: 1.75, Br: 1.85, S: 1.8, P: 1.8 };
const DARK = { H: "#1e293b", F: "#0f172a", S: "#0f172a", P: "#0f172a" };
const LONG = 0.5; // seconds to take a new shape

export default function molecule(stage, THREE) {
  const { scene, camera } = stage;
  const put = (geometry, material, parent, place) => mesh(THREE, geometry, material, parent, place);
  const ball = new THREE.SphereGeometry(1, 40, 28), stick = new THREE.CylinderGeometry(1, 1, 1, 20), lobe = new THREE.SphereGeometry(1, 24, 18);
  const paints = Object.fromEntries(Object.keys(WAALS).map((e) => [e, new THREE.MeshPhysicalMaterial({ color: ATOM[e][0], roughness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.12 })]));
  const wood = new THREE.MeshPhysicalMaterial({ color: "#94a1b2", roughness: 0.35, clearcoat: 0.5 });
  const ghost = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  const ring = new THREE.MeshBasicMaterial({ color: "#2563eb", side: THREE.BackSide });
  const cloud = new THREE.MeshPhysicalMaterial({ color: "#f5c542", transparent: true, opacity: 0.38, roughness: 0.3, depthWrite: false });
  const spark = new THREE.MeshStandardMaterial({ color: "#b45309", roughness: 0.4 });
  const arcs = new THREE.MeshBasicMaterial({ color: "#0f766e" });
  const all = new THREE.Group();
  scene.add(all);
  const words = signs(stage, THREE);
  const labels = [], badges = [];
  const angle = words.add(scene, { high: 27 });
  const arc = put(new THREE.BufferGeometry(), arcs, scene);
  let data = null, atoms = [], bonds = [], lobes = [], from = [], now = [], t = 1;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), eye = new THREE.Vector3();
  const sizeOf = (e) => (data.space ? WAALS[e] : 0.2 + ATOM[e][1] * 0.28);

  const lay = (u) => {
    now = data.atoms.map(({ at }, n) => at.map((v, k) => from[n][k] + (v - from[n][k]) * u));
    atoms.forEach((one, n) => { one.position.set(...now[n]); one.scale.setScalar(one.userData.born ? Math.max(0.01, u) : 1); });
    data.bonds.forEach(([i, k, order], n) => {
      a.set(...now[i]); b.set(...now[k]);
      const long = a.distanceTo(b), mid = c.addVectors(a, b).multiplyScalar(0.5), way = b.clone().sub(a).normalize();
      // Two or three sticks lie in the plane of what else hangs on these atoms.
      const beside = data.bonds.find(([x, y], m) => m !== n && [x, y].some((at) => at === i || at === k));
      if (beside) side.set(...now[[i, k].includes(beside[0]) ? beside[1] : beside[0]]).sub(mid); else side.set(0, 1, 0);
      side.addScaledVector(way, -side.dot(way));
      if (side.length() < 0.15) side.set(Math.abs(way.y) > 0.9 ? 1 : 0, Math.abs(way.y) > 0.9 ? 0 : 1, 0).addScaledVector(way, -way.y);
      side.normalize();
      bonds[n].position.copy(mid);
      bonds[n].quaternion.setFromUnitVectors(up, way);
      bonds[n].children.forEach((one, m) => {
        if (one.userData.fat) { one.scale.set(0.3, long * 0.5, 0.3); return; }
        const thick = order > 1 ? 0.06 : 0.085, off = (m - (order - 1) / 2) * 0.2;
        one.scale.set(thick, long, thick);
        one.position.copy(side).applyQuaternion(bonds[n].quaternion.clone().invert()).multiplyScalar(off);
      });
    });
    lobes.forEach(({ n, way, group }) => {
      a.set(...way);
      const r = sizeOf(data.atoms[n].e);
      group.position.set(...now[n]).addScaledVector(a, r + 0.3);
      group.quaternion.setFromUnitVectors(up, a);
      group.scale.setScalar(u);
    });
    const spot = data.angle;
    arc.visible = angle.sprite.visible = Boolean(spot) && !data.space && u === 1;
    if (arc.visible) {
      const [p, q, o] = [spot.a, spot.b, spot.n].map((n) => new THREE.Vector3(...now[n]));
      const [v1, v2] = [p.sub(o).normalize(), q.sub(o).normalize()], turn = v1.angleTo(v2), r = 0.66;
      // Where the two are in one line any plane will do.
      const other = turn > 3.05 ? new THREE.Vector3(0, 1, 0).addScaledVector(v1, -v1.y).normalize() : v2.clone().addScaledVector(v1, -v1.dot(v2)).normalize();
      const at = (x) => o.clone().addScaledVector(v1, Math.cos(x) * r).addScaledVector(other, Math.sin(x) * r);
      arc.geometry.dispose();
      arc.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 25 }, (_, n) => at((n / 24) * turn))), 48, 0.022, 10);
      angle.sprite.position.copy(at(turn / 2)).sub(o).multiplyScalar(1.5).add(o);
      angle.say(spot.text, { color: "#ffffff", back: "#0f766e" });
    }
  };
  const face = () => {
    // Letters lie on the side of the ball that we see.
    data.atoms.forEach(({ e }, n) => {
      const r = sizeOf(e) * (atoms[n].scale.x || 1);
      eye.copy(camera.position).sub(atoms[n].position).normalize();
      labels[n].sprite.position.copy(atoms[n].position).addScaledVector(eye, r + 0.1);
      side.set(0, 1, 0).applyQuaternion(camera.quaternion);
      a.set(1, 0, 0).applyQuaternion(camera.quaternion);
      badges[n].sprite.position.copy(atoms[n].position).addScaledVector(side, r * 0.95).addScaledVector(a, r * 0.95).addScaledVector(eye, r);
    });
    words.fit();
  };
  const seen = new THREE.Vector3();
  return {
    update(next) {
      const old = data, same = old && old.atoms.length === next.atoms.length && next.atoms.every((one, n) => old.atoms[n].e === one.e && one.at.every((v, k) => Math.abs(v - old.atoms[n].at[k]) < 1e-6)) && JSON.stringify(old.bonds) === JSON.stringify(next.bonds);
      const was = now;
      data = next;
      // A new atom comes out of the one it hangs on.
      const born = (n) => { const bond = next.bonds.find(([x, y]) => (x === n && was[y]) || (y === n && was[x])); return bond ? was[bond[0] === n ? bond[1] : bond[0]] : next.atoms[n].at; };
      const kept = (n) => old && was[n] && old.atoms[n].e === next.atoms[n].e && next.atoms.length >= old.atoms.length && old.atoms.every(({ e }, k) => next.atoms[k].e === e);
      from = next.atoms.map((_, n) => (kept(n) ? was[n] : born(n)));
      t = same || !old || next.still ? 1 : 0;
      all.clear();
      atoms = next.atoms.map(({ e, chosen }, n) => {
        const group = new THREE.Group(), r = sizeOf(e);
        const one = put(ball, paints[e], group);
        one.scale.setScalar(r);
        group.userData = { id: next.free ? `a${n}` : undefined, born: !kept(n) };
        if (chosen) { const halo = put(ball, ring, group); halo.scale.setScalar(r * 1.13 + 0.02); halo.userData.through = true; }
        all.add(group);
        return group;
      });
      bonds = next.bonds.map(([, , order], n) => {
        const group = new THREE.Group();
        for (let k = 0; k < order; k += 1) put(stick, wood, group);
        const fat = put(stick, ghost, group);
        fat.userData.fat = true;
        group.userData = { id: next.free && !next.space ? `b${n}` : undefined };
        group.visible = !next.space;
        all.add(group);
        return group;
      });
      lobes = next.space ? [] : next.lobes.map(({ n, way }) => {
        const group = new THREE.Group(), body = put(lobe, cloud, group);
        body.scale.set(0.24, 0.36, 0.24);
        body.userData.through = true;
        for (const x of [-0.09, 0.09]) put(lobe, spark, group, [x, 0.06, 0]).scale.setScalar(0.045);
        all.add(group);
        return { n, way, group };
      });
      while (labels.length < next.atoms.length) { labels.push(words.add(scene, { size: 0.4, over: false })); badges.push(words.add(scene, { high: 22 })); }
      labels.forEach(({ sprite }, n) => { sprite.visible = n < next.atoms.length && next.names; });
      badges.forEach(({ sprite }, n) => { sprite.visible = n < next.atoms.length && next.atoms[n].open > 0; });
      next.atoms.forEach(({ e, open }, n) => {
        labels[n].size = next.space ? 0.8 : e === "H" ? 0.37 : 0.54;
        labels[n].say(e, { color: DARK[e] ?? "#ffffff", weight: 800, rim: DARK[e] ? "rgb(255 255 255 / .6)" : "rgb(15 23 42 / .55)" });
        if (open) badges[n].say(open, { color: "#ffffff", back: "#ea580c", weight: 800 });
      });
      lay(t);
      face();
    },
    frame(dt, still) {
      if (!data) return false;
      const moving = t < 1;
      if (moving) { t = still ? 1 : Math.min(1, t + dt / LONG); lay(1 - (1 - t) ** 3); }
      // The letters follow the eye.
      const turned = seen.distanceToSquared(camera.position) > 1e-8;
      if (moving || turned) { seen.copy(camera.position); face(); }
      return moving || turned;
    },
  };
}
