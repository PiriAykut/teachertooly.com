import { earthSheet, cloudSheet, sheet } from "./earthMap";
import { ringAt, surface } from "./spaceMaps";

// Sun, planets, Moon, Earth and stars for the 3D sky tools.
const rad = Math.PI / 180;

// Night all around and no lamp at the eye: what lights the scene is the Sun.
export function darken(stage, THREE, { dim = 0.05, back = "#060a18" } = {}) {
  const { scene, camera } = stage;
  scene.background = new THREE.Color(back);
  scene.environmentIntensity = dim;
  // A little higher than the middle, clear of the buttons.
  camera.view = { enabled: true, fullWidth: 1, fullHeight: 1, offsetX: 0, offsetY: 0.045, width: 1, height: 1 };
  camera.updateProjectionMatrix();
  for (const one of [...camera.children]) if (one.isLight) one.intensity = 0;
}
export function stars(THREE, parent, far) {
  let seed = 4711;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (const [count, size, strong] of [[1500, 1.3, 0.55], [260, 2.2, 0.85], [50, 3.2, 1]]) {
    const at = new Float32Array(count * 3), tint = new Float32Array(count * 3);
    for (let n = 0; n < count; n += 1) {
      const z = random() * 2 - 1, a = random() * Math.PI * 2, c = Math.sqrt(1 - z * z), warm = random(), light = strong * (0.45 + random() * 0.55);
      // More of them along the Milky Way.
      const y = n % 3 ? z : z * 0.14;
      at.set([Math.cos(a) * c * far, y * far, Math.sin(a) * c * far], n * 3);
      tint.set([light * (0.8 + warm * 0.2), light * 0.9, light * (1 - warm * 0.22)], n * 3);
    }
    const shape = new THREE.BufferGeometry();
    shape.setAttribute("position", new THREE.BufferAttribute(at, 3));
    shape.setAttribute("color", new THREE.BufferAttribute(tint, 3));
    shape.rotateZ(0.5);
    const points = new THREE.Points(shape, new THREE.PointsMaterial({ size, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false }));
    points.frustumCulled = false;
    parent.add(points);
  }
}
const pictureOf = (THREE, canvas) => { const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; map.wrapS = THREE.RepeatWrapping; return map; };
export const ball = (THREE, r, fine = 64) => new THREE.SphereGeometry(r, fine, fine / 2);
// A place on a ball with radius r: our maps begin at 180° west, and so does the ball's seam.
export const placeOn = (lon, lat, r = 1) => [Math.cos(lat * rad) * Math.cos(lon * rad) * r, Math.sin(lat * rad) * r, -Math.cos(lat * rad) * Math.sin(lon * rad) * r];

// The Sun: a seething surface and its glow. { group, run(dt) }
export function sun(THREE, r, { glow = 1 } = {}) {
  const group = new THREE.Group(), time = { value: 0 };
  const matter = new THREE.ShaderMaterial({
    uniforms: { time },
    vertexShader: "varying vec3 at; varying vec3 n; varying vec3 eye; void main() { at = normalize(position); n = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position, 1.); eye = normalize(-p.xyz); gl_Position = projectionMatrix * p; }",
    fragmentShader: `uniform float time; varying vec3 at; varying vec3 n; varying vec3 eye;
      float hash(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float noise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y), mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
      float cloudy(vec3 p) { float s = 0., a = .5; for (int k = 0; k < 4; k++) { s += a * noise(p); p = p * 2.1 + 3.7; a *= .5; } return s; }
      void main() { float a = cloudy(at * 7. + time * .06), b = cloudy(at * 22. + a * 3. - time * .1), edge = max(0., dot(n, eye));
        vec3 c = mix(vec3(.98, .42, .04), vec3(1., .78, .2), smoothstep(.25, .6, a * .5 + b * .5)); c = mix(c, vec3(1., .96, .72), smoothstep(.5, .78, b)); c *= .62 + .5 * pow(edge, .55); gl_FragColor = vec4(c, 1.); }`,
  });
  const body = new THREE.Mesh(ball(THREE, r, 64), matter);
  group.add(body);
  const halo = document.createElement("canvas");
  halo.width = halo.height = 256;
  const pen = halo.getContext("2d"), fade = pen.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [at, light] of [[0, 1], [0.3, 0.95], [0.36, 0.55], [0.48, 0.24], [0.7, 0.07], [1, 0]]) fade.addColorStop(at, `rgb(255 196 92 / ${light})`);
  pen.fillStyle = fade; pen.fillRect(0, 0, 256, 256);
  const shine = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(halo), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.85 * glow }));
  shine.scale.setScalar(r * 6);
  shine.renderOrder = -1;
  group.add(shine);
  return { group, body, run: (dt) => { time.value += dt; } };
}

