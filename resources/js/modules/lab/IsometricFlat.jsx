/* eslint-disable react/prop-types */
import { Spot } from "./scienceParts";
import { Fit } from "./newmathParts";
import { at, faces, idOf, SIDE } from "./isometric.logic";

// The same building on dotted isometric paper: what is drawn in the exercise book, and what devices
// without 3D see. Seen from the front right, above.
const U = 40;
const C = Math.cos(Math.PI / 6) * U, S = U / 2;
const spot = (x, y, z) => [290 + (x - z) * C, 312 + (x + z - SIDE) * S - y * U];
const SHAPES = {
  top: (x, y, z) => [[x, y + 1, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]], floor: (x, y, z) => [[x, 0, z], [x + 1, 0, z], [x + 1, 0, z + 1], [x, 0, z + 1]],
  front: (x, y, z) => [[x, y, z + 1], [x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]], right: (x, y, z) => [[x + 1, y, z], [x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x + 1, y + 1, z]],
};
const INKS = { paint: { top: "#fbd36b", front: "#6ea8ef", right: "#ef8a80" }, plain: { top: "#f8fafc", front: "#dbe4ee", right: "#b9c7d6" } };
const wide = 580, high = 440;
export default function IsometricFlat({ h, paint, label, names, onTap }) {
  const inks = INKS[paint ? "paint" : "plain"];
  const list = faces(h).filter(({ face }) => SHAPES[face]);
  // Far ones first.
  const order = (f) => (f.face === "floor" ? -100 : 0) + f.x + f.z + f.y;
  list.sort((a, b) => order(a) - order(b));
  return (
    <Fit width={wide} height={high} label={label} style={{ maxHeight: "60dvh" }}>
      <defs><pattern id="iso-dots" width={2 * C} height={U} patternUnits="userSpaceOnUse" x={290 - C} y={312 - 2.5 * U - S / 2}>{[[C, S / 2 + 0], [0, S + S / 2], [2 * C, S + S / 2]].map(([x, y], n) => <circle key={n} cx={x} cy={y} r="1.9" fill="#a8b6c6" />)}</pattern></defs>
      <rect width={wide} height={high} fill="#fffefa" /><rect width={wide} height={high} fill="url(#iso-dots)" />
      {list.map((f) => {
        const points = SHAPES[f.face](f.x, f.y, f.z).map(([x, y, z]) => spot(x, y, z).map((v) => v.toFixed(1)).join(",")).join(" ");
        const floor = f.face === "floor";
        return <Spot key={idOf(f)} label={`${f.x + 1}, ${at(h, f.x, f.z)}, ${f.z + 1}`} onPress={onTap ? () => onTap(idOf(f)) : null}><polygon points={points} fill={floor ? "#fff" : inks[f.face]} fillOpacity={floor ? 0.01 : 1} stroke={floor ? "#cbd5e1" : "#1e293b"} strokeWidth={floor ? 1 : 2} strokeLinejoin="round" /></Spot>;
      })}
      <g className="lab-sc-t" style={{ fontSize: 16, fontWeight: 700 }} textAnchor="middle"><text x={spot(2.5, 0, 6)[0] - 14} y={spot(2.5, 0, 6)[1] + 12} style={{ fill: "#1d5fb8" }}>{names.front}</text><text x={spot(6, 0, 2.5)[0] + 14} y={spot(6, 0, 2.5)[1] + 12} style={{ fill: "#b93a30" }}>{names.right}</text></g>
    </Fit>
  );
}
