import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { faces, idOf, SIDE } from "./isometric.logic";

// The board and its unit cubes. A new cube falls into its place; one taken away shrinks.
// What is tapped are thin sheets nobody sees, one on each open face.
const MOST = 125;
const off = (v) => v - (SIDE - 1) / 2;
export const INK = { front: "#2f7de0", top: "#f5b92e", right: "#e5564a", rest: "#c9d3de", plain: "#35a99b" };

export default function isometric(stage, THREE) {
  const { scene } = stage;
  const board = new THREE.Mesh(new RoundedBoxGeometry(SIDE + 0.7, 0.22, SIDE + 0.7, 5, 0.1), new THREE.MeshPhysicalMaterial({ color: "#e9dcc6", roughness: 0.62, clearcoat: 0.25 }));
  board.position.y = -0.125;
  board.userData.through = true;
  scene.add(board);
  const grid = [];
  for (let n = 0; n <= SIDE; n += 1) grid.push(n - SIDE / 2, 0.002, -SIDE / 2, n - SIDE / 2, 0.002, SIDE / 2, -SIDE / 2, 0.002, n - SIDE / 2, SIDE / 2, 0.002, n - SIDE / 2);
  const lines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(grid, 3)), new THREE.LineBasicMaterial({ color: "#b59d78" }));
  scene.add(lines);

  // Soft shade on the board around what stands there.
  const sheet = document.createElement("canvas");
  sheet.width = sheet.height = 128;
  const pen = sheet.getContext("2d");
  const fade = pen.createRadialGradient(64, 64, 26, 64, 64, 64);
  fade.addColorStop(0, "rgba(60,40,20,.5)");
  fade.addColorStop(1, "rgba(60,40,20,0)");
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 128, 128);
  const shade = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.75, 1.75).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sheet), transparent: true, depthWrite: false }), SIDE * SIDE);
  shade.userData.through = true;
  shade.frustumCulled = false;
  scene.add(shade);

  // The sides of a box come in the order +x, -x, +y, -y, +z, -z.
  const skin = (color) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.5, clearcoat: 0.22, clearcoatRoughness: 0.4 });
  const many = [INK.right, INK.rest, INK.top, INK.rest, INK.front, INK.rest].map(skin);
  const one = skin(INK.plain);
  const cubes = new THREE.InstancedMesh(new RoundedBoxGeometry(0.985, 0.985, 0.985, 4, 0.07), many, MOST);
  cubes.userData.through = true;
  cubes.frustumCulled = false;
  scene.add(cubes);

  const tap = new THREE.Group();
  scene.add(tap);
  const sheetShape = new THREE.PlaneGeometry(1, 1);
  const unseen = new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide });
  const TURN = { top: [-Math.PI / 2, 0, 0], floor: [-Math.PI / 2, 0, 0], front: [0, 0, 0], back: [0, Math.PI, 0], right: [0, Math.PI / 2, 0], left: [0, -Math.PI / 2, 0] };
  const PUSH = { top: [0, 1, 0], floor: [0, 0, 0], front: [0, 0.5, 0.5], back: [0, 0.5, -0.5], right: [0.5, 0.5, 0], left: [-0.5, 0.5, 0] };

  let list = new Map();
  let busy = true;
  let first = true;
  const place = new THREE.Object3D();
  const lay = () => {
    let n = 0;
    for (const cube of list.values()) {
      place.position.set(off(cube.x), cube.now + 0.5, off(cube.z));
      place.scale.setScalar(Math.max(0.001, cube.size));
      place.updateMatrix();
      cubes.setMatrixAt(n, place.matrix);
      n += 1;
    }
    cubes.count = n;
    cubes.instanceMatrix.needsUpdate = true;
  };
  return {
    update({ h, paint }) {
      cubes.material = paint ? many : one;
      const next = new Set();
      h.forEach((v, n) => { for (let y = 0; y < v; y += 1) {
        const key = `${n}:${y}`;
        next.add(key);
        const old = list.get(key);
        if (old) old.gone = false;
        else list.set(key, { x: n % SIDE, z: Math.floor(n / SIDE), y, now: first ? y : y + 2.6, speed: 0, size: first ? 1 : 0.6, gone: false });
      } });
      for (const [key, cube] of list) if (!next.has(key)) cube.gone = true;
      first = false;
      busy = true;
      let m = 0;
      h.forEach((v, n) => { if (!v) return; place.position.set(off(n % SIDE), 0.004, off(Math.floor(n / SIDE))); place.scale.setScalar(1); place.updateMatrix(); shade.setMatrixAt(m, place.matrix); m += 1; });
      shade.count = m;
      shade.instanceMatrix.needsUpdate = true;
      tap.clear();
      for (const face of faces(h)) {
        const mesh = new THREE.Mesh(sheetShape, unseen);
        mesh.position.set(off(face.x) + PUSH[face.face][0], face.y + PUSH[face.face][1], off(face.z) + PUSH[face.face][2]);
        mesh.rotation.set(...TURN[face.face]);
        mesh.userData.id = idOf(face);
        tap.add(mesh);
      }
    },
    frame(dt, still) {
      if (!busy) return false;
      busy = false;
      for (const [key, cube] of list) {
        if (cube.gone) {
          cube.size -= still ? 1 : dt * 6;
          if (cube.size <= 0) list.delete(key);
          busy = true;
          continue;
        }
        if (cube.size < 1) { cube.size = still ? 1 : Math.min(1, cube.size + dt * 5); busy = true; }
        if (cube.now !== cube.y) {
          // It falls and bounces once, a little.
          cube.speed += 26 * dt;
          cube.now -= cube.speed * dt;
          if (still || cube.now <= cube.y) { if (!still && cube.speed > 2.4) { cube.now = cube.y + 0.001; cube.speed *= -0.22; } else cube.now = cube.y; }
          busy = true;
        }
      }
      lay();
      return true;
    },
  };
}
