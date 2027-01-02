import { prepare } from "./mapMaker";
import { mesh, signs } from "./parts3d";
import { beams, darken, earth, loop, moon, onLevel, placeOn, planet, stars, sun, thin } from "./space3d";
import { planets, SUN_KM } from "./space.logic";

// Orbits, sizes, one planet from near, and the turning Earth with its day and night.
const rad = Math.PI / 180;
const ORBIT = [1.75, 2.45, 3.25, 4.1, 5.7, 7.6, 9.3, 10.7];
const SIZE = { mercury: 0.14, venus: 0.22, earth: 0.24, mars: 0.18, jupiter: 0.56, saturn: 0.46, uranus: 0.33, neptune: 0.32 };
const spot = (r, deg) => [Math.cos(deg * rad) * r, 0, -Math.sin(deg * rad) * r];

export default async function solarsystem(stage, THREE) {
  const { scene } = stage;
  darken(stage, THREE);
  stars(THREE, scene, 190);
  const words = signs(stage, THREE);
  const ghost = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  const shade = new THREE.AmbientLight("#9db4e8", 0.22), lamp = new THREE.PointLight("#fff4de", 3.6, 0, 0), side = new THREE.DirectionalLight("#fff4de", 3.5);
  scene.add(shade, lamp, side, side.target);
  const [globe] = await Promise.all([earth(THREE, 1, { lean: 23.4 }), prepare([...planets.map(({ id }) => id).filter((id) => id !== "earth"), "moon"])]);
  let data = null, turned = 0, labels = [];
  const made = {};
  const ballOf = (id, r, options) => {
    if (id !== "earth") return planet(THREE, id, r, options);
    // The Earth is made once; the others of it share its pictures.
    const group = new THREE.Group(), body = globe.body.clone(), air = globe.group.children[1].clone();
    group.add(body, air);
    group.scale.setScalar(r);
    group.rotation.z = -(options?.lean ?? 0) * rad;
    return { group, body };
  };
  const name = (parent, y, high = 15) => { const one = words.add(parent, { high }); one.sprite.center.set(0.5, 1); one.sprite.position.y = y; return one; };

  const builds = {
    orbits() {
      const root = new THREE.Group(), star = sun(THREE, 0.85);
      root.add(star.group);
      const own = { root, star, label: name(root, -1, 15), list: planets.map(({ id, tilt }) => {
        const holder = new THREE.Group(), one = ballOf(id, SIZE[id], { lean: tilt > 90 ? 180 - tilt : tilt, fine: 40 });
        holder.add(one.group);
        const tap = mesh(THREE, new THREE.SphereGeometry(1, 16, 12), ghost, holder);
        holder.userData.id = id;
        const way = loop(THREE, (deg) => spot(1, deg), "#5068a5", { opacity: 0.75 }), ring = mesh(THREE, new THREE.TorusGeometry(1, 0.045, 10, 64).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffffff" }), holder);
        ring.userData.through = true;
        root.add(holder, way);
        return { id, holder, tap, way, ring, one, sign: name(holder, 0) };
      }) };
      const satellite = moon(THREE, 0.065, 24);
      own.list[2].holder.add(satellite);
      own.moon = satellite;
      return own;
    },
    sizes() {
      const root = new THREE.Group(), scale = 2 / planets[4].km, star = sun(THREE, (SUN_KM / 2) * scale, { glow: 0.2 });
      let x = -4.72;
      star.group.position.x = x - (SUN_KM / 2) * scale - 0.7;
      root.add(star.group);
      const list = planets.map(({ id, km }, n) => {
        const r = (km / 2) * scale, room = id === "saturn" ? r * 2 : Math.max(r, 0.16);
        x += room + 0.2;
        const holder = new THREE.Group(), one = ballOf(id, r, { lean: id === "saturn" ? 26.7 : id === "uranus" ? 82 : 12, fine: r > 0.3 ? 64 : 40 });
        holder.position.x = x;
        x += room + 0.2;
        if (id === "saturn") one.group.rotation.set(0.3, 0, -0.2);
        holder.add(one.group);
        mesh(THREE, new THREE.SphereGeometry(Math.max(r, 0.3), 16, 12), ghost, holder);
        holder.userData.id = id;
        const ring = mesh(THREE, new THREE.TorusGeometry(r + 0.1, 0.018, 10, 72), new THREE.MeshBasicMaterial({ color: "#ffffff" }), holder);
        ring.userData.through = true;
        root.add(holder);
        return { id, holder, ring, one, sign: name(holder, -r - (n < 4 ? 0.14 + (n % 2) * 0.34 : id === "saturn" ? 0.3 : 0.16)) };
      });
      return { root, star, list };
    },
    close() {
      const root = new THREE.Group();
      const rod = new THREE.MeshStandardMaterial({ color: "#dfe7f5", roughness: 0.4, emissive: "#8496b8", emissiveIntensity: 0.5 });
      return { root, rod, list: {} };
    },
    daynight() {
      const root = new THREE.Group(), star = sun(THREE, 1.5), one = ballOf("earth", 1.5);
      star.group.position.x = -7.2;
      root.add(star.group, one.group, beams(THREE, -5.1, -2.2, [[0, 0], [0.75, 0], [-0.75, 0], [0, 1.1], [0, -1.1]], 1.6));
      const rod = new THREE.MeshStandardMaterial({ color: "#e6edf8", roughness: 0.4, emissive: "#8496b8", emissiveIntensity: 0.5 });
      mesh(THREE, new THREE.CylinderGeometry(0.022, 0.022, 3.9, 16), rod, root);
      // The way it turns.
      const arc = mesh(THREE, new THREE.TorusGeometry(0.42, 0.02, 10, 48, Math.PI * 1.35).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#93c5fd" }), root, [0, 1.78, 0]);
      const tip = mesh(THREE, new THREE.ConeGeometry(0.065, 0.17, 18).rotateX(-Math.PI / 2), arc.material, arc);
      tip.position.set(Math.cos(1.35 * Math.PI) * 0.42, 0, -Math.sin(1.35 * Math.PI) * 0.42);
      tip.rotation.y = 1.35 * Math.PI + Math.PI;
      return { root, star, one, pins: [] };
    },
  };
  const label = (sign, text, strong) => sign.say(text, strong ? { color: "#0b1229", back: "#ffffff" } : { color: "#dbe6ff", rim: "rgb(6 10 24 / .9)", weight: 500 });

  const lay = (dt) => {
    const own = made[data.view];
    turned += dt;
    own.star?.run(dt);
    if (data.view === "orbits") {
      const days = data.read();
      own.list.forEach(({ holder, one, ring, sign }, n) => {
        const r = data.real ? (planets[n].far / planets[7].far) * ORBIT[7] : ORBIT[n];
        holder.position.set(...spot(r, n * 137.5 + 20 + ((days / planets[n].year) % 1) * 360));
        one.body.rotation.y = turned * 0.6;
        ring.lookAt(stage.camera.position);
        ring.rotateX(Math.PI / 2);
        sign.sprite.position.y = -(data.real ? 0.12 : SIZE[planets[n].id] * 1.15 + 0.08);
      });
      const a = (days / 27.32) * Math.PI * 2;
      own.moon.visible = !data.real;
      own.moon.position.set(Math.cos(a) * 0.42, 0, -Math.sin(a) * 0.42);
    } else if (data.view === "sizes") own.list.forEach(({ one }) => { one.body.rotation.y = turned * 0.25; });
    else if (data.view === "close") { const one = own.list[data.planet]; one.body.rotation.y = turned * 0.22; } else {
      own.one.body.rotation.y = (180 - data.cities[0].lon + (data.hour - 12) * 15) * rad;
    }
  };
  const tags = () => {
    const own = made[data.view];
    if (data.view === "daynight") {
      const at = new THREE.Vector3(), eye = new THREE.Vector3();
      // A city behind the Earth has no name.
      thin(stage, THREE, own.pins.map(({ sign, pin }, n) => { pin.getWorldPosition(at); eye.copy(stage.camera.position).sub(at).normalize(); return { sign, strong: n === 0, off: at.normalize().dot(eye) < 0 }; }));
    } else if (labels.length) thin(stage, THREE, labels);
    words.fit();
  };
  return {
    update(next) {
      const was = data;
      data = next;
      made[data.view] ??= (() => { const own = builds[data.view](); scene.add(own.root); return own; })();
      for (const [id, { root }] of Object.entries(made)) root.visible = id === data.view;
      const own = made[data.view];
      lamp.visible = data.view === "orbits";
      side.visible = !lamp.visible;
      side.position.set(...(data.view === "daynight" ? [-10, 0, 0] : data.view === "sizes" ? [-8, 2.6, 8] : [-8, 3, 6]));
      globe.light.set(data.view === "daynight" ? -1 : 0, 0, 0);
      shade.intensity = data.view === "daynight" ? 0.34 : 0.22;
      labels = [];
      if (own.list?.map) {
        own.list.forEach((one) => {
          const chosen = one.id === data.planet;
          label(one.sign, data.names[one.id], chosen);
          labels.push({ sign: one.sign, strong: chosen });
          one.ring.visible = chosen;
          if (data.view !== "orbits") return;
          const n = own.list.indexOf(one), r = data.real ? (planets[n].far / planets[7].far) * ORBIT[7] : ORBIT[n], size = data.real ? 0.16 : 1;
          one.way.scale.setScalar(r);
          one.way.material.color.set(chosen ? "#a9c8ff" : "#5068a5");
          one.one.group.scale.setScalar(size * (one.id === "earth" ? SIZE.earth : 1));
          one.tap.scale.setScalar(data.real ? 0.16 : Math.max(0.42, SIZE[one.id] * 1.5));
          one.ring.scale.setScalar(data.real ? 0.13 : (one.id === "saturn" ? 2.4 : 1.35) * SIZE[one.id] + 0.05);
        });
        if (data.view === "orbits") { own.star.group.scale.setScalar(data.real ? 0.1 : 1); label(own.label, data.names.sun); own.label.sprite.position.y = data.real ? -0.14 : -0.95; labels.push({ sign: own.label }); }
      }
      if (data.view === "close") {
        own.list[data.planet] ??= (() => {
          const { tilt, id } = planets.find((one) => one.id === data.planet), r = id === "saturn" ? 1.15 : 1.5, one = ballOf(id, r, { lean: tilt, fine: 96 });
          // Its axis, longer than the planet.
          const rod = mesh(THREE, new THREE.CylinderGeometry(0.014, 0.014, r * 2.75, 12), own.rod, one.group);
          if (id === "earth") rod.scale.setScalar(1 / 1.5);
          own.root.add(one.group);
          return one;
        })();
        for (const [id, one] of Object.entries(own.list)) one.group.visible = id === data.planet;
      }
      if (data.view === "daynight") {
        if (own.pins.length !== data.cities.length) own.pins = data.cities.map(({ lat, lon }, n) => {
          const pin = new THREE.Group(), red = new THREE.MeshStandardMaterial({ color: n ? "#ffffff" : "#ef2b2d", roughness: 0.35, emissive: n ? "#5a6478" : "#8a1113" });
          const way = new THREE.Vector3(...placeOn(lon, lat));
          pin.position.copy(way);
          pin.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), way);
          mesh(THREE, new THREE.ConeGeometry(0.022, 0.1, 16).rotateX(Math.PI), red, pin, [0, 0.05, 0]);
          mesh(THREE, new THREE.SphereGeometry(n ? 0.034 : 0.046, 20, 14), red, pin, [0, 0.11, 0]);
          own.one.body.add(pin);
          const sign = words.add(pin, { high: n ? 18 : 23 });
          sign.sprite.center.set(0.5, -0.6);
          sign.sprite.position.y = 0.12;
          return { pin, sign };
        });
        own.pins.forEach(({ sign, pin }, n) => {
          sign.say(data.cities[n].text, n ? { color: "#0b1229", back: "rgb(255 255 255 / .85)", weight: 500 } : { color: "#ffffff", back: "#c81e1e" });
          if (n === 0 && data.free) { pin.userData.drag = "city"; data.hand.current = (point) => { const at = onLevel(stage, THREE, point, Math.sin(data.cities[0].lat * rad) * 1.5); return at && Math.atan2(-at[1], at[0]) / rad; }; }
        });
      }
      if (was?.view !== data.view) turned = 0;
      lay(0);
    },
    frame(dt, still) {
      if (!data) return false;
      if (!still) lay(dt); else if (data.running) lay(0);
      tags();
      return !still || data.running;
    },
  };
}
