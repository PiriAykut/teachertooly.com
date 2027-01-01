import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { bodyFile } from "./bodyFiles.js";
import { systems as systemsOf } from "./anatomy.data.js";
import { kinds, levelOf, processes, processesOf } from "./anatomy.logic.js";

// The human body in 3D. The meshes: public/models/body-*.glb, made by scripts/anatomy-model.mjs from
// BodyParts3D, (c) The Database Center for Life Science, CC BY 4.0. One file for each system.
const loaded = new Map();
const fetchPart = (file) => {
  if (!loaded.has(file)) loaded.set(file, bodyFile(file).then((bytes) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.slice(0), "")).then((made) => { for (const { geometry } of made.scene.children) geometry.computeVertexNormals(); return made; }).catch((error) => { loaded.delete(file); throw error; }));
  return loaded.get(file);
};

const MEAT = "#b8453c", ARTERY = "#d0201c", VEIN = "#2f57c4", NERVE = "#e0a91b";
const colours = {
  eyes_x: "#f3efe6", footM_x: MEAT, ribM_x: "#9c3a33", spleen_x: "#7b2d3e",
  heart: "#b3262a", aorta: ARTERY, cava: VEIN, lungV: "#7c5fb8", neck: ARTERY,
  nose: "#e9b596", pharynx: "#d98a80", larynx: "#e6d3a3", trachea: "#dfe6ea", bronchi: "#c4d3dc", lungs: "#e59a98", diaphragm: "#a8443c",
  mouth: "#d9687a", gullet: "#d99084", liver: "#7d2b20", gallbladder: "#5f8f3a", stomach: "#dd8f86", pancreas: "#e2bd74", large: "#c98468", small: "#e6a596",
  brain: "#e3a8a0", cerebellum: "#cf8c7f", stem: "#e9c9a4", cord: "#efd27a", armN: NERVE, ribN: NERVE, legN: NERVE,
  kidney: "#8f3a30", adrenal: "#e0b050", ureter: "#e8cf9a", bladder: "#e3c07a",
};
const colourOf = (system, name) => colours[name] ?? (/A$/.test(name) ? ARTERY : /V$/.test(name) ? VEIN : system === "muscles" ? MEAT : "#eadfc4");
// A part may be made of two meshes (arteries and veins).
const partOf = (name) => (name.endsWith("_x") ? null : name.replace(/^(vessels|arms|legs|trunk)[AV]$/, "$1"));
// The way the fibres of a muscle run, for the left side.
const fibres = { chest: [1, 0.35, 0], deltoid: [0.35, 1, 0], trapezius: [0.8, 0.6, 0], side: [0.5, 1, 0], ribM_x: [0.6, 0.8, 0.3], gluteal: [0.7, 0.8, 0], forearmM: [0.25, 1, -0.1], handM: [0.3, 1, -0.4], footM_x: [0.1, 0.1, 1], back: [0.15, 1, 0], diaphragm: [1, 0, 0.3] };

const noise = `
float hash3(vec3 p) { p = fract(p * vec3(443.897, 441.423, 437.195)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
float soft3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y), mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z); }`;

