import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { bodyFile } from "./bodyFiles.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

// What the 3D pictures of the living-things tools share: parts of the human body as plain numbers,
// living matter, glassy skin and bones, and blood, food or air on its way.
// The meshes: public/models/body-*.glb, made by scripts/anatomy-model.mjs from BodyParts3D,
// (c) The Database Center for Life Science, CC BY 4.0.

const loaded = new Map();
// { name: { p: [x, y, z, …] in metres (y up, z to the front, +x the person's left), i: corners } }
export const body = (file) => {
  if (!loaded.has(file)) {
    loaded.set(file, bodyFile(file).then((bytes) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.slice(0), "")).then(({ scene }) => plain(scene)).catch((error) => { loaded.delete(file); throw error; }));
  }
  return loaded.get(file);
};
export function plain(scene) {
  scene.updateMatrixWorld(true);
  return Object.fromEntries(scene.children.map((mesh) => {
    const from = mesh.geometry.attributes.position, m = mesh.matrixWorld.elements, p = [];
    for (let n = 0; n < from.count; n++) { const [x, y, z] = [from.getX(n), from.getY(n), from.getZ(n)]; p.push(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]); }
    return [mesh.name, { p, i: [...mesh.geometry.index.array] }];
  }));
}
export const joined = (...list) => list.reduce((all, { p, i }) => { const base = all.p.length / 3; for (const v of p) all.p.push(v); for (const v of i) all.i.push(v + base); return all; }, { p: [], i: [] });
// The separate bodies a mesh is made of, largest first.
export function pieces({ p, i }) {
  const up = Int32Array.from({ length: p.length / 3 }, (_, n) => n), root = (n) => { while (up[n] !== n) { up[n] = up[up[n]]; n = up[n]; } return n; };
  for (let n = 0; n < i.length; n += 3) { up[root(i[n])] = root(i[n + 1]); up[root(i[n + 1])] = root(i[n + 2]); }
  const sets = new Map();
  for (let n = 0; n < i.length; n += 3) { const r = root(i[n]); if (!sets.has(r)) sets.set(r, { at: new Map(), p: [], i: [] }); const set = sets.get(r); for (let k = 0; k < 3; k++) { const v = i[n + k]; if (!set.at.has(v)) { set.at.set(v, set.p.length / 3); set.p.push(p[v * 3], p[v * 3 + 1], p[v * 3 + 2]); } set.i.push(set.at.get(v)); } }
  return [...sets.values()].sort((a, b) => b.p.length - a.p.length).map(({ p: q, i: j }) => ({ p: q, i: j }));
}
export const middleOf = ({ p }) => { const low = [9, 9, 9], high = [-9, -9, -9]; p.forEach((v, n) => { low[n % 3] = Math.min(low[n % 3], v); high[n % 3] = Math.max(high[n % 3], v); }); return low.map((v, n) => (v + high[n]) / 2); };
// Only what lies where keep(x, y, z) says so.
export const cut = ({ p, i }, keep) => { const tris = []; for (let n = 0; n < i.length; n += 3) if ([0, 1, 2].every((k) => keep(p[i[n + k] * 3], p[i[n + k] * 3 + 1], p[i[n + k] * 3 + 2]))) tris.push(i[n], i[n + 1], i[n + 2]); return joined(...pieces({ p, i: tris })); };
// Loop subdivision of a closed mesh: coarse parts get a round surface.
export function smoother({ p, i }) {
  const count = p.length / 3, edges = new Map(), sum = new Float64Array(p.length), near = new Int32Array(count), key = (a, b) => (a < b ? a * count + b : b * count + a);
  const edge = (a, b, far) => {
    const id = key(a, b);
    let one = edges.get(id);
    if (!one) { one = { a, b, far: [], at: 0 }; edges.set(id, one); near[a]++; near[b]++; for (let d = 0; d < 3; d++) { sum[a * 3 + d] += p[b * 3 + d]; sum[b * 3 + d] += p[a * 3 + d]; } }
    one.far.push(far);
  };
  for (let n = 0; n < i.length; n += 3) { const [a, b, c] = [i[n], i[n + 1], i[n + 2]]; edge(a, b, c); edge(b, c, a); edge(c, a, b); }
  const out = [];
  for (let v = 0; v < count; v++) { const n = near[v] || 1, beta = n === 3 ? 3 / 16 : 3 / (8 * n); for (let d = 0; d < 3; d++) out.push(p[v * 3 + d] * (1 - near[v] * beta) + sum[v * 3 + d] * beta); }
  for (const one of edges.values()) { one.at = out.length / 3; const { a, b, far } = one; for (let d = 0; d < 3; d++) out.push(far.length === 2 ? (p[a * 3 + d] + p[b * 3 + d]) * 0.375 + (p[far[0] * 3 + d] + p[far[1] * 3 + d]) * 0.125 : (p[a * 3 + d] + p[b * 3 + d]) / 2); }
  const tris = [];
  for (let n = 0; n < i.length; n += 3) { const [a, b, c] = [i[n], i[n + 1], i[n + 2]], [x, y, z] = [edges.get(key(a, b)).at, edges.get(key(b, c)).at, edges.get(key(c, a)).at]; tris.push(a, x, z, x, b, y, z, y, c, x, y, z); }
  return { p: out, i: tris };
}
// The same mesh around `middle`, `size` times as large, ready to be drawn.
export function geometryOf(THREE, { p, i }, middle = [0, 0, 0], size = 1) {
  const at = new Float32Array(p.length);
  for (let n = 0; n < p.length; n++) at[n] = (p[n] - middle[n % 3]) * size;
  const made = new THREE.BufferGeometry();
  made.setAttribute("position", new THREE.BufferAttribute(at, 3));
  made.setIndex(i);
  made.computeVertexNormals();
  return made;
}

