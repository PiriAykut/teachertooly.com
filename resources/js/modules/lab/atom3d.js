import { glassOf, mesh, signs, swarm } from "./parts3d";
import { cloudOf, packed, shared, TINT } from "./atom.logic";

// Nucleus and electrons: on shells (Bohr), or as clouds of places where they can be met.
// data: { p, n, shells, filled, cloud, only, read() → seconds, running }
const WHITE = "#ffffff", FARS = [1.55, 2.2, 2.85, 3.5];


export default function atom(stage, THREE) {
  const { scene } = stage;
  const core = new THREE.Group(), rings = new THREE.Group(), clouds = new THREE.Group();
  scene.add(core, rings, clouds);
  const balls = swarm(THREE, core, 60, { r: 1, fine: 32 }), dots = swarm(THREE, scene, 24, { r: 1, fine: 28, material: { roughness: 0.75, clearcoat: 0 } });
  const words = signs(stage, THREE), pluses = [], minuses = [];
  const paint = { way: new THREE.MeshStandardMaterial({ color: "#8ea6c8", roughness: 0.5 }), glass: glassOf(THREE, { color: "#9cc3f5", opacity: 0.055 }) };
  const shells = FARS.map((r, n) => {
    const group = new THREE.Group();
    mesh(THREE, new THREE.TorusGeometry(1, 0.0075, 10, 160).rotateX(Math.PI / 2), paint.way, group);
    const glass = mesh(THREE, new THREE.SphereGeometry(1, 48, 32), paint.glass, group);
    glass.renderOrder = 10 - n;
    // Every shell lies a little differently, as no shell is a flat ring.
    group.rotation.set([0.1, -0.16, 0.14, -0.1][n], 0, [0.16, 0.1, -0.14, -0.12][n]);
    rings.add(group);
    return group;
  });
  const eye = new THREE.Vector3(), at = new THREE.Vector3(), up = new THREE.Vector3();
  let data = null, heap = [], key = "", cloudKey = "", places = [], size = 0.2;
  const farOf = (n) => FARS[n] * (data.shells.length < 3 ? 1.25 : 1);
  const lay = () => {
    const t = data.read();
    let k = 0;
    places = [];
    data.shells.forEach((count, n) => {
      for (let m = 0; m < count; m += 1, k += 1) {
        const a = (m / count) * Math.PI * 2 + Math.PI / 2 + (t * (n % 2 ? -1 : 1) * 1.1) / (1 + n * 0.45);
        at.set(Math.cos(a), 0, -Math.sin(a)).applyEuler(shells[n].rotation).multiplyScalar(farOf(n));
        places.push(at.clone());
        dots.put(k, at.x, at.y, at.z, 0.17, "#2f6df0");
      }
    });
    dots.done(k);
  };
  const face = () => {
    // The signs lie on the side of the balls that we see; those at the back are hidden by the balls.
    eye.copy(stage.camera.position).normalize();
    up.set(0, 1, 0).applyQuaternion(stage.camera.quaternion);
    const put = (list, n, text, r, from) => {
      while (list.length <= n) list.push(words.add(scene, { size: 1, over: false }));
      const sign = list[n];
      sign.size = r * 1.9;
      sign.say(text, { color: WHITE, weight: 800 });
      sign.sprite.position.copy(from).addScaledVector(eye, r * 1.03);
      sign.sprite.visible = true;
    };
    let many = 0;
    heap.forEach((one) => { if (one.proton) put(pluses, many++, "+", size, at.fromArray(one.at).multiplyScalar(size)); });
    pluses.forEach((sign, n) => { if (n >= many) sign.sprite.visible = false; });
    places.forEach((place, n) => put(minuses, n, "−", 0.17, place));
    minuses.forEach((sign, n) => { sign.sprite.visible = n < places.length && !data.cloud; });
  };
  return {
    update(next) {
      data = next;
      if (key !== `${data.p}|${data.n}`) {
        key = `${data.p}|${data.n}`;
        heap = packed(data.p, data.n);
        const wide = Math.max(1, ...heap.map((one) => Math.hypot(...one.at) + 1));
        size = Math.min(0.27, 1.02 / wide);
        heap.forEach(({ proton, at: [x, y, z] }, n) => balls.put(n, x * size, y * size, z * size, size, proton ? "#e0322c" : "#8796ab"));
        balls.done(heap.length);
      }
      core.scale.setScalar(data.cloud ? 0.35 : 1);
      rings.visible = dots.set.visible = !data.cloud;
      clouds.visible = data.cloud;
      shells.forEach((group, n) => { group.visible = n < data.shells.length; group.scale.setScalar(farOf(n)); });
      if (data.cloud) {
        const now = JSON.stringify([data.filled, data.only]);
        if (now !== cloudKey) {
          cloudKey = now;
          for (const one of [...clouds.children]) { one.geometry.dispose(); one.material.dispose(); clouds.remove(one); }
          for (const [id, count] of Object.entries(data.filled)) {
            if (data.only !== "all" && data.only !== id) continue;
            const far = farOf(Number(id[0]) - 1) * (Number(id[0]) === 1 ? 0.45 : 0.6), each = data.only === "all" ? 900 : 2600;
            (id[1] === "p" ? shared(count) : [count]).forEach((some, axis) => {
              if (!some) return;
              const shape = new THREE.BufferGeometry();
              shape.setAttribute("position", new THREE.Float32BufferAttribute(cloudOf(id, far, some * each, Math.random, axis).flat(), 3));
              const points = new THREE.Points(shape, new THREE.PointsMaterial({ color: new THREE.Color(TINT[id]).offsetHSL((axis - 1) * (id[1] === "p" ? 0.035 : 0), 0, 0), size: 0.045, transparent: true, opacity: data.only === "all" ? 0.7 : 0.6, depthWrite: false }));
              points.frustumCulled = false;
              clouds.add(points);
            });
          }
        }
        pluses.forEach(({ sprite }) => { sprite.visible = false; });
      }
      lay();
    },
    frame(dt, still) {
      if (!data) return false;
      if (data.running && !data.cloud) lay();
      if (!data.cloud) face(); else for (const { sprite } of [...pluses, ...minuses]) sprite.visible = false;
      return data.running && !still && !data.cloud;
    },
  };
}

