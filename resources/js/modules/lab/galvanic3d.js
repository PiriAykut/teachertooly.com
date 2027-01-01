import { parts } from "./newscience3d";

// Two beakers, a salt bridge, and a wire through a lamp; the voltmeter stands behind.
const X = 1.62, DEEP = 1.15;
const E = 46, IONS = 7;

export default function galvanic(stage, THREE) {
  const { scene } = stage;
  const { metal, plain, glass, put, way, wire, round, meter, many, lay } = parts(THREE, scene);
  const steel = metal("#c3ccd5"), dark = plain("#37424f", 0.4);
  put(round(6.4, 2.9, 0.14, 0.25).rotateX(Math.PI / 2), plain("#e9dcc6", 0.6), [0, -0.1, 0]);

  const sides = [-X, X].map((x) => {
    const water = put(new THREE.CylinderGeometry(0.93, 0.93, DEEP, 72), new THREE.MeshPhysicalMaterial({ transparent: true, opacity: 0.68, roughness: 0.08, clearcoat: 0.8, depthWrite: false }), [x, DEEP / 2 + 0.04, 0]);
    water.renderOrder = 3;
    const top = put(new THREE.CircleGeometry(0.93, 72).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ transparent: true, opacity: 0.6, roughness: 0.05, clearcoat: 1, depthWrite: false }), [x, DEEP + 0.042, 0]);
    top.renderOrder = 4;
    const wall = put(new THREE.CylinderGeometry(0.97, 0.97, 1.72, 96, 1, true), glass(0.2), [x, 0.86, 0]);
    wall.renderOrder = 6;
    const rim = put(new THREE.TorusGeometry(0.985, 0.028, 16, 96).rotateX(Math.PI / 2), glass(0.6), [x, 1.72, 0]);
    rim.renderOrder = 7;
    put(new THREE.CylinderGeometry(0.97, 0.97, 0.05, 72), glass(0.35), [x, 0.02, 0]).renderOrder = 2;
    for (const part of [water, top, wall, rim]) part.userData.through = true;
    // The electrode: what is above the liquid keeps its shape, what is in it wears or grows.
    const face = metal("#999999", 0.38);
    const out = Math.sign(x);
    const at = x + out * 0.28;
    put(new THREE.BoxGeometry(0.1, 1, 0.56), face, [at, 1.62, 0]);
    const low = put(new THREE.BoxGeometry(1, 0.98, 1), face, [at, 0.66, 0]);
    put(new THREE.BoxGeometry(0.2, 0.17, 0.2), plain(out < 0 ? "#2b3440" : "#2b3440", 0.4), [at, 2.13, 0]);
    const coat = many(160, 0.05, face);
    const grains = Array.from({ length: 160 }, (_, n) => { const a = (n * 0.618) % 1, b = (n * 0.7549) % 1; return [(n % 2 ? 1 : -1), 0.22 + a * 0.92, (b - 0.5) * 0.56, 0.45 + ((n * 0.37) % 1) * 0.9]; });
    // For hydrogen: a bell of glass over a platinum plate.
    const bell = new THREE.Group();
    put(new THREE.CylinderGeometry(0.24, 0.24, 1.75, 48, 1, true), glass(0.28), [at, 1.15, 0], bell).renderOrder = 5;
    put(new THREE.SphereGeometry(0.24, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), glass(0.28), [at, 2.02, 0], bell).renderOrder = 5;
    scene.add(bell);
    const bubbles = many(24, 0.045, new THREE.MeshPhysicalMaterial({ color: "#ffffff", transparent: true, opacity: 0.75, roughness: 0.05, clearcoat: 1 }));
    const ions = many(IONS, 0.085, new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 1 }));
    return { x, at, out, water, top, face, low, coat, grains, bell, bubbles, ions };
  });

  // Salt bridge: a glass tube bent like an arch, full of jelly.
  const arch = new THREE.CatmullRomCurve3([[-0.95, 0.55], [-0.95, 1.3], [-0.95, 1.85], [-0.78, 2.13], [-0.45, 2.2], [0.45, 2.2], [0.78, 2.13], [0.95, 1.85], [0.95, 1.3], [0.95, 0.55]].map(([x, y]) => new THREE.Vector3(x, y, 0.25)), false, "centripetal");
  const bridge = new THREE.Group();
  scene.add(bridge);
  put(new THREE.TubeGeometry(arch, 120, 0.12, 24), new THREE.MeshPhysicalMaterial({ color: "#f4ead0", transparent: true, opacity: 0.55, roughness: 0.5, depthWrite: false }), [0, 0, 0], bridge).renderOrder = 4;
  put(new THREE.TubeGeometry(arch, 120, 0.16, 24), glass(0.24), [0, 0, 0], bridge).renderOrder = 5;
  const plus = many(8, 0.07, plain("#8b5cf6", 0.3)), minus = many(8, 0.07, plain("#16a34a", 0.3));

  // The wire over the lamp, and the thin leads of the voltmeter.
  const high = 3.02, ends = sides.map((one) => one.at);
  const black = plain("#2b3440", 0.45);
  const left = way([ends[0], 2.15, 0], [ends[0], 2.6, 0], [ends[0] + 0.06, high - 0.06, 0], [ends[0] + 0.3, high, 0], [-0.5, high, 0], [-0.14, high, 0]);
  const right = way([0.14, high, 0], [0.5, high, 0], [ends[1] - 0.3, high, 0], [ends[1] - 0.06, high - 0.06, 0], [ends[1], 2.6, 0], [ends[1], 2.15, 0]);
  wire(left, black, 0.032);
  wire(right, black, 0.032);
  const red = plain("#c62828", 0.4), blue = plain("#2454b5", 0.4);
  const leads = [[-1, ends[0]], [1, ends[1]]].map(([out, x]) => wire(way([x, 2.2, -0.06], [x + out * 0.24, 2.6, -0.1], [x + out * 0.26, 3.6, -0.2], [x + out * 0.05, 4.1, -0.25], [out * 0.8, 4.18, -0.25]), red, 0.026));
  const volt = meter([0, 4.12, -0.2], 1.85, 1);
  // The lamp.
  const bulb = new THREE.Group();
  bulb.position.set(0, high, 0);
  scene.add(bulb);
  put(new THREE.CylinderGeometry(0.14, 0.11, 0.24, 40), metal("#c9a24a", 0.3), [0, 0.02, 0], bulb);
  put(new THREE.CylinderGeometry(0.19, 0.19, 0.08, 40), dark, [0, -0.13, 0], bulb);
  const shell = put(new THREE.SphereGeometry(0.25, 48, 32), new THREE.MeshPhysicalMaterial({ color: "#fff7df", transparent: true, opacity: 0.42, roughness: 0.03, clearcoat: 1, depthWrite: false }), [0, 0.34, 0], bulb);
  shell.renderOrder = 6;
  const thread = new THREE.MeshBasicMaterial({ color: "#8d6b2f", toneMapped: false });
  put(new THREE.TorusKnotGeometry(0.055, 0.011, 90, 8, 1, 6), thread, [0, 0.34, 0], bulb);
  const shine = new THREE.Sprite(new THREE.SpriteMaterial({ map: haze(THREE), color: "#ffd45a", transparent: true, depthWrite: false, toneMapped: false }));
  shine.position.set(0, 0.34, 0.1);
  shine.renderOrder = 8;
  bulb.add(shine);
  // A switch hanging open when the lamp is not joined.
  const gap = put(new THREE.BoxGeometry(0.46, 0.05, 0.1), steel, [0.62, high + 0.13, 0]);
  gap.rotation.z = 0.5;
  const join = [0.42, 0.84].map((x) => put(new THREE.SphereGeometry(0.06, 24, 16), steel, [x, high, 0]));

  const electrons = many(E, 0.058, new THREE.MeshPhysicalMaterial({ color: "#ffd21f", roughness: 0.25, clearcoat: 1, emissive: "#b98600", emissiveIntensity: 0.55 }));
  const whole = new THREE.CurvePath();
  whole.add(left); whole.add(right);

  let data = null, time = 3;
  const pale = new THREE.Color("#e9f3fa"), tint = new THREE.Color();
  const lay2 = () => {
    const { flows, worn, sides: looks, toRight, lit } = data;
    const wear = worn();
    sides.forEach((one, n) => {
      const look = looks[n], anode = look.role === "anode", cathode = look.role === "cathode";
      const wide = look.gas ? 0.6 : 1;
      const thin = anode && !look.gas ? 1 - wear * 0.5 : 1;
      one.low.scale.set(0.1 * thin, 1, 0.56 * wide * (anode && !look.gas ? 1 - wear * 0.22 : 1));
      // The colour of the solution: weaker when thin, and its ions go where metal is laid down.
      tint.set(look.water).lerp(pale, Math.min(0.9, look.thin + (cathode ? wear * 0.3 : 0)));
      one.water.material.color.copy(tint);
      one.top.material.color.copy(tint).lerp(pale, 0.35);
      const shown = cathode && !look.gas ? Math.round(wear * 160) : 0;
      lay(one.coat, one.grains.slice(0, shown).map(([side, y, z, size]) => [one.at + side * (0.05 + size * 0.016), y, z, size * (0.5 + wear * 0.8)]));
      lay(one.bubbles, look.gas ? Array.from({ length: cathode && flows ? 24 : 10 }, (_, k) => { const u = (time * 0.35 + k * 0.618) % 1; return [one.at + Math.sin(k * 2.4) * 0.15, 0.25 + u * 1.5, Math.cos(k * 2.4) * 0.15, 0.5 + (k % 4) * 0.22]; }) : []);
      // Ions leave the anode and come to the cathode, on the side of the bridge.
      lay(one.ions, flows ? Array.from({ length: IONS }, (_, k) => { const u = (time * 0.22 + k / IONS) % 1, far = anode ? u : 1 - u; return [one.at - one.out * (0.09 + far * 0.5), 0.3 + ((k * 0.37) % 1) * 0.75, ((k * 0.61) % 1 - 0.5) * 0.9, Math.min(1, u * 6, (1 - u) * 6)]; }) : []);
    });
    const way2 = (u) => (toRight ? u : 1 - u);
    lay(electrons, flows ? Array.from({ length: E }, (_, k) => { const p = whole.getPoint(way2((time * 0.07 + k / E) % 1)); return [p.x, p.y + (Math.abs(p.x) < 0.13 ? 0.1 : 0), p.z + 0.03]; }) : []);
    // K⁺ goes to the cathode, NO₃⁻ to the anode.
    for (const [set, turn] of [[plus, false], [minus, true]]) lay(set, data.bridge ? Array.from({ length: 8 }, (_, k) => { const u = ((flows ? time * 0.06 : 0) + (k + (turn ? 0.5 : 0)) / 8) % 1; const p = arch.getPoint(way2(turn ? 1 - u : u)); return [p.x, p.y + (turn ? 0.03 : -0.03), p.z + (turn ? 0.045 : -0.02)]; }) : []);
    shine.scale.setScalar(lit ? 1.1 + lit * 1.3 : 0.001);
    shine.material.opacity = lit ? 0.35 + lit * 0.6 : 0;
  };
  return {
    update(next) {
      data = next;
      data.sides.forEach((look, n) => {
        const one = sides[n];
        one.face.color.set(look.face);
        one.bell.visible = look.gas;
        one.ions.material.color.set(look.ion);
        leads[n].material = look.role === "cathode" ? red : blue;
      });
      bridge.visible = data.bridge;
      gap.visible = !data.lamp;
      join.forEach((one) => { one.visible = !data.lamp; });
      thread.color.set(data.lit ? "#fff3c4" : "#8d6b2f");
      shell.material.emissive.set("#ffcf4d");
      shell.material.emissiveIntensity = data.lit * 0.8;
      volt.write(data.voltText, data.voltName);
      lay2();
    },
    frame(dt, still) {
      if (!data || still || !(data.flows || data.sides.some((one) => one.gas))) return false;
      time += dt;
      lay2();
      return true;
    },
  };
}
// A soft round light for the glow.
function haze(THREE) {
  const sheet = document.createElement("canvas");
  sheet.width = sheet.height = 128;
  const pen = sheet.getContext("2d"), fade = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, "rgba(255,255,255,1)"); fade.addColorStop(0.3, "rgba(255,255,255,.45)"); fade.addColorStop(1, "rgba(255,255,255,0)");
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(sheet);
}
