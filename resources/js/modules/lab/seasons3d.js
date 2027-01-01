import { mesh, signs } from "./parts3d";
import { beams, darken, earth, loop, onLevel, stars, sun, thin } from "./space3d";
import { overhead, yearAngle } from "./seasons.logic";

// The Earth on its way round the Sun with an axis that keeps its direction, or the Earth alone
// from near. data.read() → { day, tilt, latitude }
const rad = Math.PI / 180;
const FAR = 3.3;
const spot = (day) => { const a = (yearAngle(day) + 90) * rad; return [Math.cos(a) * FAR, 0, -Math.sin(a) * FAR]; };

export default async function seasons(stage, THREE) {
  const { scene } = stage;
  darken(stage, THREE, { dim: 0.03 });
  stars(THREE, scene, 110);
  const ambient = new THREE.AmbientLight("#9db4e8", 0.26);
  scene.add(ambient);
  const light = new THREE.DirectionalLight("#fff6e4", 3.6);
  scene.add(light, light.target);
  const star = sun(THREE, 0.5), trail = loop(THREE, (deg) => [Math.cos(deg * rad) * FAR, 0, -Math.sin(deg * rad) * FAR], "#8fa6df", { opacity: 0.8 });
  const rays = beams(THREE, -4.1, -2.1, [[0, 0], [0.7, 0], [-0.7, 0], [0, 0.9], [0, -0.9]], 1.2);
  const globe = await earth(THREE, 1, { fine: 96, clouds: 0.75 });
  // The axis keeps to one side of space: in June its north end leans towards the Sun.
  const holder = new THREE.Group(), leaning = new THREE.Group(), axis = new THREE.Group();
  scene.add(star.group, trail, rays, holder);
  holder.add(leaning);
  leaning.add(globe.group, axis);
  const rod = new THREE.MeshStandardMaterial({ color: "#eef3fb", emissive: "#8fa0c0", emissiveIntensity: 0.6, roughness: 0.4 });
  mesh(THREE, new THREE.CylinderGeometry(0.022, 0.022, 3, 16), rod, axis);
  for (const y of [1.5, -1.5]) mesh(THREE, new THREE.SphereGeometry(0.05, 16, 12), rod, axis, [0, y, 0]);
  const equator = loop(THREE, (deg) => [Math.cos(deg * rad) * 1.012, 0, Math.sin(deg * rad) * 1.012], "#ffffff", { opacity: 0.75, dashed: true });
  axis.add(equator);
  // The circle of latitude: bright where it is day, dull where it is night.
  const day = new THREE.MeshBasicMaterial({ color: "#ffe14d" }), night = new THREE.MeshBasicMaterial({ color: "#8292b8" });
  const belts = [0, 1].map((n) => mesh(THREE, new THREE.BufferGeometry(), n ? night : day, axis));
  const marker = mesh(THREE, new THREE.SphereGeometry(0.045, 20, 14), new THREE.MeshStandardMaterial({ color: "#ef2b2d", emissive: "#8a1113", roughness: 0.35 }), axis);
  const tap = mesh(THREE, new THREE.SphereGeometry(1.15, 16, 12), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), holder);
  const words = signs(stage, THREE), poles = [1.72, -1.72].map((y) => { const one = words.add(axis, { high: 19 }); one.sprite.position.y = y; return one; });
  const stops = [80, 172, 266, 355].map((at) => {
    const group = new THREE.Group(), one = globe.body.clone();
    one.scale.setScalar(0.2);
    const lean = new THREE.Group();
    lean.add(one);
    mesh(THREE, new THREE.CylinderGeometry(0.008, 0.008, 0.66, 8), rod, lean);
    group.add(lean);
    group.position.set(...spot(at));
    scene.add(group);
    const sign = words.add(group, { high: 15 });
    sign.sprite.center.set(0.5, at === 80 || at === 266 ? 0.5 : 1);
    sign.sprite.position.y = -0.42;
    return { at, group, lean, sign };
  });
  let data = null, beltKey = "", turned = 0;
  const lay = (dt) => {
    const now = data.read(), near = data.look === "earth";
    star.run(dt);
    turned += dt;
    const at = near ? [0, 0, 0] : spot(now.day);
    // Seen from near the Sun stays on the left: the picture turns, not the axis in space.
    const swing = near ? -(yearAngle(now.day) + 90) * rad : 0;
    holder.position.set(...at);
    holder.scale.setScalar(near ? 1.2 : 0.42);
    leaning.rotation.set(0, swing, 0);
    // In June (angle 180°) the Earth stands at -x: the Sun is on its +x side.
    globe.group.rotation.z = axis.rotation.z = -now.tilt * rad;
    globe.body.rotation.y = turned * 0.5;
    stops.forEach(({ group, lean, at: on }) => { lean.rotation.z = -now.tilt * rad; group.visible = !near && Math.abs(((now.day - on + 548) % 365) - 183) > 14; });
    light.position.set(...(near ? [-10, 0, 0] : [0, 0, 0]));
    light.target.position.set(...at);
    light.target.updateMatrixWorld();
    globe.light.set(...(near ? [-1, 0, 0] : at.map((v) => -v)));
    const sunUp = overhead(now.day, now.tilt), key = [now.day.toFixed(1), now.tilt, now.latitude, near].join();
    if (key !== beltKey) {
      beltKey = key;
      // Where the Sun stands over the globe, in the frame of its axis.
      const to = new THREE.Vector3(...(near ? [-1, 0, 0] : at.map((v) => -v))).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), -leaning.rotation.y).applyAxisAngle(new THREE.Vector3(0, 0, 1), now.tilt * rad);
      const noon = Math.atan2(to.z, to.x), c = -Math.tan(now.latitude * rad) * Math.tan(sunUp * rad), half = Math.acos(Math.min(1, Math.max(-1, c)));
      const [r, y] = [Math.cos(now.latitude * rad) * 1.016, Math.sin(now.latitude * rad) * 1.016];
      const bow = (from, to2) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 49 }, (_, n) => { const a = from + ((to2 - from) * n) / 48; return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); })), 96, 0.02, 10);
      belts.forEach((belt) => belt.geometry.dispose());
      belts[0].visible = half > 0.02 && r > 0.03;
      belts[1].visible = half < Math.PI - 0.02 && r > 0.03;
      belts[0].geometry = belts[0].visible ? bow(noon - half, noon + half) : new THREE.BufferGeometry();
      belts[1].geometry = belts[1].visible ? bow(noon + half, noon + 2 * Math.PI - half) : new THREE.BufferGeometry();
      marker.position.set(Math.cos(noon) * r, y, Math.sin(noon) * r);
    }
  };
  return {
    update(next) {
      data = next;
      const near = data.look === "earth";
      star.group.visible = trail.visible = !near;
      rays.visible = near;
      equator.visible = near;
      poles.forEach((one, n) => one.say(data.poles[n], { color: "#ffffff", rim: "rgb(6 10 24 / .9)", weight: 700 }));
      stops.forEach(({ sign }, n) => sign.say(data.dates[n], { color: "#cfdcff", rim: "rgb(6 10 24 / .9)", weight: 500 }));
      if (data.free && !near) { holder.userData.drag = "earth"; data.hand.current = (point) => { const at = onLevel(stage, THREE, point, 0); return at && Math.atan2(-at[1], at[0]) / rad; }; } else delete holder.userData.drag;
      tap.visible = Boolean(data.free) && !near;
      lay(0);
    },
    frame(dt, still) {
      if (!data) return false;
      if (!still || data.running) lay(still ? 0 : dt);
      const near = data.look === "earth";
      if (near) stops.forEach(({ sign }) => { sign.sprite.visible = false; });
      thin(stage, THREE, [...poles.map((sign) => ({ sign, strong: near, off: !near })), ...stops.map(({ sign }) => ({ sign, off: near }))]);
      words.fit();
      return !still || data.running;
    },
  };
}
