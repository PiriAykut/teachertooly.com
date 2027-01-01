// A molecule as balls and sticks, or with its atoms at full size.
const COLOURS = { H: "#f4f6f8", C: "#3a4049", O: "#e0322b", N: "#3062e0", F: "#8ee05f", Cl: "#2fae3c", Br: "#9c3b1d", I: "#7c2fb0" };
const BALL = { H: 0.27, C: 0.42, O: 0.4, N: 0.4, F: 0.37, Cl: 0.5, Br: 0.55, I: 0.62 };
const FULL = { H: 1.1, C: 1.7, O: 1.52, N: 1.55, F: 1.47, Cl: 1.75, Br: 1.85, I: 1.98 };

export default function organic(stage, THREE) {
  const { scene } = stage;
  const sphere = new THREE.SphereGeometry(1, 48, 32), stick = new THREE.CylinderGeometry(1, 1, 1, 24);
  const matter = Object.fromEntries(Object.entries(COLOURS).map(([e, color]) => [e, new THREE.MeshPhysicalMaterial({ color, roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.2 })]));
  const grey = new THREE.MeshPhysicalMaterial({ color: "#aeb7c2", roughness: 0.35, clearcoat: 0.4 });
  const strong = new THREE.MeshPhysicalMaterial({ color: "#f2a93b", roughness: 0.35, clearcoat: 0.4 });
  const halo = new THREE.MeshBasicMaterial({ color: "#14b8a6", transparent: true, opacity: 0.32, depthWrite: false });
  const sprites = new Map();
  const digit = (text) => {
    if (!sprites.has(text)) {
      const sheet = document.createElement("canvas");
      sheet.width = sheet.height = 96;
      const pen = sheet.getContext("2d");
      pen.font = "700 72px system-ui, sans-serif"; pen.textAlign = "center"; pen.textBaseline = "middle"; pen.fillStyle = "#fff"; pen.fillText(text, 48, 52);
      const map = new THREE.CanvasTexture(sheet);
      map.colorSpace = THREE.SRGBColorSpace;
      sprites.set(text, new THREE.SpriteMaterial({ map, depthTest: false }));
    }
    return sprites.get(text);
  };
  let group = new THREE.Group();
  scene.add(group);
  let shown = null, age = 1, atoms = [];
  const up = new THREE.Vector3(0, 1, 0);
  return {
    update({ shape, view, pick, numbers }) {
      scene.remove(group);
      group = new THREE.Group();
      scene.add(group);
      if (shown && shown !== shape) age = 0;
      shown = shape;
      const size = view === "full" ? FULL : BALL;
      atoms = shape.atoms.map((one) => {
        const mesh = new THREE.Mesh(sphere, matter[one.e]);
        mesh.position.set(...one.at);
        mesh.scale.setScalar(size[one.e]);
        mesh.userData.id = `c${one.k}`;
        mesh.userData.size = size[one.e];
        group.add(mesh);
        if (!one.main) return mesh;
        if (one.k === pick && view !== "full") { const ring = new THREE.Mesh(sphere, halo); ring.position.copy(mesh.position); ring.scale.setScalar(size.C * 1.5); ring.userData.through = true; group.add(ring); }
        if (numbers) { const note = new THREE.Sprite(digit(String(numbers[one.k]))); note.position.copy(mesh.position); note.scale.setScalar(view === "full" ? 1.1 : 0.6); note.renderOrder = 9; group.add(note); }
        return mesh;
      });
      if (view === "full") return;
      for (const one of shape.bonds) {
        const a = new THREE.Vector3(...shape.atoms[one.a].at), b = new THREE.Vector3(...shape.atoms[one.b].at);
        const way = b.clone().sub(a), long = way.length(), side = new THREE.Vector3(...one.up);
        const shifts = { 1: [0], 2: [-0.15, 0.15], 3: [-0.2, 0, 0.2] }[one.order];
        for (const shift of shifts) {
          const mesh = new THREE.Mesh(stick, one.order > 1 ? strong : grey);
          mesh.position.copy(a).lerp(b, 0.5).addScaledVector(side, shift);
          mesh.quaternion.setFromUnitVectors(up, way.clone().normalize());
          mesh.scale.set(one.order > 1 ? 0.07 : 0.1, long, one.order > 1 ? 0.07 : 0.1);
          mesh.userData.id = one.bond === undefined ? `c${shape.atoms[one.a].k}` : `b${one.bond}`;
          group.add(mesh);
        }
      }
    },
    frame(dt, still) {
      if (age >= 1) return false;
      age = still ? 1 : Math.min(1, age + dt * 3.5);
      const grow = 0.75 + 0.25 * (1 - (1 - age) ** 3);
      for (const mesh of atoms) mesh.scale.setScalar(mesh.userData.size * grow);
      return true;
    },
  };
}
