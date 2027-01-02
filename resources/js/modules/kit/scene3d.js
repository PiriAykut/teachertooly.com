import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { eachFrame } from "./pace";

// A 3D picture: camera, light, turning by hand, choosing by a tap and names with lines to their
// places. Loaded only by tools that show one (./Scene.jsx).

export { THREE };
const tidy = (v) => Math.round(v * 1000) / 1000;

// `home`: { at: [x, y, z] looked at, far: distance, turn, tilt, box: [low, high] } in the scene's units
// and radians; `box` is how far the picture can be moved by hand. Close up a drag moves it, from
// further away it turns it; hand(true | false) decides instead. `roam` false: it only turns.
export function openScene(host, { home, roam = true, onHand, onLevel, onView, onPick, onDrag }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0, 0);
  host.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, home.far / 50, home.far * 20);
  const light = new THREE.PMREMGenerator(renderer);
  const room = light.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = room.texture;
  scene.environmentIntensity = 0.55;
  light.dispose();
  const key = new THREE.DirectionalLight(0xffffff, 2.1);
  const fill = new THREE.DirectionalLight(0xdbeafe, 0.5);
  camera.add(key, fill);
  key.position.set(-0.8, 1.1, 0.6);
  fill.position.set(1, -0.3, 0.4);
  scene.add(camera);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.12;
  controls.zoomSpeed = 0.8;
  controls.enablePan = roam;
  controls.zoomToCursor = roam;

  let base = home;
  const limits = () => { controls.minDistance = base.far * 0.18; controls.maxDistance = base.far * 2.2; };
  const spot = (view) => {
    const [turn, tilt, near, x, y, z] = view ?? [base.turn ?? 0, base.tilt ?? 0, 1, ...base.at];
    return { turn, tilt, far: near * base.far * narrow(), at: new THREE.Vector3(x, y, z) };
  };
  // A tall thin window needs the camera further away to hold the same width.
  const narrow = () => Math.max(1, (base.wide ?? 0) / Math.max(0.2, camera.aspect));
  const now = () => {
    const from = camera.position.clone().sub(controls.target);
    const far = from.length();
    return { turn: Math.atan2(from.x, from.z), tilt: Math.asin(from.y / far), far, at: controls.target.clone() };
  };
  const stand = ({ turn, tilt, far, at }) => {
    controls.target.copy(at);
    camera.position.set(Math.sin(turn) * Math.cos(tilt), Math.sin(tilt), Math.cos(turn) * Math.cos(tilt)).multiplyScalar(far).add(at);
    camera.lookAt(at);
  };
  let flight = null;
  let spin = false;
  let dirty = true;
  // A picture that stands still is not looked at on every frame: after a while without anything
  // new it sleeps, and only a model with a life of its own is asked a few times a second.
  let stop = null;
  let nap = 0;
  let quiet = 0;
  let closed = false;
  // Nothing is drawn before the card is ready: an early picture would wait for it, and the page too.
  let open = false;
  const wake = () => {
    quiet = 0;
    if (stop || closed) return;
    clearTimeout(nap);
    before = performance.now();
    stop = eachFrame(draw);
  };
  const sleep = () => {
    stop?.();
    stop = null;
    clearTimeout(nap);
    if (tick) nap = setTimeout(() => { if (draw(performance.now())) wake(); else if (!stop) sleep(); }, 150);
  };
  const stir = () => { dirty = true; wake(); };
  let last = null;
  const read = () => { const at = now(); return [tidy(at.turn), tidy(at.tilt), tidy(at.far / base.far / narrow()), tidy(at.at.x), tidy(at.at.y), tidy(at.at.z)]; };
  let asked = null;
  let moving = null;
  const settle = () => {
    const at = flight?.to ?? now();
    onLevel?.(Math.max(0.1, base.far * narrow() / at.far));
    const next = roam && (asked ?? (at.far / base.far / narrow() < 0.85 || at.at.distanceTo(new THREE.Vector3(...base.at)) > base.far * 0.08));
    if (next === moving) return;
    moving = next;
    controls.mouseButtons = { LEFT: moving ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: moving || !roam ? THREE.MOUSE.ROTATE : THREE.MOUSE.PAN };
    controls.touches = { ONE: moving ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE, TWO: moving || !roam ? THREE.TOUCH.DOLLY_ROTATE : THREE.TOUCH.DOLLY_PAN };
    // Turning: a finger up or down scrolls the page. Moving: the finger has the picture in every way.
    renderer.domElement.style.touchAction = moving ? "none" : "pan-y";
    onHand?.(moving);
  };
  // The picture cannot be lost out of sight.
  const keep = () => {
    const reach = base.far * 0.6, off = controls.target.clone();
    off.clamp(base.box ? new THREE.Vector3(...base.box[0]) : new THREE.Vector3(...base.at).subScalar(reach), base.box ? new THREE.Vector3(...base.box[1]) : new THREE.Vector3(...base.at).addScalar(reach)).sub(controls.target);
    if (off.lengthSq() < 1e-12) return;
    controls.target.add(off);
    camera.position.add(off);
  };
  // What is left of the hand's swing must not go on after a flight.
  const halt = () => { controls.enableDamping = false; controls.update(); controls.enableDamping = true; };
  // While the hand moves the others are told a few times a second; what comes back of that is old.
  let telling = 0;
  let echoes = [];
  const tellNow = (least = 150) => {
    const time = performance.now();
    if (!onView || time - telling < least) return;
    telling = time;
    last = read();
    echoes = [...echoes.filter((one) => time - one.time < 1500), { time, text: String(last) }];
    onView(last);
  };
  const show = (view, quick = false) => {
    if (view && !quick && echoes.some((one) => one.text === String(view) && performance.now() - one.time < 1500)) return;
    if (view && last && view.every((v, n) => Math.abs(v - last[n]) < 0.002)) return;
    last = view;
    const to = spot(view);
    if (quick) { flight = null; stand(to); settle(); stir(); return; }
    halt();
    const from = now();
    // The short way round.
    from.turn += Math.round((to.turn - from.turn) / 2 / Math.PI) * 2 * Math.PI;
    flight = { from, to, t: 0 };
    wake();
    settle();
  };
  let byHand = false;
  controls.addEventListener("start", () => { flight = null; byHand = true; });
  controls.addEventListener("change", () => { stir(); if (byHand) tellNow(); });
  controls.addEventListener("end", () => { byHand = false; settle(); tellNow(0); });
  const nudge = (near) => { halt(); const at = flight?.to ?? now(); const far = Math.min(controls.maxDistance, Math.max(controls.minDistance, at.far * near)); flight = { from: now(), to: { ...at, far }, t: 0, tell: true }; wake(); settle(); };

  // A step from elsewhere, such as a phone: { dx, dy } in heights of the picture, { by } times closer.
  let later = null;
  const move = (from, { dx, dy, by, turn }) => {
    flight = null;
    halt();
    const far = Math.min(controls.maxDistance, Math.max(controls.minDistance, from.far / by)), at = from.at.clone();
    if (turn || !roam) { stand({ turn: from.turn - dx * Math.PI, tilt: Math.min(1.5, Math.max(-1.5, from.tilt + dy * Math.PI)), far, at }); } else {
      const high = 2 * far * Math.tan(camera.fov * Math.PI / 360), { turn: a, tilt: b } = from;
      at.x += -dx * high * Math.cos(a) - dy * high * Math.sin(a) * Math.sin(b);
      at.y += dy * high * Math.cos(b);
      at.z += dx * high * Math.sin(a) - dy * high * Math.cos(a) * Math.sin(b);
      stand({ ...from, far, at });
      keep();
    }
    settle();
    stir();
    tellNow();
    clearTimeout(later);
    later = setTimeout(() => tellNow(0), 200);
  };

  // --- Names -------------------------------------------------------------
  const layer = document.createElement("div");
  layer.className = "kit-names";
  const lines = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  layer.append(lines);
  host.append(layer);
  let names = [];
  let floor = 0;
  const setNames = (list) => {
    const was = new Map(names.map((one) => [one.id, one]));
    names = list.map(({ id, text, at, strong, face }) => {
      const old = was.get(id);
      was.delete(id);
      const one = old ?? { id, node: document.createElement("button"), line: document.createElementNS("http://www.w3.org/2000/svg", "path"), dot: document.createElementNS("http://www.w3.org/2000/svg", "circle"), side: 0 };
      if (!old) {
        one.node.type = "button";
        one.node.tabIndex = -1;
        one.node.addEventListener("click", () => onPick?.(id));
        one.dot.setAttribute("r", "3");
        lines.append(one.line, one.dot);
        layer.append(one.node);
      }
      one.node.textContent = text;
      one.node.toggleAttribute("data-strong", Boolean(strong));
      one.line.toggleAttribute("data-strong", Boolean(strong));
      one.at = new THREE.Vector3(...at);
      one.strong = strong;
      one.face = face ?? 0;
      return one;
    });
    for (const old of was.values()) { old.node.remove(); old.line.remove(); old.dot.remove(); }
    stir();
  };
  const point = new THREE.Vector3();
  const placeNames = () => {
    const { clientWidth: w, clientHeight: h } = host;
    const ahead = Math.cos(now().turn);
    for (const one of names) {
      point.copy(one.at).project(camera);
      one.x = (point.x + 1) * w / 2;
      one.y = (1 - point.y) * h / 2;
      one.seen = point.z < 1 && one.x > 0 && one.x < w && one.y > 4 && one.y < h - 4 && (one.strong || one.face * ahead > -0.25);
      // A name changes sides only when its place is clearly on the other side.
      const off = one.x - w / 2;
      if (!one.side || Math.abs(off) > w * 0.05) one.side = off < 0 ? -1 : 1;
    }
    // Little room: only the chosen part is named, the others keep their dots.
    const few = w < 420 && names.length > 4 && names.some((one) => one.strong);
    for (const one of names) one.brief = few && !one.strong;
    const seen = names.filter((one) => one.seen && !one.brief);
    for (const side of [-1, 1]) {
      const here = seen.filter((one) => one.side === side), other = seen.filter((one) => one.side !== side);
      // One crowded side gives those nearest to the middle away.
      here.sort((a, b) => Math.abs(a.x - w / 2) - Math.abs(b.x - w / 2));
      while (here.length - other.length > 2) { const one = here.shift(); one.place = -side; other.push(one); }
      for (const one of here) one.place = side;
    }
    for (const side of [-1, 1]) {
      const here = seen.filter((one) => one.place === side).sort((a, b) => a.y - b.y);
      const room = Math.min(30, (h - 68 - floor) / Math.max(1, here.length));
      let y = 0;
      here.forEach((one, n) => { y = Math.max(y + (n ? room : 0), Math.min(h - 58 - floor - (here.length - 1 - n) * room, Math.max(14, one.y))); one.row = y; });
      for (const one of here) {
        one.node.style.transform = `translateY(${one.row}px) translateY(-50%)`;
        one.node.style[side < 0 ? "left" : "right"] = "8px";
        one.node.style[side < 0 ? "right" : "left"] = "auto";
        const edge = side < 0 ? one.node.offsetWidth + 12 : w - one.node.offsetWidth - 12;
        one.line.setAttribute("d", `M${edge} ${one.row}L${edge - side * 10} ${one.row}L${one.x} ${one.y}`);
        one.dot.setAttribute("cx", one.x);
        one.dot.setAttribute("cy", one.y);
      }
    }
    for (const one of names) {
      if (one.brief) { one.dot.setAttribute("cx", one.x); one.dot.setAttribute("cy", one.y); }
      for (const part of [one.node, one.line]) part.style.display = one.seen && !one.brief ? "" : "none";
      one.dot.style.display = one.seen ? "" : "none";
    }
  };

  // --- Choosing ------------------------------------------------------------
  const ray = new THREE.Raycaster();
  const at = new THREE.Vector2();
  // What can be chosen carries userData.id, itself or one of its parents.
  const under = (event) => {
    const box = renderer.domElement.getBoundingClientRect();
    at.set((event.clientX - box.left) / box.width * 2 - 1, 1 - (event.clientY - box.top) / box.height * 2);
    ray.setFromCamera(at, camera);
    const solid = [];
    scene.traverseVisible((thing) => { if (thing.isMesh && !thing.userData.through) solid.push(thing); });
    for (let hit = ray.intersectObjects(solid, false)[0]?.object; hit; hit = hit.parent) if (hit.userData.id) return hit.userData.id;
    return null;
  };
  let pressed = null;
  // Things with userData.drag are moved by hand: onDrag(name, point) gives the place under the
  // finger, in the plane through the thing that faces us.
  let held = null;
  const plane = new THREE.Plane();
  const aim = (event) => { const box = renderer.domElement.getBoundingClientRect(); at.set((event.clientX - box.left) / box.width * 2 - 1, 1 - (event.clientY - box.top) / box.height * 2); ray.setFromCamera(at, camera); };
  const dragged = (event) => {
    aim(event);
    const things = [];
    scene.traverseVisible((thing) => { if (thing.userData.drag) things.push(thing); });
    const hit = ray.intersectObjects(things, true)[0];
    if (!hit) return null;
    let thing = hit.object;
    while (!thing.userData.drag) thing = thing.parent;
    return { name: thing.userData.drag, point: hit.point };
  };
  const grab = (event) => {
    if (!onDrag || !event.isPrimary || event.button !== 0) return;
    const found = dragged(event);
    if (!found) return;
    event.stopImmediatePropagation();
    event.preventDefault();
    held = found.name;
    plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize(), found.point);
    renderer.domElement.setPointerCapture(event.pointerId);
    onDrag(held, found.point, "down");
  };
  const drags = (event) => {
    if (!held) {
      if (onDrag && event.pointerType === "mouse" && !event.buttons) renderer.domElement.style.cursor = dragged(event) ? "ns-resize" : "";
      return;
    }
    aim(event);
    const point = ray.ray.intersectPlane(plane, new THREE.Vector3());
    if (point) onDrag(held, point, "move");
  };
  const drop = () => { held = null; };
  // A second finger zooms; it must not scroll the page although one finger may.
  const pair = (event) => { if (event.touches.length > 1 && event.cancelable) event.preventDefault(); };
  for (const kind of ["touchstart", "touchmove"]) renderer.domElement.addEventListener(kind, pair, { passive: false });
  const calm = (event) => { if (onDrag && event.touches.length === 1) { const touch = event.touches[0]; if (dragged(touch)) event.preventDefault(); } };
  host.addEventListener("pointerdown", grab, true);
  renderer.domElement.addEventListener("pointermove", drags);
  for (const end of ["pointerup", "pointercancel"]) renderer.domElement.addEventListener(end, drop);
  renderer.domElement.addEventListener("touchstart", calm, { passive: false });
  const down = (event) => { pressed = event.isPrimary ? [event.clientX, event.clientY] : null; };
  const up = (event) => {
    if (!pressed || Math.hypot(event.clientX - pressed[0], event.clientY - pressed[1]) > 6) return;
    pressed = null;
    const id = onPick && under(event);
    if (id) onPick(id);
  };
  renderer.domElement.addEventListener("pointerdown", down);
  renderer.domElement.addEventListener("pointerup", up);

  // --- Drawing ---------------------------------------------------------------
  let tick = null;
  let before = performance.now();
  const size = () => {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    const first = !renderer.domElement.style.width;
    const view = first ? null : read();
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (view) stand(spot(view));
    stir();
  };
  const draw = (time) => {
    const dt = Math.min(0.1, Math.max(0, time - before) / 1000);
    before = time;
    if (!open) return false;
    if (flight) {
      flight.t = Math.min(1, flight.t + dt / 0.6);
      const u = 1 - (1 - flight.t) ** 3, { from, to, tell } = flight;
      const mix = (a, b) => a + (b - a) * u;
      stand({ turn: mix(from.turn, to.turn), tilt: mix(from.tilt, to.tilt), far: mix(from.far, to.far), at: from.at.clone().lerp(to.at, u) });
      dirty = true;
      if (flight.t === 1) { flight = null; if (tell) { last = read(); onView?.(last); } }
    } else {
      controls.autoRotate = spin;
      // Close up, the same movement of the hand turns less.
      controls.rotateSpeed = Math.min(1, Math.max(0.2, controls.getDistance() / base.far / narrow()));
      if (controls.update(dt)) dirty = true;
      if (roam) keep();
    }
    if (tick?.(dt)) dirty = true;
    if (!dirty) {
      quiet += 1;
      if (stop && quiet > 30 && !flight && !spin) sleep();
      return false;
    }
    quiet = 0;
    dirty = false;
    renderer.render(scene, camera);
    placeNames();
    return true;
  };
  const watch = new ResizeObserver(size);
  watch.observe(host);
  size();
  limits();
  stand(spot(null));
  settle();
  wake();
  const lost = (event) => event.preventDefault();
  const back = stir;
  renderer.domElement.addEventListener("webglcontextlost", lost);
  renderer.domElement.addEventListener("webglcontextrestored", back);

  return {
    scene, camera, renderer, show, nudge, setNames,
    redraw: stir,
    // The card gets everything ready before the first picture, so that nothing stands still.
    ready: (thing = scene) => renderer.compileAsync(thing, camera, scene).finally(() => { open = true; stir(); }),
    from: () => flight?.to ?? now(),
    move,
    hand: (on) => { asked = on; settle(); },
    setFloor: (next) => { floor = next; stir(); },
    onFrame: (run) => { tick = run; wake(); },
    spin: (on) => { spin = on; stir(); },
    setHome: (next) => { base = next; limits(); last = undefined; },
    close() {
      closed = true;
      stop?.();
      clearTimeout(nap);
      clearTimeout(later);
      host.removeEventListener("pointerdown", grab, true);
      watch.disconnect();
      controls.dispose();
      scene.traverse((thing) => { thing.geometry?.dispose(); [thing.material].flat().forEach((one) => one?.dispose?.()); });
      room.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
      layer.remove();
    },
  };
}
