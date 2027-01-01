// What several 3D pictures are made of. `THREE` comes from the kit (kit/scene3d.js).

export const mesh = (THREE, geometry, material, parent, [x, y, z] = [0, 0, 0]) => { const one = new THREE.Mesh(geometry, material); one.position.set(x, y, z); parent.add(one); return one; };
export const glassOf = (THREE, more = {}) => new THREE.MeshPhysicalMaterial({ color: "#d8ecf5", transparent: true, opacity: 0.16, roughness: 0.04, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false, ...more });
export const metalOf = (THREE, color = "#c9d2da", roughness = 0.28) => new THREE.MeshStandardMaterial({ color, metalness: 1, roughness, envMapIntensity: 1.6 });

// The colours of the model kits, and how large the atoms are next to each other.
export const ATOM = { H: ["#f4f6f8", 0.31], C: ["#3b4350", 0.76], N: ["#2f62e0", 0.71], O: ["#dc2f27", 0.66], F: ["#55d17e", 0.6], Cl: ["#1e9e4a", 1.0], Br: ["#9a3a1a", 1.15], S: ["#f2c521", 1.04], P: ["#f2862e", 1.06], Na: ["#9b6be8", 1.2], Mg: ["#7fb832", 1.15], Ca: ["#e0a33a", 1.3] };

// Words that stand in the picture and always face us: `high` in pixels whatever the zoom is, or
// (with `size`) as large as the scene makes them. `fit()` is called before drawing.
export function signs(stage, THREE) {
  const made = new Map(), grown = new THREE.Vector3();
  const list = [];
  const sheetOf = (text, { color, back, weight, rim }) => {
    const key = [text, color, back, weight, rim].join("|");
    if (made.has(key)) return made.get(key);
    const sheet = document.createElement("canvas");
    let pen = sheet.getContext("2d");
    const font = `${weight} 48px system-ui, "Segoe UI", sans-serif`;
    pen.font = font;
    sheet.width = Math.ceil(pen.measureText(text).width) + (back ? 44 : 16);
    sheet.height = 68;
    pen = sheet.getContext("2d");
    if (back) { pen.fillStyle = back; pen.beginPath(); pen.roundRect(0, 0, sheet.width, 68, 34); pen.fill(); }
    pen.font = font; pen.fillStyle = color; pen.textAlign = "center"; pen.textBaseline = "middle";
    if (rim) { pen.strokeStyle = rim; pen.lineWidth = 9; pen.lineJoin = "round"; pen.strokeText(text, sheet.width / 2, 36); }
    pen.fillText(text, sheet.width / 2, 36);
    const map = new THREE.CanvasTexture(sheet);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    const one = { map, ratio: sheet.width / 68 };
    made.set(key, one);
    return one;
  };
  return {
    add(parent, { high = 17, size = null, over = true } = {}) {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: !over, depthWrite: false, transparent: true, sizeAttenuation: size !== null }));
      sprite.renderOrder = over ? 50 : 1;
      parent.add(sprite);
      const sign = {
        sprite, high, size,
        say(text, { color = "#1e293b", back = "", weight = 600, rim = "" } = {}) { const { map, ratio } = sheetOf(String(text), { color, back, weight, rim }); if (sprite.material.map !== map) { sprite.material.map = map; sprite.material.needsUpdate = true; } sign.ratio = ratio; if (size !== null) sprite.scale.set(sign.size * ratio, sign.size, 1); return sign; },
        ratio: 1,
      };
      list.push(sign);
      return sign;
    },
    fit() {
      const tall = stage.renderer.domElement.clientHeight || 400;
      const unit = 2 * Math.tan((stage.camera.fov * Math.PI) / 360) / tall;
      for (const { sprite, high, size, ratio } of list) if (size === null && sprite.visible) { const own = unit * high / sprite.parent.getWorldScale(grown).x; sprite.scale.set(own * ratio, own, 1); }
    },
  };
}

// Flames that lick and sway: { group, run(dt) }.
export function flames(THREE, { ring = 0.62, high = 0.5, count = 8 } = {}) {
  const group = new THREE.Group();
  const blaze = (colour, strong) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { time: { value: 0 }, colour: { value: new THREE.Color(colour) } },
    vertexShader: "uniform float time; varying float up; varying float face; void main() { up = uv.y; vec3 p = position; float sway = up * up; p.x += sin(time * 9. + p.y * 9. + modelMatrix[3].x * 7.) * .05 * sway; p.z += cos(time * 7.5 + modelMatrix[3].z * 9.) * .05 * sway; p.y *= 1. + sin(time * 13. + modelMatrix[3].x * 11.) * .12; vec4 at = modelViewMatrix * vec4(p, 1.); face = abs(dot(normalize(normalMatrix * normal), normalize(-at.xyz))); gl_Position = projectionMatrix * at; }",
    fragmentShader: `uniform vec3 colour; varying float up; varying float face; void main() { gl_FragColor = vec4(colour, smoothstep(0., .18, up) * (1. - up) * face * ${strong}); }`,
  });
  const kinds = [[blaze("#ff7a1a", "1.5"), 0.15, high], [blaze("#5aa0ff", "1.3"), 0.08, high * 0.5]];
  for (let n = 0; n <= count; n += 1) for (const [matter, wide, tall] of kinds) {
    const r = n ? ring : 0, a = (n * Math.PI * 2) / count;
    mesh(THREE, new THREE.ConeGeometry(wide, tall, 20, 8, true), matter, group, [Math.cos(a) * r, tall / 2, Math.sin(a) * r]);
  }
  return { group, run: (dt) => { for (const [matter] of kinds) matter.uniforms.time.value += dt; } };
}
export function iceCubes(THREE, { r = 0.95, count = 26 } = {}) {
  const group = new THREE.Group();
  const matter = new THREE.MeshPhysicalMaterial({ color: "#cfeaff", transparent: true, opacity: 0.72, roughness: 0.08, clearcoat: 1 }), box = new THREE.BoxGeometry(0.2, 0.2, 0.2);
  for (let n = 0; n < count; n += 1) { const far = Math.sqrt((n + 0.5) / count) * r; mesh(THREE, box, matter, group, [Math.cos(n * 2.4) * far, 0.1 + (n % 3) * 0.1, Math.sin(n * 2.4) * far]).rotation.set(n, n * 2, n * 3); }
  return group;
}
// Many balls of one kind: put(n, x, y, z, size, colour).
export function swarm(THREE, parent, most, { r = 1, fine = 20, material = {} } = {}) {
  const set = new THREE.InstancedMesh(new THREE.SphereGeometry(r, fine, Math.round(fine * 0.7)), new THREE.MeshPhysicalMaterial({ roughness: 0.28, clearcoat: 0.6, ...material }), most);
  set.frustumCulled = false;
  set.setColorAt(0, new THREE.Color("#fff"));
  set.count = 0;
  parent.add(set);
  const place = new THREE.Matrix4(), colour = new THREE.Color();
  return {
    set,
    put(n, x, y, z, size, color) { place.makeScale(size, size, size).setPosition(x, y, z); set.setMatrixAt(n, place); if (color) set.setColorAt(n, color.isColor ? color : colour.set(color)); },
    done(count) { set.count = count; set.instanceMatrix.needsUpdate = true; set.instanceColor.needsUpdate = true; },
  };
}
