import { faces } from "./earthFaces.js";
import { surface } from "./spaceMaps.js";

// Draws one picture of a planet: { id } in, { id, map } out.
self.onmessage = ({ data: { id } }) => {
  const map = faces[id] ? faces[id]() : surface(id);
  self.postMessage({ id, map }, [map.data.buffer]);
};