// A planet with its own face; { group (leans), body (turns) }.
export function planet(THREE, id, r, { lean = 0, fine = 64 } = {}) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(ball(THREE, r, fine), new THREE.MeshStandardMaterial({ map: pictureOf(THREE, sheet(surface(id))), roughness: 0.95, metalness: 0 }));
  group.rotation.z = -lean * rad;
  group.add(body);
  if (id === "saturn") {
    const line = document.createElement("canvas");
    line.width = 512; line.height = 4;
    const pen = line.getContext("2d");
    for (let n = 0; n < 512; n += 1) { const [light, full] = ringAt(1.2 + (n / 511) * 1.1); pen.fillStyle = `rgb(${236 * Math.min(1, light)} ${214 * Math.min(1, light)} ${170 * Math.min(1, light)} / ${Math.min(1, full)})`; pen.fillRect(n, 0, 1, 4); }
    const shape = new THREE.RingGeometry(r * 1.2, r * 2.3, 128, 1), at = shape.attributes.position, uv = shape.attributes.uv;
    for (let n = 0; n < at.count; n += 1) uv.setXY(n, (Math.hypot(at.getX(n), at.getY(n)) / r - 1.2) / 1.1, 0.5);
    const ring = new THREE.Mesh(shape.rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: pictureOf(THREE, line), transparent: true, side: THREE.DoubleSide, roughness: 1, depthWrite: false, emissive: "#ffffff", emissiveMap: pictureOf(THREE, line), emissiveIntensity: 0.55 }));
    ring.userData.through = true;
    group.add(ring);
  }
  return { group, body };
}
export function moon(THREE, r, fine = 64) {
  const face = surface("moon");
  const map = pictureOf(THREE, sheet(face));
  // Its near side (longitude 0) looks along +x; turn it with rotation.y.
  return new THREE.Mesh(ball(THREE, r, fine), new THREE.MeshStandardMaterial({ map, roughness: 1 }));
}
// The Earth; async, because the coasts are fetched. { group (leans), body (turns), clouds, air }
export async function earth(THREE, r, { lean = 0, fine = 96, clouds: many = 0.9, look = "real" } = {}) {
  const [face, cover] = await Promise.all([earthSheet(look), cloudSheet()]);
  const group = new THREE.Group(), body = new THREE.Group();
  group.rotation.z = -lean * rad;
  const skin = new THREE.Mesh(ball(THREE, r, fine), new THREE.MeshStandardMaterial({ map: pictureOf(THREE, face), roughness: 0.82 }));
  const clouds = new THREE.Mesh(ball(THREE, r * 1.008, fine), new THREE.MeshStandardMaterial({ map: pictureOf(THREE, cover), transparent: true, opacity: many, depthWrite: false, roughness: 1 }));
  clouds.userData.through = true;
  clouds.visible = many > 0;
  const light = { value: new THREE.Vector3(0, 0, 0) };
  const air = new THREE.Mesh(ball(THREE, r * 1.045, fine), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: { light },
    vertexShader: "varying vec3 n; varying vec3 eye; varying vec3 w; void main() { n = normalize(normalMatrix * normal); w = normalize(mat3(modelMatrix) * normal); vec4 p = modelViewMatrix * vec4(position, 1.); eye = normalize(-p.xyz); gl_Position = projectionMatrix * p; }",
    fragmentShader: "uniform vec3 light; varying vec3 n; varying vec3 eye; varying vec3 w; void main() { float rim = smoothstep(0., .34, -dot(n, eye)); float day = length(light) > 0. ? smoothstep(-.35, .4, dot(w, normalize(light))) : 1.; gl_FragColor = vec4(.35, .65, 1., rim * .75 * (.06 + .94 * day)); }",
  }));
  air.userData.through = true;
  body.add(skin, clouds);
  group.add(body, air);
  return { group, body, skin, clouds, light: light.value, picture: (canvas) => pictureOf(THREE, canvas) };
}

// Words beside things in the sky: those that would lie over another are left out, the chosen one
// never. list: [{ sign, strong }]; the signs hang on things that move.
export function thin(stage, THREE, list) {
  const { clientWidth: w, clientHeight: h } = stage.renderer.domElement, at = new THREE.Vector3(), taken = [];
  for (const { sign, off } of [...list].sort((a, b) => Number(Boolean(b.strong)) - Number(Boolean(a.strong)))) {
    sign.sprite.getWorldPosition(at).project(stage.camera);
    const x = (at.x + 1) * w / 2, y = (1 - at.y) * h / 2, wide = sign.ratio * sign.high / 2 + 3, tall = sign.high / 2 + 1;
    const clear = !off && at.z < 1 && !taken.some((o) => Math.abs(o.x - x) < o.wide + wide && Math.abs(o.y - y) < o.tall + tall);
    sign.sprite.visible = clear;
    if (clear) taken.push({ x, y, wide, tall });
  }
}
// Where the line from the eye through a dragged point meets the level plane at `high`.
export function onLevel(stage, THREE, point, high = 0) {
  const from = stage.camera.position, way = new THREE.Vector3(point.x, point.y, point.z).sub(from), t = (high - from.y) / way.y;
  return Number.isFinite(t) && t > 0 ? [from.x + way.x * t, from.z + way.z * t] : null;
}
// A round line: its points from place(angle in degrees).
export function loop(THREE, place, color, { opacity = 1, steps = 240, dashed = false } = {}) {
  const shape = new THREE.BufferGeometry().setFromPoints(Array.from({ length: steps + 1 }, (_, n) => new THREE.Vector3(...place((n / steps) * 360))));
  const line = new THREE.Line(shape, dashed ? new THREE.LineDashedMaterial({ color, transparent: true, opacity, dashSize: 0.09, gapSize: 0.08 }) : new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
  if (dashed) line.computeLineDistances();
  return line;
}
// Rays of light: arrows from x1 to x2 at the given [y, z].
export function beams(THREE, x1, x2, rows, size = 1) {
  const group = new THREE.Group(), matter = new THREE.MeshBasicMaterial({ color: "#ffd35c", transparent: true, opacity: 0.85 });
  for (const [y, z] of rows) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018 * size, 0.018 * size, x2 - x1 - 0.14 * size, 12).rotateZ(Math.PI / 2), matter), tip = new THREE.Mesh(new THREE.ConeGeometry(0.065 * size, 0.18 * size, 20).rotateZ(-Math.PI / 2), matter);
    rod.position.set((x1 + x2) / 2 - 0.07 * size, y, z);
    tip.position.set(x2 - 0.09 * size, y, z);
    group.add(rod, tip);
  }
  return group;
}
