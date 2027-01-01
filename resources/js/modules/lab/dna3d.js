import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { living, swarm } from "./biology3d";
import { between, ease } from "./biology.logic";
import { amino, antiOf, codonsOf, messenger, partner, protein } from "./dna.logic";
import { colorOf } from "./dnaParts";

// DNA as the double helix it is: 10.5 pairs to a turn, a wide and a narrow groove. It is unzipped and
// copied, written into mRNA, and the mRNA is read by a ribosome.
const STEP = 0.42, WIDE = 1, TURN = 2 * Math.PI / 10.5, GROOVE = 2.5; // the angle between the two strands
const paints = { A: "#2fa873", T: "#e5525f", U: "#9474ee", G: "#f2b31f", C: "#3f8fea" };

export default async function dna(stage, THREE) {
  const { scene } = stage;
  const root = new THREE.Group();
  scene.add(root);
  const V = (...a) => new THREE.Vector3(...a);
  const wet = (more) => new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.3, ...more });
  const link = swarm(THREE, root, new THREE.CylinderGeometry(1, 1, 1, 14).rotateX(Math.PI / 2), wet(), 900);
  const ball = swarm(THREE, root, new THREE.SphereGeometry(1, 22, 16), wet(), 500);
  const slab = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 3, 0.22).translate(0, 0.5, 0), wet({ roughness: 0.38 }), 120), ring = new THREE.InstancedMesh(new THREE.TorusGeometry(0.27, 0.03, 12, 40), wet({ color: "#111827" }), 20);
  for (const set of [slab, ring]) { set.frustumCulled = false; set.userData.through = true; root.add(set); }
  slab.setColorAt(0, new THREE.Color());
  // Letters, and names of amino acids, always towards us.
  const maps = new Map();
  const sign = (text) => {
    if (!maps.has(text)) {
      const sheet = document.createElement("canvas"), one = text.length === 1;
      sheet.width = 128; sheet.height = 128;
      const pen = sheet.getContext("2d");
      pen.font = `800 ${one ? 92 : 50}px system-ui, sans-serif`; pen.textAlign = "center"; pen.textBaseline = "middle"; pen.lineJoin = "round";
      pen.lineWidth = one ? 16 : 10; pen.strokeStyle = "rgba(15,23,42,.62)"; pen.fillStyle = "#fff";
      pen.strokeText(text, 64, 70); pen.fillText(text, 64, 70);
      const map = new THREE.CanvasTexture(sheet);
      map.colorSpace = THREE.SRGBColorSpace;
      maps.set(text, new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false }));
    }
    return maps.get(text);
  };
  const signs = Array.from({ length: 110 }, () => { const one = new THREE.Sprite(); one.visible = false; one.renderOrder = 6; root.add(one); return one; });
  // What a finger finds: the bases that can be changed.
  const touch = Array.from({ length: 18 }, (_, n) => { const one = new THREE.Mesh(new THREE.BoxGeometry(STEP, 1, 0.5), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); one.userData.id = `b${n}`; root.add(one); return one; });
  // Enzymes: soft, glassy lumps of protein.
  const lump = (size, colour, opacity, seed) => {
    const shape = new THREE.IcosahedronGeometry(1, 24), at = shape.attributes.position, p = V();
    for (let n = 0; n < at.count; n++) { p.fromBufferAttribute(at, n); const k = 1 + 0.07 * Math.sin(p.x * 5 + seed) * Math.cos(p.y * 4 - seed) + 0.06 * Math.sin(p.z * 6 + p.y * 3 + seed * 2) + 0.03 * Math.sin(p.x * 11 + p.z * 9); at.setXYZ(n, p.x * k * size[0], p.y * k * size[1], p.z * k * size[2]); }
    shape.deleteAttribute("normal");
    shape.deleteAttribute("uv");
    shape.computeVertexNormals();
    const one = new THREE.Mesh(shape, living(THREE, { color: colour, transparent: true, opacity, grain: 4, strength: 0.25, depthWrite: false, roughness: 0.3, clearcoat: 0.8 }));
    one.renderOrder = 5;
    one.userData.through = true;
    root.add(one);
    return one;
  };
  const helicase = lump([0.42, 0.62, 0.62], "#e0529c", 0.62, 1), polymerase = lump([2.15, 1.55, 1.35], "#ef7fb8", 0.3, 2), large = lump([2.0, 1.35, 1.15], "#e9b46a", 0.34, 3), small = lump([1.75, 0.62, 1.0], "#d98f3c", 0.62, 4);

  const X = (n) => (n - 8.5) * STEP, way = V(), basis = new THREE.Matrix4(), ex = V(1, 0, 0), ey = V(), ez = V(), size = V(), colour = new THREE.Color();
  let slabs = 0, rings = 0, named = 0;
  const write = (text, at, big) => { const one = signs[named++]; if (!one) return; one.material = sign(text); one.position.copy(at); one.scale.setScalar(big); one.visible = true; };
  const rod = (a, b, r, paint) => { way.copy(b).sub(a); const long = way.length(); if (long < 0.001) return; way.divideScalar(long); link.add((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, r, paint, way, long / r); };
  // One building block: sugar and phosphate at `foot`, its base reaching along `inward`.
  const block = (base, foot, inward, { k = 1, rna = false, letter = true } = {}) => {
    if (k < 0.02) return;
    const long = (base === "A" || base === "G" ? 0.86 : 0.68) * WIDE * k;
    ey.copy(inward).normalize();
    ex.set(1, 0, 0).addScaledVector(ey, -ey.x).normalize();
    ez.crossVectors(ex, ey);
    basis.makeBasis(ex, ey, ez).scale(size.set(0.25 * k, long, 0.34 * k)).setPosition(foot.x + ey.x * 0.07, foot.y + ey.y * 0.07, foot.z + ey.z * 0.07);
    slab.setMatrixAt(slabs, basis);
    slab.setColorAt(slabs++, colour.set(paints[base]));
    ball.add(foot.x, foot.y, foot.z, 0.135 * k, rna ? "#7c3aed" : "#5f7896");
    if (letter) write(base, foot.clone().addScaledVector(ey, 0.07 + long * 0.52).add(lift), 0.36 * k);
  };
  const lift = V();
  const spine = (points, paint, r = 0.075) => { const line = new THREE.CatmullRomCurve3(points, false, "centripetal").getPoints(points.length * 4); for (let n = 1; n < line.length; n++) { rod(line[n - 1], line[n], r, paint); ball.add(line[n].x, line[n].y, line[n].z, r, paint); } };
  // Where the strands are: [foot, towards the partner] at angle a of a helix around height y.
  const place = (n, y, a, far = WIDE) => [V(X(n), y + Math.cos(a) * far, Math.sin(a) * far), V(0, -Math.cos(a), -Math.sin(a))];
  const bonds = (n, y, a, base, k = 1) => { const many = base === "A" || base === "T" ? 2 : 3, c = a + GROOVE / 2; for (let m = 0; m < many; m++) { const off = (m - (many - 1) / 2) * 0.11; ball.add(X(n), y + Math.cos(c) * 0.36 - Math.sin(c) * off, Math.sin(c) * 0.36 + Math.cos(c) * off, 0.036 * k, "#f8fafc"); } };
  const angle = (n) => (n - 8.5) * TURN + 0.55;
  const odd = (foot, inward) => { ez.copy(inward).cross(V(1, 0, 0)).normalize(); basis.makeBasis(V(1, 0, 0), inward, ez).setPosition(foot.x + inward.x * 0.42, foot.y + inward.y * 0.42, foot.z + inward.z * 0.42); ring.setMatrixAt(rings++, basis); };
  // Bases meet a little beside the axis: each leans towards the middle of its pair.
  const lean = (a, other) => V(0, Math.cos(other) - Math.cos(a), Math.sin(other) - Math.sin(a)).normalize();
  const finger = (n, foot, inward) => { const one = touch[n]; one.position.copy(foot).addScaledVector(inward, 0.4); one.quaternion.setFromUnitVectors(V(0, 1, 0), inward); };

  let data = null;
  const DNA = "#8fa6c4", DNA2 = "#b9c6d8", NEW = "#f59e6b", RNA = "#a78bfa";
  const lay = () => {
    const at = data.read(), { gene, first, mode } = data, N = gene.length, mrna = messenger(gene);
    for (const set of [link, ball]) set.clear();
    slabs = rings = named = 0;
    lift.copy(stage.camera.position).normalize().multiplyScalar(0.26);
    for (const one of [helicase, polymerase, large, small]) one.visible = false;
    const arrive = (n) => ease(at - n + 1, 0, 0.9);
    if (mode === "copy") {
      const lines = { a: [], b: [], c: [], d: [] };
      [...gene].forEach((base, n) => {
        const gap = ease(at + 1.6 - n) * 1.28, a = angle(n), b = a + GROOVE, k = arrive(n), [top, low] = [gap, -gap];
        const [foot, ] = place(n, top, a), into = lean(a, b), [foot2] = place(n, low, b), into2 = lean(b, a);
        block(base, foot, into); block(partner(base), foot2, into2);
        lines.a.push(foot); lines.b.push(foot2);
        finger(n, foot, into);
        if (base !== first[n]) odd(foot, into);
        if (gap < 0.12) bonds(n, 0, a, base);
        if (k > 0.02) {
          const [near] = place(n, top, b, between(2.1, WIDE, k)), [near2] = place(n, low, a, between(2.1, WIDE, k));
          block(partner(base), near, into2, { k }); block(base, near2, into, { k });
          if (k > 0.95) { lines.c.push(near); lines.d.push(near2); bonds(n, top, a, base); bonds(n, low, a, base); }
        }
      });
      spine(lines.a, DNA); spine(lines.b, DNA2);
      for (const list of [lines.c, lines.d]) if (list.length > 1) spine(list, NEW);
      if (at < N - 1) { helicase.visible = true; helicase.position.set(X(Math.min(N, at + 2.1)), 0, 0); helicase.rotation.x = at * 1.1; }
    }
    if (mode === "write") {
      const lines = { a: [], b: [], r: [] };
      [...gene].forEach((base, n) => {
        const open = at >= N ? 0 : ease(1 - Math.abs(n - at + 1) / 4.4, 0, 0.55), a = angle(n) + Math.PI, b = a + GROOVE;
        // In the bubble the template lies still below, its bases upwards, for the mRNA to be seen.
        const calm = (from, to) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * open;
        const a2 = calm(a, Math.PI), b2 = calm(b, 0), [foot] = place(n, -open * 0.42, a2), [foot2] = place(n, open * 0.95, b2), into = lean(a2, b2), into2 = lean(b2, a2);
        block(base, foot, into); block(partner(base), foot2, into2);
        lines.a.push(foot); lines.b.push(foot2);
        finger(n, foot, into);
        if (base !== first[n]) odd(foot, into);
        if (open < 0.1) bonds(n, 0, a, base);
        const k = arrive(n), away = ease(at >= N ? 9 : at - n, 1.7, 5);
        if (k > 0.02) {
          const near = V(X(n), between(between(1.3, 0.72, k), 2.35 + Math.sin(n * 0.7) * 0.07, away), between(0.1, 0.35, away));
          block(mrna[n], near, V(0, -1, 0), { k, rna: true });
          lines.r.push(near);
        }
      });
      spine(lines.a, DNA); spine(lines.b, DNA2);
      if (lines.r.length > 1) spine(lines.r, RNA);
      if (at < N) { polymerase.visible = true; polymerase.position.set(X(at - 1), 0.15, 0); }
    }
    if (mode === "read") {
      const here = protein(mrna), line = [], read = here.chain.slice(0, Math.floor(at / 3 + 1e-6));
      [...mrna].forEach((base, n) => {
        const foot = V(X(n), -1.5 + Math.sin(n * 0.5) * 0.03, 0), up = V(0, 1, 0);
        block(base, foot, up, { rna: true });
        line.push(foot);
        finger(n, foot, up);
        if (gene[n] !== first[n]) odd(foot, up);
      });
      spine(line, RNA);
      if (at < N) { const x = X(Math.min(N - 3, at) + 1); large.visible = small.visible = true; large.position.set(x, 0.25, -0.1); small.position.set(x, -1.72, -0.1); }
      codonsOf(mrna).forEach((codon, n) => {
        const one = amino(codon), k = ease(at - n * 3 + 1, 0, 1.2), gone = ease(at - n * 3, 4, 6.4);
        if (n > here.chain.length || (one === "stop" && n !== here.chain.length) || k <= 0.02 || gone >= 1) return;
        const x = X(n * 3 + 1) - gone * 1.1, y = between(1.2, 0, k) + gone * 1.3, big = 1 - gone;
        if (one === "stop") { ball.add(x, y - 0.35, 0.15, 0.36 * k, "#dc2626"); write(data.stop, V(x, y - 0.35, 0.15).addScaledVector(lift, 1.8), 0.72 * k); return; }
        // A tRNA: an L of folded RNA. Below its three letters, at its other end the amino acid.
        const at3 = (a, b, c = 0) => V(x + a * big, y + b * big, c * big);
        for (const side of [-1, 1]) spine([at3(side * 0.1, -0.42), at3(side * 0.13, -0.12, side * 0.1), at3(-side * 0.1, 0.16, side * 0.08), at3(side * 0.12, 0.42, -side * 0.08), at3(0.1 + side * 0.07, 0.62, side * 0.06)], "#3fb8a5", 0.07 * big);
        spine([at3(0.1, 0.6), at3(0.36, 0.5, 0.12), at3(0.42, 0.28, 0.1), at3(0.24, 0.2, 0.05)], "#3fb8a5", 0.07 * big); spine([at3(-0.06, 0.6), at3(-0.34, 0.46, 0.1), at3(-0.36, 0.24, 0.1), at3(-0.16, 0.2, 0.04)], "#3fb8a5", 0.07 * big);
        spine([at3(-STEP - 0.12, -0.44), at3(0, -0.4), at3(STEP + 0.12, -0.44)], "#3fb8a5", 0.075 * big);
        [...antiOf(codon)].forEach((base, m) => { const foot = at3((m - 1) * STEP, -0.42); ey.set(0, -1, 0); basis.makeBasis(ex.set(1, 0, 0), ey, ez.set(0, 0, -1)).scale(size.set(0.25 * big, 0.26 * big, 0.34 * big)).setPosition(foot); slab.setMatrixAt(slabs, basis); slab.setColorAt(slabs++, colour.set(paints[base])); write(base, foot.clone().add(V(0, -0.14 * big, 0)).add(lift), 0.3 * big); });
        if (Math.floor(at / 3 + 1e-6) <= n) { ball.add(x + 0.05, y + 0.93, 0, 0.27 * k, colorOf(one)); write(one, V(x + 0.05, y + 0.93, 0).addScaledVector(lift, 1.3), 0.62 * k); rod(at3(0.06, 0.62), at3(0.05, 0.8), 0.045, "#3fb8a5"); }
      });
      // The growing protein.
      const end = Math.min(X(Math.min(at, N) + 0.2), X(17)), beads = read.map((name, n) => { const back = read.length - 1 - n; return V(end - 0.3 - back * 0.5, 1.95 + Math.sin(n * 1.3) * 0.16 + back * 0.03, Math.cos(n * 1.7) * 0.18); });
      beads.forEach((p, n) => { if (n) rod(beads[n - 1], p, 0.055, "#64748b"); ball.add(p.x, p.y, p.z, 0.27, colorOf(read[n])); write(read[n], p.clone().addScaledVector(lift, 1.3), 0.62); });
    }
    link.done(); ball.done();
    slab.count = slabs; ring.count = rings;
    for (const set of [slab, ring]) set.instanceMatrix.needsUpdate = true;
    slab.instanceColor.needsUpdate = true;
    for (let n = named; n < signs.length; n++) signs[n].visible = false;
  };
  const eye = V();
  return {
    update(next) { data = next; for (const one of touch) one.userData.through = !next.free; lay(); },
    frame() {
      if (!data) return false;
      // Letters stay on the side of the bases that we see.
      const turned = eye.distanceToSquared(stage.camera.position) > 0.02;
      if (!data.running && !turned) return false;
      eye.copy(stage.camera.position);
      lay();
      return true;
    },
  };
}
