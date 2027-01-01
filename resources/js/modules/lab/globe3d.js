import { mesh, signs } from "./parts3d";
import { countries, earthSheet } from "./earthMap";
import { darken, earth, loop, placeOn, stars, thin } from "./space3d";

// The Earth as a ball with borders, lines and names that can be turned on.
// data: { look, shade, names, borders, grid, circles, clouds, lands: [{ text, at, sea }],
//   lines: [{ id, lat, color, text }], sun: [lon, lat], spot, read() → degrees played on, tap }
const rad = Math.PI / 180;

export default async function globe(stage, THREE) {
  const { scene, camera, renderer } = stage;
  darken(stage, THREE, { dim: 0.1, back: "#081029" });
  stars(THREE, scene, 60);
  const [one, lands] = await Promise.all([earth(THREE, 1, { fine: 128 }), countries()]);
  const { body, skin, clouds } = one;
  scene.add(one.group);
  const sunlight = new THREE.DirectionalLight("#fff7e8", 3), sky = new THREE.AmbientLight("#cfdcff", 0.5), lamp = new THREE.DirectionalLight("#ffffff", 1.7);
  camera.add(lamp);
  lamp.position.set(-0.5, 0.7, 0.6);
  scene.add(sunlight, sky);
  const faces = { real: skin.material.map };
  // Borders, as pairs of points; the cut at 180° is in the data, not on the Earth.
  const pairs = [];
  for (const list of Object.values(lands)) for (const ring of list) ring.forEach(([a, b], n) => {
    const [c, d] = ring[(n + 1) % ring.length];
    if (Math.abs(Math.abs(a) - 180) < 0.35 && Math.abs(Math.abs(c) - 180) < 0.35) return;
    pairs.push(...placeOn(a, b, 1.0022), ...placeOn(c, d, 1.0022));
  });
  const shape = new THREE.BufferGeometry();
  shape.setAttribute("position", new THREE.Float32BufferAttribute(pairs, 3));
  const borders = new THREE.LineSegments(shape, new THREE.LineBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.8 }));
  const grid = new THREE.Group();
  for (let a = 0; a < 180; a += 30) grid.add(loop(THREE, (t) => placeOn(a, 0).map((v, n) => (n === 1 ? Math.sin(t * rad) : v * Math.cos(t * rad)) * 1.003), "#e2ecff", { opacity: 0.5 }));
  for (let b = -60; b <= 60; b += 30) grid.add(loop(THREE, (t) => placeOn(t, b, 1.003), "#e2ecff", { opacity: 0.5 }));
  const first = mesh(THREE, new THREE.TorusGeometry(1.003, 0.0035, 8, 128, Math.PI).rotateZ(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffffff" }), grid);
  first.userData.through = true;
  const words = signs(stage, THREE), circles = new THREE.Group(), belts = [], texts = [];
  const pin = new THREE.Group(), red = new THREE.MeshStandardMaterial({ color: "#ef2b2d", roughness: 0.3, emissive: "#8a1113" });
  mesh(THREE, new THREE.ConeGeometry(0.016, 0.1, 20).rotateX(Math.PI), red, pin, [0, 0.05, 0]);
  mesh(THREE, new THREE.SphereGeometry(0.032, 24, 16), red, pin, [0, 0.11, 0]);
  const noon = new THREE.Group(), gold = new THREE.MeshBasicMaterial({ color: "#ffd83d" });
  mesh(THREE, new THREE.CylinderGeometry(0.026, 0.026, 0.006, 32), gold, noon);
  for (let n = 0; n < 8; n += 1) { const a = (n * Math.PI) / 4; mesh(THREE, new THREE.BoxGeometry(0.02, 0.005, 0.007), gold, noon, [Math.cos(a) * 0.045, 0, -Math.sin(a) * 0.045]).rotation.y = a; }
  for (const thing of [...pin.children, ...noon.children]) thing.userData.through = true;
  body.add(borders, grid, circles, pin, noon);
  const stand = (thing, [lon, lat]) => { const up = new THREE.Vector3(...placeOn(lon, lat)); thing.position.copy(up).multiplyScalar(1.004); thing.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up); };

  // A tap tells the place; a drag turns the ball.
  let data = null, down = null;
  const ray = new THREE.Raycaster();
  renderer.domElement.addEventListener("pointerdown", (event) => { down = event.isPrimary && event.button === 0 ? [event.clientX, event.clientY] : null; });
  renderer.domElement.addEventListener("pointerup", (event) => {
    if (!down || !data?.tap || Math.hypot(event.clientX - down[0], event.clientY - down[1]) > 6) return;
    down = null;
    const box = renderer.domElement.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2), camera);
    const hit = ray.intersectObject(skin, false)[0];
    if (!hit) return;
    const { x, y, z } = body.worldToLocal(hit.point.clone()).normalize();
    data.tap([Math.atan2(-z, x) / rad, Math.asin(y) / rad]);
  });

  let played = null;
  const turn = () => { played = data.read(); body.rotation.y = played * rad; };
  return {
    update(next) {
      const before = played;
      data = next;
      turn();
      // When the time is set anew the Earth goes back; the eye goes with it, so nothing jumps.
      if (before !== null && Math.abs(before - played) > 1) camera.position.applyAxisAngle(new THREE.Vector3(0, 1, 0), (played - before) * rad);
      if (faces[data.look]) skin.material.map = faces[data.look];
      else earthSheet(data.look).then((face) => { faces[data.look] = one.picture(face); if (data.look === "continents") skin.material.map = faces.continents; stage.redraw(); }, () => {});
      const light = placeOn(data.sun[0] + played, data.sun[1]);
      sunlight.position.set(...light.map((v) => v * 10));
      sunlight.intensity = data.shade ? 3 : 0;
      sky.intensity = data.shade ? 0.5 : 1.5;
      lamp.intensity = data.shade ? 0.12 : 1.9;
      one.light.set(...(data.shade ? light : [0, 0, 0]));
      clouds.visible = data.clouds;
      borders.visible = data.borders;
      grid.visible = data.grid;
      circles.visible = data.circles;
      if (!belts.length) for (const { lat, color } of data.lines) {
        const belt = mesh(THREE, new THREE.TorusGeometry(Math.cos(lat * rad) * 1.003, lat ? 0.0035 : 0.0055, 8, 160).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color }), circles, [0, Math.sin(lat * rad) * 1.003, 0]);
        belt.userData.through = true;
        belts.push(words.add(body, { high: 15 }));
      }
      data.lines.forEach(({ text, color }, n) => belts[n].say(text, { color: "#ffffff", back: color }));
      data.lands.forEach(({ text, at, sea }, n) => {
        if (!texts[n]) { texts[n] = words.add(body, { high: sea ? 16 : 19 }); texts[n].sprite.position.set(...placeOn(...at, 1.01)); }
        texts[n].say(text, sea ? { color: "#d3e9ff", rim: "rgb(8 32 84 / .9)", weight: 500 } : { color: "#ffffff", rim: "rgb(10 16 34 / .92)", weight: 700 });
      });
      pin.visible = Boolean(data.spot);
      if (data.spot) stand(pin, data.spot);
      noon.visible = data.shade;
      stand(noon, data.sun);
    },
    frame(dt, still) {
      if (!data) return false;
      if (data.running) turn();
      // Not into the Earth.
      if (camera.position.length() < 1.45) camera.position.setLength(1.45);
      const eye = camera.position.clone().normalize(), at = new THREE.Vector3(), from = Math.atan2(-eye.z, eye.x) / rad - played;
      data.lines.forEach(({ lat }, n) => belts[n].sprite.position.set(...placeOn(from + (n % 2 ? 30 : -30), lat, 1.005)));
      const facing = (sign) => at.copy(sign.sprite.position).applyEuler(body.rotation).normalize().dot(eye);
      thin(stage, THREE, [...texts.map((sign) => ({ sign, strong: true, off: !data.names || facing(sign) < 0.42 })), ...belts.map((sign) => ({ sign, off: !data.circles || facing(sign) < 0.3 }))]);
      words.fit();
      return data.running && !still ? true : data.running;
    },
  };
}
