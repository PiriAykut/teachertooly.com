// What an eruption is like, from how runny the magma is and how much gas it holds (both 1 … 10).
export const END = 27; // seconds: pressure builds up to 3, the eruption lasts to 22, then it dies down
export const examples = { kilauea: [3, 9], etna: [7, 8], stromboli: [6, 5], helens: [3, 2], vesuvius: [9, 2] };

// Gas escapes easily from runny magma; in thick magma it stays and builds up pressure.
export const pressure = (gas, flow) => (gas * (11 - flow)) / 10;
export function kindOf(gas, flow) {
  if (flow <= 3 && gas <= 4) return "dome";
  if (pressure(gas, flow) >= 4) return "plinian";
  if (flow >= 7) return gas >= 5 ? "fountain" : "flow";
  return gas >= 4 ? "strombolian" : "flow";
}
// Rough values: % silica, °C and km of ash above the crater.
export const silica = (flow) => Math.round(48 + (10 - flow) * 2.7);
export const heat = (flow) => 700 + flow * 50;
export function ashKm(gas, flow) {
  const kind = kindOf(gas, flow);
  return kind === "plinian" ? Math.round(pressure(gas, flow) * 3.3) : kind === "strombolian" ? 1 + Math.round(gas / 4) : kind === "flow" ? 0 : 0.5;
}
