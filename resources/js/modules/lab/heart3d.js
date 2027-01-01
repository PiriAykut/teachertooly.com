import { body, cut, geometryOf, ghost, joined, living, pieces, redCell, route, smoother, swarm } from "./biology3d";
import { fraction } from "./biology.logic";
import { hollows } from "./heart3d.data";

// A real heart (from scans), opened or whole, beating in step with the tool's clock. Its chambers,
// valves, cords and muscles are in the scan; how they move is ours.
const MID = [0.018, 1.312, 0.014], SIZE = 20; // the scan is in metres; Heart.jsx places names the same way
const put = (p) => p.map((v, n) => (v - MID[n]) * SIZE);
// The middle lines of the chambers: muscle squeezes towards them.
const axes = { 1: [[-0.02, 1.335, 0.02], [-0.02, 1.285, 0.018]], 2: [[0.005, 1.33, -0.012], [0.04, 1.33, -0.012]], 3: [[-0.005, 1.29, 0.042], [0.022, 1.325, 0.044], [0.03, 1.272, 0.055]], 4: [[0.03, 1.303, 0.008], [0.062, 1.27, 0.035]], 0: [[0.0, 1.32, 0.01], [0.055, 1.27, 0.04]] };
const towards = (id, p) => {
  const [a, ...ends] = axes[id];
  let best = null, least = 9;
  for (const b of ends) {
    const d = b.map((v, n) => v - a[n]), u = Math.min(1, Math.max(0, p.reduce((sum, v, n) => sum + (v - a[n]) * d[n], 0) / d.reduce((sum, v) => sum + v * v, 0)));
    const way = a.map((v, n) => v + d[n] * u - p[n]), far = Math.hypot(...way);
    if (far < least) { least = far; best = way; }
  }
  return best;
};
const lining = { 0: "#a83c36", 1: "#8c8fd0", 2: "#ea8a84", 3: "#7f86cc", 4: "#e57670" };
const valves = [
  // [pieces of the scan, middle of the ring, the way of the blood, length of a leaf, which chamber moves it]
  { parts: [3, 4], at: [0.027, 1.31, 0.002], way: [0.03, -0.034, 0.024], long: 0.014, side: 4 },
  { parts: [5, 6, 7], at: [-0.006, 1.297, 0.031], way: [0.032, -0.02, 0.016], long: 0.014, side: 3 },
  { parts: [17, 19, 20], at: [0.0195, 1.323, 0.0185], way: [-0.2, 1, 0.15], round: 0.0112 },
  { parts: [10, 12, 14], at: [0.0265, 1.333, 0.0425], way: [0.25, 1, -0.45], round: 0.0115 },
];
const lines = {
  svc: [[-0.014, 1.395, 0.014], [-0.015, 1.365, 0.016], [-0.02, 1.33, 0.02], [-0.019, 1.305, 0.022], [-0.006, 1.297, 0.031], [0.012, 1.285, 0.042], [0.025, 1.275, 0.048]],
  ivc: [[-0.013, 1.215, 0.012], [-0.016, 1.25, 0.014], [-0.021, 1.28, 0.016], [-0.018, 1.3, 0.022], [-0.006, 1.297, 0.031], [0.012, 1.285, 0.042], [0.025, 1.275, 0.048]],
  left: [[0.025, 1.275, 0.048], [0.024, 1.3, 0.049], [0.026, 1.32, 0.046], [0.027, 1.337, 0.04], [0.029, 1.352, 0.03], [0.038, 1.357, 0.008], [0.049, 1.351, -0.019], [0.06, 1.339, -0.031], [0.076, 1.312, -0.038]],
  right: [[0.025, 1.275, 0.048], [0.024, 1.3, 0.049], [0.026, 1.32, 0.046], [0.027, 1.337, 0.04], [0.026, 1.355, 0.026], [0.012, 1.356, 0.003], [-0.012, 1.349, -0.009], [-0.037, 1.339, -0.012], [-0.055, 1.314, -0.03]],
  veinL: [[0.08, 1.301, 0.007], [0.059, 1.321, -0.005], [0.042, 1.331, -0.014], [0.026, 1.328, -0.008], [0.029, 1.311, 0.002], [0.04, 1.295, 0.014], [0.054, 1.278, 0.028]],
  veinL2: [[0.071, 1.294, -0.014], [0.055, 1.305, -0.021], [0.038, 1.318, -0.016], [0.026, 1.322, -0.006], [0.029, 1.311, 0.002], [0.04, 1.295, 0.014], [0.054, 1.278, 0.028]],
  veinR: [[-0.036, 1.337, 0.002], [-0.018, 1.32, -0.008], [0.002, 1.325, -0.015], [0.022, 1.326, -0.008], [0.029, 1.311, 0.002], [0.04, 1.295, 0.014], [0.054, 1.278, 0.028]],
  aorta: [[0.054, 1.278, 0.028], [0.04, 1.298, 0.018], [0.027, 1.312, 0.018], [0.0195, 1.324, 0.0185], [0.012, 1.34, 0.023], [0.0065, 1.358, 0.025], [0.01, 1.376, 0.015], [0.017, 1.3855, -0.001], [0.022, 1.379, -0.018], [0.023, 1.363, -0.034], [0.021, 1.335, -0.039], [0.017, 1.3, -0.032], [0.014, 1.262, -0.022], [0.013, 1.225, -0.013]],
};
export default async function heart(stage, THREE) {
  const { scene, renderer } = stage;
  renderer.localClippingEnabled = true;
  const { heart: scan, aorta: main, cava, lungV, neck } = await body("circulation");
  const parts = pieces(scan);
  // The knife: what lies in front of and above this plane is taken away.
  const normal = new THREE.Vector3(0.2, 0.55, 0.8).normalize();
  const knife = new THREE.Plane(normal.clone().negate(), normal.dot(new THREE.Vector3(...put([0.02, 1.306, 0.02]))));
  const squeeze = { value: new THREE.Vector2() };
  const move = "transformed += pull * (phase.x * squeeze.x + phase.y * squeeze.y);";
  const head = "attribute vec3 pull; attribute vec2 phase; uniform vec2 squeeze;";
  const whole = new THREE.Group();
  scene.add(whole);

  // Each point knows where it is drawn to, and when: with the atria or with the ventricles.
  const body3 = (mesh, labelOf, { paint = null, atrial = false } = {}) => {
    const made = geometryOf(THREE, mesh, MID, SIZE), count = mesh.p.length / 3, pull = new Float32Array(count * 3), phase = new Float32Array(count * 2), tone = new Float32Array(count * 3), colour = new THREE.Color();
    for (let n = 0; n < count; n++) {
      const p = [mesh.p[n * 3], mesh.p[n * 3 + 1], mesh.p[n * 3 + 2]], label = labelOf(n), share = label ? 0.4 : 0.07, way = towards(label, p);
      for (let d = 0; d < 3; d++) pull[n * 3 + d] = way[d] * SIZE * share;
      phase[n * 2 + (atrial ? 0 : 1)] = atrial ? 0.75 : 1;
      colour.set(paint ?? lining[label]).toArray(tone, n * 3);
    }
    // Neighbours agree, so that no step is seen between wall and hollow.
    for (let round = 0; round < 2; round++) for (const [list, size] of [[pull, 3], [tone, 3]]) {
      const sum = new Float32Array(list.length), near = new Float32Array(count);
      for (let n = 0; n < mesh.i.length; n += 3) for (let k = 0; k < 3; k++) { const a = mesh.i[n + k], b = mesh.i[n + (k + 1) % 3]; near[a]++; for (let d = 0; d < size; d++) sum[a * size + d] += list[b * size + d]; }
      for (let n = 0; n < count; n++) for (let d = 0; d < size; d++) list[n * size + d] = list[n * size + d] * 0.5 + sum[n * size + d] / (near[n] || 1) * 0.5;
    }
    made.setAttribute("pull", new THREE.BufferAttribute(pull, 3)).setAttribute("phase", new THREE.BufferAttribute(phase, 2)).setAttribute("color", new THREE.BufferAttribute(tone, 3));
    return made;
  };
  const meat = living(THREE, { vertexColors: true, grain: 5, strength: 0.42, inner: "#8f2a2e", cutter: knife, move, head, uniforms: { squeeze }, roughness: 0.4, clearcoat: 0.6,
    // Yellow fat lies in the grooves between the chambers.
    paint: "float fat = smoothstep(.5, .8, soft3(vWhere * 1.6) * .5 + soft3(vWhere * 7.) * .3 + soft3(vWhere * 22.) * .2); if (gl_FrontFacing) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8, .52, .3), fat * .4 * step(.3, vColor.r - vColor.b)); else diffuseColor.rgb *= .86 + .3 * soft3(vec3(vWhere.x * 3., vWhere.y * 24., vWhere.z * 3.));" });
  let from = 0;
  const shells = parts.slice(0, 3).map((part, n) => {
    const count = part.p.length / 3, mine = [...hollows.slice(from, from + count)].map(Number);
    from += count;
    const fine = smoother(part);
    // A new point takes the hollow of the nearest old one: they come right after those.
    const labels = new Array(fine.p.length / 3).fill(0);
    for (let v = 0; v < count; v++) labels[v] = mine[v] || 0;
    for (let t = 0; t < part.i.length; t += 3) { const k = t * 4, [x, y, z] = [fine.i[k + 1], fine.i[k + 5], fine.i[k + 2]], [a, b, c] = [part.i[t], part.i[t + 1], part.i[t + 2]].map((v) => mine[v] || 0); labels[x] = a || b; labels[y] = b || c; labels[z] = c || a; }
    const mesh = new THREE.Mesh(body3(fine, (v) => labels[v], { atrial: n > 0 }), meat);
    mesh.userData.id = "heart";
    whole.add(mesh);
    return mesh;
  });
  const inner = living(THREE, { color: "#d98f80", grain: 6, inner: "#8f2a2e", cutter: knife, move, head, uniforms: { squeeze } });
  for (const [n, side] of [[8, 4], [9, 4], [11, 3], [13, 3], [15, 3]]) whole.add(new THREE.Mesh(body3(smoother(parts[n]), () => side, { paint: "#fff" }), inner));
  // The vessels of the heart's own muscle.
  const own = new THREE.Mesh(body3(joined(...parts.slice(16).filter((_, n) => ![17, 19, 20].includes(n + 16))), () => 0, { paint: "#fff" }), living(THREE, { color: "#c42c26", cutter: knife, move, head, uniforms: { squeeze } }));
  whole.add(own);

  // Valves. Between atrium and ventricle: leaves on cords that swing up and meet. At the arteries:
  // three pockets that are pressed against the wall when blood leaves.
  const swing = valves.map(({ parts: list, at, way, long, round, side }) => {
    const shut = { value: 0 };
    const uniforms = { squeeze, shut, ring: { value: new THREE.Vector3(...put(at)) }, flow: { value: new THREE.Vector3(...way).normalize() } };
    const leaf = long
      ? `vec3 q = transformed - ring; float h = dot(q, flow); vec3 off = q - flow * h; float l = ${(long * SIZE).toFixed(3)}; float tip = h < l ? smoothstep(0., l, h) : 1. - smoothstep(l, l * 2.6, h); transformed -= shut * (off * tip * .78 + flow * max(h, 0.) * tip * .62);`
      : `vec3 q = transformed - ring; float h = dot(q, flow); vec3 off = q - flow * h; float r = length(off) + .0001; float wide = ${(round * SIZE).toFixed(3)}; float free = 1. - smoothstep(wide * .55, wide, r); transformed += (1. - shut) * (off / r * (wide * .9 - r) * free + flow * free * wide * .45);`;
    const matter = living(THREE, { color: "#f6e3c4", grain: 5, strength: 0.14, side: THREE.DoubleSide, roughness: 0.34, move: `${long ? move : ""}${leaf}`, head: `${head} uniform float shut; uniform vec3 ring; uniform vec3 flow;`, uniforms });
    if (long) { matter.clippingPlanes = [knife]; }
    for (const n of list) whole.add(new THREE.Mesh(body3(smoother(parts[n]), () => side ?? 0, { paint: "#fff" }), matter));
    return shut;
  });

  // Great vessels: solid on the whole heart, glass on the opened one so that the blood is seen.
  const tube = (mesh, colour, keep = null) => {
    const shape = geometryOf(THREE, smoother(keep ? cut(mesh, keep) : mesh), MID, SIZE), solid = living(THREE, { color: colour, grain: 4, strength: 0.2, side: THREE.DoubleSide });
    const glass = new THREE.MeshPhysicalMaterial({ color: colour, transparent: true, opacity: 0.26, roughness: 0.12, clearcoat: 1, depthWrite: false });
    const mesh3 = new THREE.Mesh(shape, solid);
    mesh3.userData = { solid, glass, id: "vessel" };
    mesh3.renderOrder = 4;
    whole.add(mesh3);
    return mesh3;
  };
  const RED = "#b8211d", BLUE = "#3155ab";
  const lungs = pieces(lungV), high = (x, y) => y > 1.235;
  const bridge = (points, r) => { const line = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), 12, r, 16); return { p: [...line.attributes.position.array], i: [...line.index.array] }; };
  const vessels = [
    tube(joined(...pieces(main).slice(0, 5).map((one) => cut(one, high))), RED), tube(joined(...pieces(neck).map((one) => cut(one, (x, y) => y < 1.425))), RED),
    tube(joined(cut(cava, (x, y) => y > 1.34), bridge([[-0.0125, 1.228, 0.011], [-0.0135, 1.245, 0.013], [-0.016, 1.262, 0.0145], [-0.019, 1.275, 0.016]], 0.0105)), BLUE), tube(joined(...lungs.slice(0, 3)), BLUE), tube(joined(...[9, 10, 11, 12, 13, 18].map((n) => lungs[n])), RED),
  ];
  const stub = tube(bridge([[-0.015, 1.362, 0.0145], [-0.016, 1.35, 0.0155], [-0.018, 1.338, 0.017]], 0.0098), BLUE);

  // Chest: where the heart lies.
  const chest = new THREE.Group();
  scene.add(chest);
  let asked = false;
  const dress = async () => {
    if (asked) return;
    asked = true;
    const [bones, skin] = await Promise.all([body("skeleton"), body("skin")]);
    const bone = ghost(THREE, "#8b7f5e", 0.75, 0.1), edge = ghost(THREE, "#7895ab", 0.6, 0.05);
    for (const [mesh, look] of [[joined(bones.ribs, bones.spine, bones.collarbone), bone], [skin.skin, edge]]) { const one = new THREE.Mesh(geometryOf(THREE, mesh, MID, SIZE), look); one.userData.through = true; one.renderOrder = 6; chest.add(one); }
    stage.redraw();
  };

  // Blood. In the opened heart it stays under the knife.
  const blood = swarm(THREE, scene, redCell(THREE), new THREE.MeshPhysicalMaterial({ roughness: 0.35, clearcoat: 0.5 }), 420);
  const roads = Object.fromEntries(Object.entries(lines).map(([id, points]) => [id, route(THREE, points, MID, SIZE)]));
  const at = new THREE.Vector3(), way = new THREE.Vector3();
  const poor = new THREE.Color("#3d5fc4"), rich = new THREE.Color("#d92b25");
  const many = (id, far, over, count, colour, wide) => {
    for (let n = 0; n < count; n++) {
      const part = fraction((far + n * over / count) / over), line = roads[id];
      line.at(part, at);
      line.way(part, way);
      const a = n * 2.4, r = wide * (0.25 + 0.75 * fraction(n * 0.618)) * (0.5 + 0.5 * Math.sin(Math.PI * part));
      at.x += Math.cos(a) * r; at.y += Math.sin(a) * r * 0.8; at.z += Math.sin(a * 1.7) * r;
      const over2 = -knife.distanceToPoint(at);
      if (over2 > -0.05 && at.y < 0.42) at.addScaledVector(normal, -over2 - 0.05);
      way.x += Math.sin(n * 5.1) * 0.9; way.y += Math.cos(n * 3.7) * 0.9;
      blood.add(at.x, at.y, at.z, 0.052 * Math.min(1, part * 12, (1 - part) * 12), colour, way.normalize());
    }
  };
  let data = null;
  const lay = () => {
    const { beats, b } = data.read(), turn = Math.floor(beats), fill = turn + b.filling, out = turn + b.ejected;
    squeeze.value.set(b.atria * 0.9, b.ventricles);
    swing[0].value = swing[1].value = 1 - b.av;
    swing[2].value = swing[3].value = 1 - b.sl;
    blood.clear();
    if (data.open) {
      many("svc", fill, 3, 42, poor, 0.13); many("ivc", fill + 0.3, 3, 36, poor, 0.13);
      many("left", out, 2, 34, poor, 0.12); many("right", out + 0.4, 2, 34, poor, 0.12);
      for (const [n, id] of ["veinL", "veinL2", "veinR"].entries()) many(id, fill + n * 0.27, 3, 24, rich, 0.1);
      many("aorta", out, 2, 74, rich, 0.16);
    }
    blood.done();
  };
  return {
    update(next) {
      data = next;
      for (const matter of [meat, inner, own.material]) { const planes = data.open ? [knife] : []; if (matter.clippingPlanes.length !== planes.length) { matter.clippingPlanes = planes; matter.needsUpdate = true; } }
      for (const one of vessels) { one.material = data.open ? one.userData.glass : one.userData.solid; one.userData.through = data.open; }
      stub.material = stub.userData.glass;
      stub.visible = data.open;
      chest.visible = data.chest;
      if (data.chest) dress();
      shells.forEach((one) => { one.userData.id = "heart"; });
      lay();
    },
    frame() {
      if (!data?.running) return false;
      lay();
      return true;
    },
  };
}
