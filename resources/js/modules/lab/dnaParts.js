// The colours of the amino acids.
const aminoColors = { Met: "#14b8a6", Ala: "#f59e0b", Phe: "#8b5cf6", Glu: "#ef4444", Pro: "#3b82f6" };
export const colorOf = (name) => aminoColors[name] ?? `hsl(${([...name].reduce((sum, one) => sum * 31 + one.charCodeAt(0), 7) % 360)}, 60%, 48%)`;
