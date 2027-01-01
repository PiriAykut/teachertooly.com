// Parts the 3D apparatus of photoelectric and galvanic have in common.
export function parts(THREE, parent) {
  const metal = (color, roughness = 0.3) => new THREE.MeshStandardMaterial({ color, metalness: 1, roughness, envMapIntensity: 1.5 });
  const plain = (color, roughness = 0.5) => new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat: 0.5, clearcoatRoughness: 0.35 });
  const glass = (opacity = 0.17) => new THREE.MeshPhysicalMaterial({ color: "#d5eaf4", transparent: true, opacity, roughness: 0.04, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
  const put = (geometry, material, at = [0, 0, 0], to = parent) => { const mesh = new THREE.Mesh(geometry, material); mesh.position.set(...at); to.add(mesh); return mesh; };
  const way = (...points) => new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, "catmullrom", 0.15);
  const wire = (curve, material, r = 0.035) => put(new THREE.TubeGeometry(curve, 90, r, 12), material);
  const round = (w, h, d, r = 0.08) => {
    const shape = new THREE.Shape(), [x, y] = [w / 2 - r, h / 2 - r];
    shape.absarc(x, y, r, 0, Math.PI / 2); shape.absarc(-x, y, r, Math.PI / 2, Math.PI); shape.absarc(-x, -y, r, Math.PI, Math.PI * 1.5); shape.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2);
    return new THREE.ExtrudeGeometry(shape, { depth: d - 0.06, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 4, curveSegments: 12 }).translate(0, 0, -d / 2 + 0.03);
  };
  // A measuring instrument with a lit display: write(number, unit).
  const meter = (at, w = 1.5, h = 0.86, color = "#33404f") => {
    const body = put(round(w, h, 0.42), plain(color, 0.45), at);
    const sheet = document.createElement("canvas");
    sheet.width = 512; sheet.height = Math.round((512 * h) / w);
    const map = new THREE.CanvasTexture(sheet);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    put(new THREE.PlaneGeometry(w * 0.92, h * 0.9), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false }), [0, 0, 0.215], body);
    const write = (text, name) => {
      const pen = sheet.getContext("2d"), [W, H] = [sheet.width, sheet.height];
      pen.clearRect(0, 0, W, H);
      pen.fillStyle = "#dcf5e3"; pen.beginPath(); pen.roundRect(16, 14, W - 32, H * 0.62, 24); pen.fill();
      pen.textAlign = "center"; pen.fillStyle = "#14532d"; pen.font = `700 ${Math.round(H * 0.44)}px system-ui, sans-serif`; pen.fillText(text, W / 2, H * 0.53);
      pen.fillStyle = "#e2e8f0"; pen.font = `500 ${Math.round(H * 0.17)}px system-ui, sans-serif`; pen.fillText(name, W / 2, H * 0.9);
      map.needsUpdate = true;
    };
    return { body, write };
  };
  const many = (count, r, material) => { const set = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 20, 14), material, count); set.frustumCulled = false; set.count = 0; parent.add(set); return set; };
  const spot = new THREE.Object3D();
  // places: [x, y, z, size]
  const lay = (set, places) => {
    set.count = places.length;
    places.forEach(([x, y, z, size = 1], n) => { spot.position.set(x, y, z); spot.scale.setScalar(size); spot.updateMatrix(); set.setMatrixAt(n, spot.matrix); });
    set.instanceMatrix.needsUpdate = true;
  };
  return { metal, plain, glass, put, way, wire, round, meter, many, lay };
}