// How the living body moves, in metres and worked out for every point on the graphics card, so that
// whatever is shown (organs, bones, muscles, skin) moves as one. `kind`: what the mesh itself does.
const KIND = { lungs: 1, bronchi: 1, lungV: 1, diaphragm: 2, heart: 3, stomach: 4, gullet: 5, small: 6, large: 6, bladder: 7 };
const motion = `
uniform float air, breath, beat, fill, bowel, urine, flex, signal; uniform int kind; uniform vec3 mid, half3;
// The message of a nerve: a place that runs from the brain to the hands and feet.
float pulse(vec3 p) { return exp(-pow((distance(p, vec3(.02, 1.6, -.02)) - signal * 1.75) * 13., 2.)) * smoothstep(0., .04, signal) * (1. - smoothstep(.96, 1., signal)); }
vec3 alive(vec3 p, vec3 n) {
  vec3 q = p;
  if (kind == 1) {
    // Blown up around the place where the bronchi enter; the base follows the diaphragm.
    vec3 root = vec3(clamp(p.x, -.035, .035), 1.335, -.015);
    float own = smoothstep(.016, .05, abs(p.x)) * air;
    q += (p - root) * (mix(.8, 1.07, breath) - 1.) * own;
    q.y -= own * (breath - .3) * .03 * (1. - smoothstep(1.17, 1.33, p.y));
  } else if (kind == 2) {
    // A dome when we breathe out, flat when we breathe in; its rim stays on the ribs.
    q.y -= air * (breath - .3) * .05 * smoothstep(1.13, 1.25, p.y);
  } else if (kind == 3) {
    float low = smoothstep(.5, -.6, (p.y - mid.y) / half3.y);
    q = mid + (p - mid) * (1. - beat * mix(.07, .2, low));
    q.y += beat * .006 * low;
  } else if (kind == 4) {
    q = mid + (p - mid) * mix(.84, 1.24, fill) + n * .0025 * sin(p.x * 90. + p.y * 60. - fill * 18.);
  } else if (kind == 5) {
    q += n * .007 * exp(-pow((p.y - mix(1.5, 1.17, fill)) / .016, 2.));
  } else if (kind == 6) {
    q += n * .0042 * sin(p.x * 75. + p.y * 110. + p.z * 50. - bowel * 25.1327);
  } else if (kind == 7) {
    vec3 neck = vec3(mid.x, mid.y - half3.y, mid.z);
    q = neck + (p - neck) * mix(.72, 1.28, urine);
  } else if (kind == 8) {
    float belly = max(0., 1. - pow((p.y - mid.y) / half3.y, 2.));
    q += n * flex * (.0015 + .0085 * belly * smoothstep(.06, .16, half3.y));
  }
  if (kind == 10) q += n * .0045 * pulse(p);
  // The chest: ribs go up and out, the front forward; the organs of the belly are pushed down and its wall out.
  float by = air * (breath - .3);
  float chest = smoothstep(1.03, 1.2, p.y) * (1. - smoothstep(1.34, 1.5, p.y));
  float front = smoothstep(-.06, .09, p.z), wall = smoothstep(.95, 1.06, p.y) * (1. - smoothstep(1.12, 1.24, p.y));
  q.x += sign(p.x) * by * .021 * chest * smoothstep(0., .12, abs(p.x));
  q.z += by * front * (.028 * chest + .016 * wall * (1. - chest));
  q.y += by * .011 * front * chest;
  if (kind >= 4 && kind <= 6 || kind == 9) q.y -= by * .022 * smoothstep(.95, 1.12, p.y) * (1. - smoothstep(1.24, 1.32, p.y));
  return q;
}`;
// From the mesh's own numbers to metres and back: a mesh is only moved and made larger, the same in every way.
const moved = (normal) => `
  { float much = length(modelMatrix[0].xyz); vec3 spot = (modelMatrix * vec4(position, 1.)).xyz; transformed = position + (alive(spot, normalize(${normal})) - spot) / much; }`;

