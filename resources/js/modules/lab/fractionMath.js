// The sums behind the fractions tool; a fraction is [top, bottom].
export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a) || 1);
export const simple = ([n, d]) => [n / gcd(n, d), d / gcd(n, d)];
export const sum = ([n, d], [m, e], sign = 1) => {
  const bottom = (d * e) / gcd(d, e);
  return [(n * bottom) / d + sign * ((m * bottom) / e), bottom];
};

// What the sign in between makes of two fractions, not simplified; null: there is no answer.
export const result = (mode, a, b) => {
  if (mode === "add") return sum(a, b);
  if (mode === "subtract") return sum(a, b, -1);
  if (mode === "multiply") return [a[0] * b[0], a[1] * b[1]];
  if (mode === "divide") return b[0] ? [a[0] * b[1], a[1] * b[0]] : null;
  return null;
};
export const SIGNS = { add: "+", subtract: "−", multiply: "×", divide: "÷" };
// The way to the answer: [name of the step, what is written]. Ends with the simplified fraction.
export const stepsOf = (mode, a, b) => {
  const raw = result(mode, a, b);
  if (!raw) return [];
  const text = ([n, d]) => `${n < 0 ? "−" : ""}${Math.abs(n)}/${d}`;
  const end = simple(raw);
  const steps = [];
  if (mode === "add" || mode === "subtract") {
    const [x, y] = [a, b].map(([n, d]) => (n * raw[1]) / d);
    if (a[1] !== b[1]) steps.push(["sameBottom", `${text(a)} = ${x}/${raw[1]},  ${text(b)} = ${y}/${raw[1]}`]);
    steps.push(["tops", `(${x} ${SIGNS[mode]} ${y})/${raw[1]} = ${text(raw)}`]);
  } else {
    const other = mode === "divide" ? [b[1], b[0]] : b;
    if (mode === "divide") steps.push(["flip", `${text(a)} ÷ ${text(b)} = ${text(a)} × ${text(other)}`]);
    steps.push(["across", `(${a[0]} × ${other[0]})/(${a[1]} × ${other[1]}) = ${text(raw)}`]);
  }
  if (end[1] !== raw[1]) steps.push(["simpler", `${text(raw)} = ${end[1] === 1 ? text(end).slice(0, -2) : text(end)}`]);
  return steps;
};
