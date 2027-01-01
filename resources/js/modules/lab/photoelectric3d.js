import { parts } from "./newscience3d";
import { needs, onWay } from "./photoelectric.logic";

// An empty glass tube with two plates; light falls on the one, electrons fly to the other.
const [LEFT, RIGHT] = [-1.5, 1.5];
const LAMP = [0.45, 2.1, 1.5];
const MOST = 70;

export default function photoelectric(stage, THREE) {
  const { scene } = stage;
  const { metal, plain, glass, put, way, wire, round, meter, many, lay } = parts(THREE, scene);
  const steel = metal("#c3ccd5"), dark = metal("#66717d", 0.45);

  // Tube: a cylinder with round ends, drawn after what is in it.
  const tube = put(new THREE.CapsuleGeometry(1.02, 3.3, 24, 96).rotateZ(Math.PI / 2), glass(0.16));
  tube.renderOrder = 6;
  tube.userData.through = true;
  for (const x of [-2.6, 2.6]) {
    put(new THREE.CylinderGeometry(0.2, 0.27, 0.42, 48).rotateZ(x < 0 ? -Math.PI / 2 : Math.PI / 2), plain("#3f4b59"), [x, 0, 0]);
    put(new THREE.CylinderGeometry(0.045, 0.045, 1.05, 24).rotateZ(Math.PI / 2), steel, [x * 0.8, 0, 0]);
    const ring = put(new THREE.TorusGeometry(0.2, 0.03, 12, 48).rotateY(Math.PI / 2), steel, [x * 0.925, 0, 0]);
    ring.renderOrder = 7;
  }
  const face = metal("#a9b6c4", 0.34);
  put(new THREE.CylinderGeometry(0.74, 0.74, 0.09, 72).rotateZ(Math.PI / 2), face, [LEFT, 0, 0]);
  put(new THREE.TorusGeometry(0.74, 0.03, 16, 72).rotateY(Math.PI / 2), face, [LEFT, 0, 0]);
  const glow = put(new THREE.CircleGeometry(0.46, 48).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5, depthWrite: false }), [LEFT + 0.052, 0, 0]);
  put(new THREE.CylinderGeometry(0.62, 0.62, 0.06, 72).rotateZ(Math.PI / 2), metal("#b8c1ca", 0.3), [RIGHT, 0, 0]);
  put(new THREE.TorusGeometry(0.62, 0.025, 16, 72).rotateY(Math.PI / 2), steel, [RIGHT, 0, 0]);

  // The bench with the supply and the ammeter.
  put(round(6.2, 1.9, 0.14, 0.2).rotateX(Math.PI / 2), plain("#e9dcc6", 0.6), [0, -2.34, 0.1]);
  const supply = meter([-1.15, -1.83, 0.1], 1.7, 0.9), ammeter = meter([1.15, -1.83, 0.1], 1.7, 0.9, "#1f5f5b");
  const red = plain("#c62828", 0.4), blue = plain("#2454b5", 0.4);
  wire(way([-2.8, 0, 0], [-3, -0.05, 0], [-3.05, -0.9, 0.05], [-2.9, -1.75, 0.1], [-2, -1.83, 0.1]), blue);
  wire(way([2.8, 0, 0], [3, -0.05, 0], [3.05, -0.9, 0.05], [2.9, -1.75, 0.1], [2, -1.83, 0.1]), red);
  wire(way([-0.3, -1.83, 0.1], [0, -1.95, 0.12], [0.3, -1.83, 0.1]), red);
  for (const x of [-2.1, 2.1]) put(new THREE.CylinderGeometry(0.04, 0.055, 1.35, 24), dark, [x, -1.6, -0.25]);
  for (const x of [-2.1, 2.1]) put(new THREE.TorusGeometry(0.93, 0.035, 12, 48, Math.PI).rotateZ(Math.PI).rotateY(Math.PI / 2), dark, [x * 0.8, 0, 0]);

  // The lamp and its beam.
  const aim = new THREE.Vector3(LEFT + 0.06, 0, 0), from = new THREE.Vector3(...LAMP), along = aim.clone().sub(from), long = along.length();
  const lamp = new THREE.Group();
  lamp.position.copy(from);
  lamp.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), along.clone().normalize());
  scene.add(lamp);
  put(new THREE.CylinderGeometry(0.17, 0.33, 0.62, 48, 1, true), new THREE.MeshPhysicalMaterial({ color: "#37424f", roughness: 0.4, clearcoat: 0.6, side: THREE.DoubleSide }), [0, 0.3, 0], lamp);
  put(new THREE.SphereGeometry(0.175, 32, 20), plain("#37424f", 0.4), [0, 0.6, 0], lamp);
  put(new THREE.TorusGeometry(0.33, 0.025, 12, 48).rotateX(Math.PI / 2), steel, [0, 0, 0], lamp);
  const light = new THREE.MeshBasicMaterial({ toneMapped: false });
  put(new THREE.CircleGeometry(0.3, 40).rotateX(Math.PI / 2), light, [0, 0.04, 0], lamp);
  const beam = put(new THREE.CylinderGeometry(0.28, 0.4, long, 48, 1, true), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }), [0, -long / 2, 0], lamp);
  beam.userData.through = true;
  beam.renderOrder = 4;

  // Photons: short wave trains whose wavelength follows the colour.
  const PACKETS = 16;
  const photonMatter = new THREE.MeshBasicMaterial({ toneMapped: false });
  let photons = null;
  const bundle = (nm) => {
    const waves = 0.07 + nm / 4200;
    const points = Array.from({ length: 80 }, (_, n) => { const y = (n / 79 - 0.5) * 0.9; return new THREE.Vector3(Math.sin((y / waves) * 2 * Math.PI) * 0.085 * Math.exp(-((y / 0.27) ** 2)), y, 0); });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 120, 0.014, 8);
  };
  const flights = Array.from({ length: PACKETS }, (_, n) => ({ u: n / PACKETS, x: Math.cos(n * 2.4) * Math.sqrt((n % 7) / 7) * 0.26, z: Math.sin(n * 2.4) * Math.sqrt((n % 7) / 7) * 0.26 }));

  const electrons = many(MOST, 0.062, new THREE.MeshPhysicalMaterial({ color: "#1d6ff2", roughness: 0.25, clearcoat: 1, emissive: "#0b3fa8", emissiveIntensity: 0.5 }));
  let list = [], due = 0, data = null;
  const spot = new THREE.Object3D();

  const step = (dt) => {
    for (const one of flights) { one.u += dt * 0.55; if (one.u > 1) one.u -= 1; }
    if (data.K > 0) {
      due += dt * data.bright * 0.26;
      while (due >= 1) {
        due -= 1;
        if (list.length >= MOST) continue;
        const angle = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 0.44;
        list.push({ t: 0, need: needs(data.K, Math.random()), y: Math.sin(angle) * r, z: Math.cos(angle) * r, sy: Math.random() - 0.5, sz: Math.random() - 0.5 });
      }
    }
    for (const one of list) one.t += dt;
    list = list.filter((one) => { one.at = onWay(one.need, data.volts, one.t); return !one.at.back && one.at.far < 1 && Math.hypot(one.y + one.sy * one.at.side * 3, one.z + one.sz * one.at.side * 3) < 0.95 && one.t < 9; });
  };
  const draw = () => {
    lay(electrons, list.map((one) => [LEFT + 0.1 + one.at.far * (RIGHT - LEFT - 0.16), one.y + one.sy * (one.at.side * 3 + one.at.far * 0.25), one.z + one.sz * (one.at.side * 3 + one.at.far * 0.25)]));
    const count = Math.ceil((data.bright / 100) * PACKETS);
    photons.count = count;
    for (let n = 0; n < count; n++) {
      const one = flights[n], far = one.u * long;
      spot.position.set(one.x * (1 + one.u * 0.35), -far, one.z * (1 + one.u * 0.35));
      spot.scale.setScalar(Math.min(1, one.u * 8, (1 - one.u) * 12));
      spot.updateMatrix();
      photons.setMatrixAt(n, spot.matrix);
    }
    photons.instanceMatrix.needsUpdate = true;
  };
  return {
    update(next) {
      if (!photons || data?.nm !== next.nm) {
        if (photons) { lamp.remove(photons); photons.geometry.dispose(); }
        photons = new THREE.InstancedMesh(bundle(next.nm), photonMatter, PACKETS);
        photons.frustumCulled = false;
        lamp.add(photons);
      }
      const first = !data;
      if (data && (data.metal !== next.metal || next.K <= 0)) list = [];
      data = next;
      face.color.set(data.face);
      for (const one of [light, photonMatter, beam.material, glow.material]) one.color.set(data.colour);
      photonMatter.color.multiplyScalar(0.82);
      beam.material.opacity = data.bright ? 0.06 + data.bright * 0.0022 : 0;
      glow.material.opacity = data.bright * 0.006;
      light.color.lerp(new THREE.Color("#4b5563"), 1 - Math.min(1, data.bright / 25));
      supply.write(data.voltText, data.voltName);
      ammeter.write(data.ampText, data.ampName);
      // Opens with electrons on their way.
      if (first) for (let n = 0; n < 60; n++) step(0.04);
      draw();
    },
    frame(dt, still) {
      if (!data || still || (!data.bright && !list.length)) return false;
      step(dt);
      draw();
      return true;
    },
  };
}
