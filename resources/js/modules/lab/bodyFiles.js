// The files of the human body (public/models), each fetched once. Small on purpose: a tool asks for its
// file at once, while the 3D code is still on its way.
const kept = new Map();
export function bodyFile(name) {
  if (!kept.has(name)) {
    kept.set(name, fetch(`/models/body-${name}.glb`).then((answer) => {
      if (!answer.ok) throw new Error(`body-${name}: ${answer.status}`);
      return answer.arrayBuffer();
    }).catch((error) => { kept.delete(name); throw error; }));
  }
  return kept.get(name);
}
