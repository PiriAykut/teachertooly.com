import { prepare } from "./mapMaker";
import { mesh, signs } from "./parts3d";
import { beams, darken, earth, loop, moon, onLevel, stars, sun, thin } from "./space3d";

// Sun, Earth and Moon as they stand to each other, with both shadows.
// data.read() → { phase, height: degrees above the plane of the Earth's orbit, heightOf(phase), kind }
const rad = Math.PI / 180;
const [EARTH, MOON, FAR] = [0.4, 0.17, 2.3];
const LIFT = 5; // the angle between the orbits is drawn this much larger
const soft = (THREE) => { const one = document.createElement("canvas"); one.width = one.height = 64; const pen = one.getContext("2d"), fade = pen.createRadialGradient(32, 32, 0, 32, 32, 32); fade.addColorStop(0, "rgb(0 0 0 / .95)"); fade.addColorStop(0.35, "rgb(0 0 0 / .85)"); fade.addColorStop(1, "rgb(0 0 0 / 0)"); pen.fillStyle = fade; pen.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(one); };

export default async function moonphases(stage, THREE) {
  const { scene } = stage;
  darken(stage, THREE, { back: "#14204a", dim: 0.03 });
  stars(THREE, scene, 90);
  scene.add(new THREE.AmbientLight("#9db4e8", 0.2));
  const light = new THREE.DirectionalLight("#fff6e4", 3.6);
  light.position.set(-10, 0, 0);
  scene.add(light);
  const star = sun(THREE, 1.25);
  star.group.position.x = -5.75;
  scene.add(star.group, beams(THREE, -4.2, -2.95, [[0, 0], [0, 0.85], [0, -0.85], [0, 1.7], [0, -1.7]], 1.15));
  const [globe] = await Promise.all([earth(THREE, EARTH, { lean: 0, fine: 64 }), prepare(["moon"])]);
  globe.light.set(-1, 0, 0);
  // The Earth leans; at which time of the year is left open.
  globe.group.rotation.x = 0.35;
  scene.add(globe.group);
  const ball = moon(THREE, MOON, 64), grip = new THREE.Group();
  const tap = mesh(THREE, new THREE.SphereGeometry(MOON * 2, 16, 12), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), grip);
  grip.add(ball);
  scene.add(grip);
  const dark = (opacity) => new THREE.MeshBasicMaterial({ color: "#02040c", transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
  const cone = (r1, r2, long, matter) => new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, long, 48, 1, true).rotateZ(-Math.PI / 2).translate(long / 2, 0, 0), matter);
  const night = cone(EARTH * 0.995, EARTH * 0.62, 3.1, dark(0.34));
  const shade = cone(MOON * 0.99, 0.02, FAR - EARTH * 0.9, dark(0.5));
  const spot = mesh(THREE, new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshBasicMaterial({ map: soft(THREE), transparent: true, depthWrite: false }), scene);
  spot.renderOrder = 3;
  const level = mesh(THREE, new THREE.RingGeometry(FAR - 0.012, FAR + 0.012, 160).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffd35c", transparent: true, opacity: 0.35, side: THREE.DoubleSide }), scene);
  scene.add(night, shade);
  let way = null, wayKey = "";
  const words = signs(stage, THREE), names = {};
  for (const id of ["moon", "earth"]) { names[id] = words.add(id === "moon" ? grip : scene, { high: 16 }); names[id].sprite.center.set(0.5, 1); names[id].sprite.position.y = id === "moon" ? -MOON - 0.1 : -EARTH - 0.1; }
  const white = new THREE.Color("#ffffff"), copper = new THREE.Color("#b4431c");
  let data = null;
  const spotOf = (phase, height) => { const a = (180 + phase) * rad, up = height * LIFT * rad; return [Math.cos(a) * Math.cos(up) * FAR, Math.sin(up) * FAR, -Math.sin(a) * Math.cos(up) * FAR]; };
  const lay = (dt) => {
    const now = data.read(), at = spotOf(now.phase, now.height);
    star.run(dt);
    grip.position.set(...at);
    ball.rotation.y = (now.phase + 360) * rad;
    globe.body.rotation.y = now.phase * 4 * rad;
    const key = Array.from({ length: 6 }, (_, n) => now.heightOf(n * 60).toFixed(1)).join();
    if (key !== wayKey) { wayKey = key; if (way) { scene.remove(way); way.geometry.dispose(); way.material.dispose(); } way = loop(THREE, (deg) => spotOf(deg, now.heightOf(deg)), "#c3d2ff", { opacity: 0.9, dashed: true }); scene.add(way); }
    const solar = now.kind?.startsWith("solar"), lunar = now.kind?.startsWith("lunar");
    shade.visible = Math.min(now.phase, 360 - now.phase) < 24;
    shade.position.set(...at);
    spot.visible = Boolean(solar);
    if (solar) { const y = Math.max(-0.92, Math.min(0.92, at[1] / EARTH)), z = Math.max(-0.5, Math.min(0.5, at[2] / EARTH)), x = -Math.sqrt(Math.max(0.05, 1 - y * y - z * z)); spot.position.set(x, y, z).multiplyScalar(EARTH * 1.02); spot.lookAt(spot.position.clone().multiplyScalar(2)); }
    ball.material.color.copy(white).lerp(copper, lunar ? (now.kind === "lunarTotal" ? 0.92 : 0.5) : 0);
    light.intensity = 3.6;
    ball.material.emissive.set(lunar ? "#3a0f05" : "#000000");
  };
  return {
    update(next) {
      data = next;
      for (const id of ["moon", "earth"]) names[id].say(data.names[id], { color: "#e6edff", rim: "rgb(10 16 40 / .9)" });
      level.visible = data.tilted;
      if (data.free) { grip.userData.drag = "moon"; data.hand.current = (point) => { const at = onLevel(stage, THREE, point, grip.position.y); return at && Math.atan2(-at[1], at[0]) / rad; }; } else delete grip.userData.drag;
      tap.visible = Boolean(data.free);
      lay(0);
    },
    frame(dt, still) {
      if (!data) return false;
      if (!still || data.running) lay(still ? 0 : dt);
      thin(stage, THREE, [{ sign: names.moon, strong: true }, { sign: names.earth }]);
      words.fit();
      return !still || data.running;
    },
  };
}