export const noise = `
float hash3(vec3 p) { p = fract(p * vec3(443.897, 441.423, 437.195)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
float soft3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y), mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z); }`;

// Moist, living matter: never one flat colour.
//   grain     spots in one unit of the scene; fibre: [the way fibres run, how many in one unit]
//   move      GLSL that changes `vec3 transformed` (the scene's place of a point, for meshes that are
//             not moved themselves); head: what it needs declared
//   inner     a colour for cut faces: seen where a closed body is opened by a clipping plane;
//             its light falls on the plane (`cutter`: THREE.Plane)
export function living(THREE, { color = "#fff", grain = 8, strength = 0.3, fibre = null, move = "", head = "", uniforms = {}, inner = null, cutter = null, paint = "", ...rest } = {}) {
  const one = new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.35, side: inner ? THREE.DoubleSide : THREE.FrontSide, ...rest });
  if (cutter) one.clippingPlanes = [cutter];
  const face = { value: new THREE.Vector3() };
  one.onBeforeRender = (renderer, scene, camera) => { if (cutter) face.value.copy(cutter.normal).negate().transformDirection(camera.matrixWorldInverse); };
  one.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, { face, innerColor: { value: new THREE.Color(inner ?? "#fff") }, way: { value: new THREE.Vector3(...(fibre?.[0] ?? [0, 1, 0])).normalize() } });
    shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vWhere;\n${head}`).replace("#include <begin_vertex>", `#include <begin_vertex>\nvWhere = transformed;\n${move}`);
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vWhere; uniform vec3 face; uniform vec3 innerColor; uniform vec3 way;${noise}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        float spots = soft3(vWhere * ${grain.toFixed(2)}) * .6 + soft3(vWhere * ${(grain * 4.1).toFixed(2)}) * .4;
        ${inner ? "if (!gl_FrontFacing) diffuseColor.rgb = innerColor;" : ""}
        ${fibre ? `float along = dot(vWhere, way); vec3 across = vWhere - way * along; spots = soft3(across * ${fibre[1].toFixed(1)} + way * along * ${(fibre[1] / 20).toFixed(2)}) * .6 + spots * .4;` : ""}
        diffuseColor.rgb *= ${(1 - strength / 2).toFixed(3)} + spots * ${strength.toFixed(3)};
        ${paint}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${inner ? "if (!gl_FrontFacing) { normal = face; }" : ""}`);
  };
  one.customProgramCacheKey = () => JSON.stringify([grain, strength, fibre, move, head, inner !== null, paint]);
  return one;
}
// Skin and far bones: only their edges, like an X-ray.
export const ghost = (THREE, color, strong = 0.62, least = 0.05, { move = "", head = "", uniforms = {} } = {}) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { colour: { value: new THREE.Color(color) }, ...uniforms },
  vertexShader: `varying vec3 n; varying vec3 v; ${head} void main() { vec3 transformed = position; ${move} vec4 at = modelViewMatrix * vec4(transformed, 1.); n = normalMatrix * normal; v = -at.xyz; gl_Position = projectionMatrix * at; }`,
  fragmentShader: `uniform vec3 colour; varying vec3 n; varying vec3 v; void main() { float edge = 1. - abs(dot(normalize(n), normalize(v))); gl_FragColor = vec4(colour, ${least.toFixed(3)} + pow(edge, 2.2) * ${strong.toFixed(3)}); }`,
});

// Many small things on lines. lay(n, x, y, z, { size, turn: Vector3 they look along, color }).
export function swarm(THREE, parent, geometry, material, most) {
  const set = new THREE.InstancedMesh(geometry, material, most), thing = new THREE.Object3D(), from = new THREE.Vector3(0, 0, 1), paint = new THREE.Color();
  set.frustumCulled = false;
  set.userData.through = true;
  set.setColorAt(0, paint);
  parent.add(set);
  let used = 0;
  return {
    set,
    clear() { used = 0; },
    add(x, y, z, size, color, way = null, squash = 1) {
      if (used >= most || size <= 0.0001) return;
      thing.position.set(x, y, z);
      if (way) thing.quaternion.setFromUnitVectors(from, way); else thing.quaternion.identity();
      thing.scale.set(size, size, size * squash);
      thing.updateMatrix();
      set.setMatrixAt(used, thing.matrix);
      set.setColorAt(used, color.isColor ? color : paint.set(color));
      used++;
    },
    done() { set.count = used; set.instanceMatrix.needsUpdate = true; set.instanceColor.needsUpdate = true; },
  };
}
// A smooth line to travel on: at(0…1, target).
export function route(THREE, points, middle = [0, 0, 0], size = 1) {
  const line = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p.map((v, n) => (v - middle[n]) * size))), false, "centripetal");
  line.arcLengthDivisions = points.length * 12;
  const table = line.getSpacedPoints(points.length * 8), last = table.length - 1;
  return {
    line,
    at(part, out) { const u = Math.min(1, Math.max(0, part)) * last, n = Math.min(last - 1, Math.floor(u)); return out.copy(table[n]).lerp(table[n + 1], u - n); },
    way(part, out) { const n = Math.min(last - 1, Math.floor(Math.min(1, Math.max(0, part)) * last)); return out.copy(table[n + 1]).sub(table[n]).normalize(); },
  };
}
// A red blood cell: a disc with a hollow on both sides.
export const redCell = (THREE) => new THREE.LatheGeometry([[0, 0.14], [0.3, 0.16], [0.62, 0.27], [0.88, 0.24], [1, 0], [0.88, -0.24], [0.62, -0.27], [0.3, -0.16], [0, -0.14]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 18).rotateX(Math.PI / 2);
