import { LITRE, makeGas, MOST, moveGas, pace } from "./gaslaw.logic";

// The cylinder with its piston, in 3D: real proportions of speed, each hit on a wall lights up.
const ATOMS = { he: [[0, 0, 0.62, "#f2c14e"]], ar: [[0, 0, 1, "#a06be0"]], n2: [[-0.42, 0, 0.8, "#3b6fe0"], [0.42, 0, 0.8, "#3b6fe0"]], o2: [[-0.42, 0, 0.78, "#d8382f"], [0.42, 0, 0.78, "#d8382f"]], co2: [[0, 0, 0.82, "#454b55"], [-0.85, 0, 0.72, "#d8382f"], [0.85, 0, 0.72, "#d8382f"]] };
const SIZE = 0.045;
const FLASHES = 70;

export default function gaslaw(stage, THREE) {
  const { scene } = stage;
  const metal = (color, roughness = 0.28) => new THREE.MeshStandardMaterial({ color, metalness: 1, roughness, envMapIntensity: 1.6 });
  const steel = metal("#c9d2da"), dark = metal("#6b7782", 0.4), brass = metal("#d9a441");
  const put = (geometry, material, parent = scene, y = 0) => { const mesh = new THREE.Mesh(geometry, material); mesh.position.y = y; parent.add(mesh); return mesh; };
  const ring = (r, tube) => new THREE.TorusGeometry(r, tube, 16, 72).rotateX(Math.PI / 2);

  // Stand, plate and glass.
  put(new THREE.CylinderGeometry(1.35, 1.45, 0.1, 72), new THREE.MeshStandardMaterial({ color: "#3b4652", roughness: 0.6, metalness: 0.3 }), scene, -0.62);
  for (let n = 0; n < 3; n++) { const leg = put(new THREE.CylinderGeometry(0.045, 0.045, 0.5, 16), steel, scene, -0.34); leg.position.x = Math.cos(n * 2.094 + 0.5) * 1.02; leg.position.z = Math.sin(n * 2.094 + 0.5) * 1.02; }
  const plate = put(new THREE.CylinderGeometry(1.14, 1.14, 0.09, 72), new THREE.MeshStandardMaterial({ color: "#8b96a1", metalness: 0.9, roughness: 0.35 }), scene, -0.05);
  const glass = new THREE.MeshPhysicalMaterial({ color: "#d8ecf5", transparent: true, opacity: 0.16, roughness: 0.04, metalness: 0, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
  const tube = put(new THREE.CylinderGeometry(1.05, 1.05, 3.05, 96, 1, true), glass, scene, 1.52);
  tube.renderOrder = 5;
  const edge = new THREE.MeshPhysicalMaterial({ color: "#b9d9e6", transparent: true, opacity: 0.6, roughness: 0.05, clearcoat: 1 });
  put(ring(1.05, 0.025), edge, scene, 3.05);
  put(ring(1.05, 0.03), steel, scene, 0);
  const marks = new THREE.MeshBasicMaterial({ color: "#475569" });
  for (let v = 5; v <= 40; v += 5) { const mark = put(new THREE.TorusGeometry(1.062, v % 10 ? 0.005 : 0.009, 8, 20, v % 10 ? 0.22 : 0.42).rotateX(-Math.PI / 2), marks, scene, v * LITRE); mark.rotation.y = -0.9; }
  for (const v of [10, 20, 30, 40]) {
    const sheet = document.createElement("canvas");
    sheet.width = 160; sheet.height = 64;
    const pen = sheet.getContext("2d");
    pen.font = "600 46px system-ui, sans-serif"; pen.fillStyle = "#334155"; pen.textAlign = "center"; pen.fillText(`${v} L`, 80, 50);
    const map = new THREE.CanvasTexture(sheet);
    map.colorSpace = THREE.SRGBColorSpace;
    const note = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false }));
    note.scale.set(0.42, 0.168, 1);
    note.position.set(-1.36, v * LITRE, 0);
    scene.add(note);
  }

  // The piston with its rod, weights (held pressure) and clamps (held volume).
  const piston = new THREE.Group();
  piston.userData.drag = "piston";
  scene.add(piston);
  put(new THREE.CylinderGeometry(1.02, 1.02, 0.2, 72), steel, piston, 0.1);
  for (const y of [0.06, 0.14]) put(ring(1.022, 0.014), new THREE.MeshStandardMaterial({ color: "#1f2933", roughness: 0.8 }), piston, y);
  put(new THREE.CylinderGeometry(0.1, 0.1, 0.62, 32), steel, piston, 0.5);
  const knob = put(new THREE.CylinderGeometry(0.46, 0.46, 0.11, 48), new THREE.MeshPhysicalMaterial({ color: "#0f766e", roughness: 0.35, clearcoat: 0.7 }), piston, 0.85);
  const weights = Array.from({ length: 5 }, (_, n) => put(new THREE.CylinderGeometry(0.5 - n * 0.045, 0.5 - n * 0.045, 0.11, 48), brass, piston, 0.97 + n * 0.12));
  const clamps = [1, -1].map((side) => { const one = new THREE.Group(); put(new THREE.BoxGeometry(0.34, 0.08, 0.2), new THREE.MeshStandardMaterial({ color: "#c81e1e", roughness: 0.5 }), one, 0.27).position.x = side * 0.98; put(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 16), dark, one, 0.36).position.x = side * 1.11; piston.add(one); return one; });

  // The gas: one set of balls for each atom of its molecule.
  const ball = new THREE.SphereGeometry(SIZE, 20, 14);
  const gasMatter = new THREE.MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 0.6 });
  const sets = [0, 1, 2].map(() => { const set = new THREE.InstancedMesh(ball, gasMatter, MOST); set.frustumCulled = false; set.setColorAt(0, new THREE.Color("#fff")); scene.add(set); return set; });
  const haze = put(new THREE.CylinderGeometry(1, 1, 1, 64), new THREE.MeshBasicMaterial({ color: "#f97316", transparent: true, opacity: 0.05, depthWrite: false }));
  const list = makeGas().map((p) => ({ ...p, y: p.y * 1.6, turn: new THREE.Euler(Math.random() * 6, Math.random() * 6, 0), spin: Math.random() * 3 - 1.5 }));
  const flash = new THREE.InstancedMesh(new THREE.RingGeometry(0.5, 1, 28), new THREE.MeshBasicMaterial({ color: "#f59e0b", transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false }), FLASHES);
  flash.frustumCulled = false;
  scene.add(flash);
  let hits = [];
  const TRAIL = 220;
  const way = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(TRAIL * 3), 3));
  const trail = new THREE.Line(way, new THREE.LineBasicMaterial({ color: "#db2777" }));
  trail.frustumCulled = false;
  scene.add(trail);
  let trace = [];

  // Burner and cold.
  const fire = new THREE.Group();
  scene.add(fire);
  const blaze = (colour, strong) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { time: { value: 0 }, colour: { value: new THREE.Color(colour) } },
    vertexShader: `uniform float time; varying float up; varying float face; void main() { up = uv.y; vec3 p = position; float sway = up * up; p.x += sin(time * 9. + position.y * 9. + modelMatrix[3].x * 7.) * .05 * sway; p.z += cos(time * 7.5 + modelMatrix[3].z * 9.) * .05 * sway; p.y *= 1. + sin(time * 13. + modelMatrix[3].x * 11.) * .12; vec4 at = modelViewMatrix * vec4(p, 1.); face = abs(dot(normalize(normalMatrix * normal), normalize(-at.xyz))); gl_Position = projectionMatrix * at; }`,
    fragmentShader: `uniform vec3 colour; varying float up; varying float face; void main() { gl_FragColor = vec4(colour, smoothstep(0., .18, up) * (1. - up) * face * ${strong}); }`,
  });
  const outer = blaze("#ff7a1a", "1.5"), inner = blaze("#5aa0ff", "1.3");
  for (let n = 0; n < 9; n++) {
    const r = n ? 0.62 : 0, a = n * Math.PI / 4;
    for (const [matter, wide, high] of [[outer, 0.15, 0.55], [inner, 0.08, 0.28]]) { const one = put(new THREE.ConeGeometry(wide, high, 20, 8, true), matter, fire, -0.57 + high / 2); one.position.x = Math.cos(a) * r; one.position.z = Math.sin(a) * r; }
  }
  const burner = put(new THREE.TorusGeometry(0.62, 0.05, 12, 48).rotateX(Math.PI / 2), dark, scene, -0.55);
  const ice = new THREE.Group();
  scene.add(ice);
  for (let n = 0; n < 26; n++) { const cube = put(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshPhysicalMaterial({ color: "#cfeaff", transparent: true, opacity: 0.72, roughness: 0.08, clearcoat: 1 }), ice); const r = Math.sqrt((n + 0.5) / 26) * 0.95; cube.position.set(Math.cos(n * 2.4) * r, -0.45 + (n % 3) * 0.1, Math.sin(n * 2.4) * r); cube.rotation.set(n, n * 2, n * 3); }

  let data = null;
  let base = [];
  const colour = new THREE.Color(), slow = new THREE.Color("#2563eb"), even = new THREE.Color("#f4b43c"), quick = new THREE.Color("#dc2626");
  const place = new THREE.Object3D(), spot = new THREE.Vector3();
  const byTemp = (T) => colour.copy(T < 300 ? slow : quick).lerp(even, Math.max(0, 1 - Math.abs(T - 300) / 220));

  const lay = (now, seconds) => {
    const high = now.V * LITRE, count = Math.round(now.n / 2 * MOST), atoms = ATOMS[data.gas], speed = pace(data.gas, now.T), r = SIZE * (atoms.length > 1 ? 1.2 : atoms[0][2]);
    const fresh = [];
    if (seconds) moveGas(list, { count, high, speed, r }, seconds, fresh);
    for (const p of list) if (p.y > high - r) p.y = high - r;
    piston.position.y = high;
    plate.material.emissive.set(data.way > 0 && data.hold !== "T" ? "#b91c1c" : "#000000");
    haze.scale.set(1, high, 1);
    haze.position.y = high / 2;
    haze.material.color.copy(byTemp(now.T));
    haze.material.opacity = 0.03 + Math.abs(now.T - 300) / 300 * 0.09;
    // Colour for speed compares with this gas at 300 K, so warming is seen as a change of colour.
    const usual = speed / Math.sqrt(now.T / 300) * 1.6;
    sets.forEach((set, k) => {
      set.visible = k < atoms.length;
      if (!set.visible) return;
      set.count = count;
      const [x, y, size] = atoms[k];
      for (let n = 0; n < count; n++) {
        const p = list[n];
        if (!k && seconds) { p.turn.x += p.spin * seconds * 2; p.turn.y += p.spin * seconds * 1.4; }
        place.position.set(x * SIZE * 1.3, y * SIZE, 0).applyEuler(p.turn).add(spot.set(p.x, p.y, p.z));
        const big = data.track && n === 0 ? 1.7 : 1;
        place.scale.setScalar(size * big);
        place.updateMatrix();
        set.setMatrixAt(n, place.matrix);
        if (data.track && n === 0) colour.set("#db2777");
        else if (data.tint) { const u = Math.hypot(p.dx, p.dy, p.dz) * speed / usual; if (u < 1) colour.copy(slow).lerp(even, u); else colour.copy(even).lerp(quick, Math.min(1, (u - 1) / 0.9)); } else colour.copy(base[k]);
        set.setColorAt(n, colour);
      }
      set.instanceMatrix.needsUpdate = true;
      set.instanceColor.needsUpdate = true;
    });
    // Hits on the walls: rings that widen and go.
    hits = [...hits.map((hit) => [...hit.slice(0, 4), hit[4] + (seconds ?? 0)]).filter((hit) => hit[4] < 0.3), ...fresh.slice(0, 24).map((hit) => [...hit, 0])].slice(-FLASHES);
    flash.visible = data.hits;
    flash.count = hits.length;
    hits.forEach(([x, y, z, flat, age], n) => {
      place.position.set(flat ? x : x * 1.03, flat ? (y ? high - 0.004 : 0.006) : Math.min(y, high), flat ? z : z * 1.03);
      if (flat) place.rotation.set(Math.PI / 2, 0, 0); else place.rotation.set(0, Math.atan2(x, z), 0);
      place.scale.setScalar((0.02 + age * 0.34) * (1 - (age / 0.3) ** 3));
      place.updateMatrix();
      flash.setMatrixAt(n, place.matrix);
    });
    place.rotation.set(0, 0, 0);
    flash.instanceMatrix.needsUpdate = true;
    trail.visible = data.track;
    if (data.track && seconds) {
      trace = [...trace, [list[0].x, list[0].y, list[0].z]].slice(-TRAIL);
      const at = way.attributes.position;
      trace.forEach((one, n) => at.setXYZ(n, ...one));
      at.needsUpdate = true;
      way.setDrawRange(0, trace.length);
    } else if (!data.track) trace = [];
  };
  return {
    update(next) {
      data = next;
      base = ATOMS[data.gas].map((one) => new THREE.Color(one[3]));
      weights.forEach((one, n) => { one.visible = data.hold === "P" && n < Math.round(Math.min(5, Math.max(1, data.press * 1.5))); });
      clamps.forEach((one) => { one.visible = data.hold === "V"; });
      if (data.free) piston.userData.drag = "piston"; else delete piston.userData.drag;
      knob.material.color.set(data.free ? "#0f766e" : "#64748b");
      fire.visible = data.way > 0 && data.hold !== "T";
      burner.visible = !(data.way < 0 && data.hold !== "T");
      ice.visible = data.way < 0 && data.hold !== "T";
      lay(data.read(), 0);
    },
    frame(dt, still) {
      if (!data || (still && !data.way)) return false;
      outer.uniforms.time.value += dt;
      inner.uniforms.time.value += dt;
      for (let left = still ? 0 : dt; left > 0; left -= 0.02) lay(data.read(), Math.min(0.02, left));
      if (still) lay(data.read(), 0);
      return true;
    },
  };
}