export default async function anatomy(stage, THREE) {
  const now = Object.fromEntries(["air", "breath", "beat", "fill", "bowel", "urine", "flex", "signal", "flow"].map((id) => [id, { value: 0 }]));
  const shown = new THREE.Group();
  stage.scene.add(shown);

  // Living matter is never one flat colour: fibres in muscle, small spots elsewhere, and a wave of
  // light that runs along vessels and nerves.
  const matter = (system, name, box) => {
    const muscle = system === "muscles" && name !== "eyes_x" || name === "diaphragm";
    const flow = system === "circulation" && name !== "heart" ? (/V$|cava/.test(name) ? -1 : 1) : system === "nerves" && /N$|cord|brain|stem/.test(name) ? 2 : 0;
    const kind = KIND[name] ?? (system === "muscles" && !/^(eyes_x|face)$/.test(name) ? 8 : ["digestion", "kidneys"].includes(system) ? 9 : flow === 2 && !/brain|stem/.test(name) ? 10 : 0);
    const one = new THREE.MeshPhysicalMaterial({ color: colourOf(system, name), roughness: system === "skeleton" ? 0.62 : muscle ? 0.46 : 0.38, clearcoat: system === "skeleton" ? 0 : 0.35, clearcoatRoughness: 0.45, side: THREE.DoubleSide });
    const way = fibres[name] ?? [0.06, 1, 0.05];
    one.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, now, { kind: { value: kind }, mid: { value: box.getCenter(new THREE.Vector3()) }, half3: { value: box.getSize(new THREE.Vector3()).multiplyScalar(0.5) } });
      shader.uniforms.way = { value: new THREE.Vector3(...way).normalize() };
      shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vWhere; varying float vPulse;${motion}`).replace("#include <begin_vertex>", `#include <begin_vertex>\nvWhere = (modelMatrix * vec4(position, 1.)).xyz; vPulse = pulse(vWhere);${moved("objectNormal")}`);
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vWhere; varying float vPulse; uniform float flow; uniform vec3 way;${noise}`)
        .replace("#include <color_fragment>", `#include <color_fragment>
          vec3 here = vec3(abs(vWhere.x), vWhere.yz);
          ${muscle
    ? "float along = dot(here, way); vec3 across = here - way * along; float fibre = soft3(across * 620. + way * along * 26.) * .6 + soft3(across * 1500. + way * along * 50.) * .4; diffuseColor.rgb *= .62 + fibre * .72; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86,.72,.64), smoothstep(.72, .9, fibre) * .3);"
    : `float spots = soft3(here * ${system === "skeleton" ? "240." : "150."}) * .6 + soft3(here * 620.) * .4; diffuseColor.rgb *= ${system === "skeleton" ? ".86 + spots * .24" : ".8 + spots * .36"};`}`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          ${flow === 2 ? "totalEmissiveRadiance = mix(totalEmissiveRadiance, vec3(0., .5, 1.) * 1.3, vPulse); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.1, .6, 1.), vPulse);"
    : flow ? `float far = distance(vWhere, vec3(.02, 1.31, .02)); totalEmissiveRadiance += diffuseColor.rgb * pow(.5 + .5 * sin(far * 38. - flow * ${flow.toFixed(1)}), 14.) * .75;` : ""}`);
    };
    one.customProgramCacheKey = () => `${system}-${muscle}-${flow}`;
    return one;
  };
  // Skin and far bones: only their edges, like an X-ray.
  const ghost = (colour, strong, least) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.FrontSide, uniforms: { ...now, kind: { value: 0 }, mid: { value: new THREE.Vector3() }, half3: { value: new THREE.Vector3(1, 1, 1) }, colour: { value: new THREE.Color(colour) } },
    vertexShader: `varying vec3 n; varying vec3 v;${motion} void main() { vec3 transformed = position;${moved("normal")} vec4 at = modelViewMatrix * vec4(transformed, 1.); n = normalMatrix * normal; v = -at.xyz; gl_Position = projectionMatrix * at; }`,
    fragmentShader: `uniform vec3 colour; varying vec3 n; varying vec3 v; void main() { float edge = 1. - abs(dot(normalize(n), normalize(v))); gl_FragColor = vec4(colour, ${least} + pow(edge, 2.2) * ${strong}); }`,
  });

  const groups = new Map();
  const build = async (file, look = null) => {
    const key = look ? `${file}*${look.type}` : file;
    if (!groups.has(key)) {
      groups.set(key, fetchPart(file).then(({ scene }) => {
        const group = new THREE.Group();
        for (const from of scene.children.slice()) {
          const mesh = from.clone();
          // The same numbers serve both looks; each scene has its own copy to let go of.
          mesh.geometry = from.geometry.clone();
          if (look) { mesh.material = look; mesh.userData = { through: true }; mesh.renderOrder = file === "skin" ? 3 : 2; } else {
            mesh.updateMatrix();
            mesh.geometry.computeBoundingBox();
            mesh.material = matter(file, mesh.name, mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrix));
            mesh.userData = { id: partOf(mesh.name), colour: mesh.material.color.clone() };
          }
          group.add(mesh);
        }
        // The scan has no colour: irises and pupils make the eyes look at us.
        if (file === "muscles" && !look) for (const x of [-0.0315, 0.0315]) for (const [size, colour, z] of [[0.0058, "#5b7f95", 0], [0.0028, "#10151a", 0.0013]]) {
          const disc = new THREE.Mesh(new THREE.SphereGeometry(size, 24, 12), new THREE.MeshPhysicalMaterial({ color: colour, roughness: 0.2, clearcoat: 1 }));
          disc.scale.z = 0.25;
          disc.position.set(x, 1.5905, 0.0685 + z);
          disc.userData = { colour: disc.material.color.clone() };
          group.add(disc);
        }
        group.visible = false;
        shown.add(group);
        return group;
      }));
    }
    return groups.get(key);
  };
  const skin = ghost("#7895ab", 0.62, 0.05);
  const bones = ghost("#8b8470", 0.34, 0.035);
  // Nothing chosen: the body as we see it from outside.
  const whole = new THREE.MeshPhysicalMaterial({ color: "#dba98a", roughness: 0.55, clearcoat: 0.12, clearcoatRoughness: 0.6 });
  let data = null;
  let groupsOn = new Map();
  const paint = () => {
    const inner = data.systems.some((id) => id !== "muscles");
    for (const [name, group] of groupsOn) {
      const chosenSystem = data.systems.includes(name);
      for (const mesh of group.children) {
        const { id, colour } = mesh.userData, mine = mesh.material;
        const on = chosenSystem && data.chosen && id === data.chosen, bad = chosenSystem && data.bad.includes(id);
        const faint = chosenSystem && data.alone && !on, glass = mesh.name === "lungs";
        // Muscles lie over everything: with another system they let it be seen.
        const veil = name === "muscles" && inner;
        const clear = faint || glass || veil;
        mine.color.copy(colour);
        mine.emissive.set(on ? (data.good ? "#16a34a" : "#0d9488") : bad ? "#dc2626" : "#000000");
        mine.emissiveIntensity = on ? 0.26 : bad ? 0.35 : 0;
        if (mine.transparent !== clear) { mine.transparent = clear; mine.needsUpdate = true; }
        mine.opacity = faint ? 0.13 : veil ? (on ? 0.8 : 0.3) : glass ? 0.62 : 1;
        mine.depthWrite = !faint && !glass;
        if (glass) mine.side = THREE.FrontSide;
        mesh.renderOrder = veil ? 2 : glass ? 1 : 0;
        // Bones between muscles cannot be chosen, nor muscles that we look through, unless one is asked for.
        mesh.userData.through = !chosenSystem || (veil && !data.askMuscle);
      }
    }
    stage.redraw();
  };
  let turn = 0;
  const update = async (next) => {
    data = next;
    now.air.value = next.systems.includes("breathing") ? 1 : 0;
    const mine = ++turn;
    const has = (id) => next.systems.includes(id);
    const main = next.systems.map((id) => [id, build(id)]);
    // The muscles lie on bones: without them the picture would be wrong.
    if (next.bones && next.systems.length === 1 && has("muscles")) main.push(["skeleton", build("skeleton")]);
    if (!next.systems.length) main.push(["whole", build("skin", whole)]);
    else if (next.skin) main.push(["skin", build("skin", skin)]);
    if (next.bones && next.systems.some((id) => id !== "muscles") && !has("skeleton")) main.push(["bones", build("skeleton", bones)]);
    const late = (id) => id === "skin" || id === "bones";
    const show = async (list) => {
      const made = await Promise.all(list.map(async ([id, group]) => [id, await group]));
      if (mine !== turn) return;
      for (const [, group] of made) if (!group.visible) await stage.ready(group);
      if (mine !== turn) return;
      for (const group of shown.children) group.visible = made.some(([, one]) => one === group);
      groupsOn = new Map(made.filter(([id]) => id in systemsOf));
      paint();
    };
    // The systems come first; skin and far bones join them when they are there.
    await show(main.filter(([id]) => !late(id)));
    if (mine !== turn) return;
    if (main.some(([id]) => late(id))) show(main).catch((error) => console.warn(error));
    ahead();
  };
  // The other systems are fetched one by one while the first is looked at: changing is then quick.
  let early = false;
  const ahead = () => {
    if (early || navigator.connection?.saveData) return;
    early = true;
    setTimeout(async () => { for (const file of kinds) await bodyFile(file).catch(() => {}); }, 1500);
  };
  const name = { lungs: "breath", heart: "beat", stomach: "fill", bowel: "bowel", bladder: "urine", signal: "signal", flex: "flex" };
  // Let go or taken in hand: the organ glides to where it belongs instead of jumping.
  const gap = {}, was = {};
  let flowing = 0;
  return {
    update,
    frame(dt, still) {
      if (!data) return false;
      let changed = false;
      const on = processesOf(data.systems);
      for (const id of Object.keys(name)) {
        const spot = now[name[id]], held = Object.hasOwn(data.held, id) ? data.held[id] : null;
        const to = on.includes(id) ? levelOf(data.held, id, data.clock(), still) : id === "signal" ? 0 : processes[id].rest;
        if (was[id] !== undefined && was[id] !== held) gap[id] = spot.value - to;
        was[id] = held;
        gap[id] = Math.abs(gap[id] ?? 0) < 0.001 ? 0 : gap[id] * Math.exp(-dt * 12);
        const value = to + gap[id];
        if (Math.abs(value - spot.value) < 1e-5) continue;
        // Blood is pushed on while the heart draws in.
        if (id === "heart") { flowing += Math.max(0, value - spot.value) * 2 * Math.PI; now.flow.value = flowing % (2 * Math.PI); }
        spot.value = value;
        changed = true;
      }
      return changed;
    },
  };
}
