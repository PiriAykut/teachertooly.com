// The web calculator's rules (pages/Calculator.jsx), so the phone's keys write the same sum.
export type Calc = { tokens: string[]; answer: number | null; error: boolean };

const isOp = (token: string | undefined) => token === "+" || token === "-" || token === "*" || token === "/";
export const isNumber = (token: string | undefined): token is string => token !== undefined && /^[\d.]+$/.test(token);

export function evaluate(tokens: string[]): number | null {
  let at = 0;
  const factor = (): number | null => {
    const token = tokens[at++];
    if (token === "-") {
      const value = factor();
      return value === null ? null : -value;
    }
    if (token === "(") {
      const value = sum();
      if (tokens[at] === ")") at += 1;
      return value;
    }
    if (token === undefined || isOp(token) || token === ")") return null;
    const value = Number(token);
    return Number.isFinite(value) ? value : null;
  };
  const product = (): number | null => {
    let value = factor();
    while (value !== null && (tokens[at] === "*" || tokens[at] === "/")) {
      const op = tokens[at++];
      const right = factor();
      if (right === null || (op === "/" && right === 0)) return null;
      value = op === "*" ? value * right : value / right;
    }
    return value;
  };
  const sum = (): number | null => {
    let value = product();
    while (value !== null && (tokens[at] === "+" || tokens[at] === "-")) {
      const op = tokens[at++];
      const right = product();
      if (right === null) return null;
      value = op === "+" ? value + right : value - right;
    }
    return value;
  };
  const value = sum();
  return value === null || at < tokens.length ? null : Number(value.toPrecision(12));
}

export const depth = (tokens: string[]) => tokens.filter((t) => t === "(").length - tokens.filter((t) => t === ")").length;
export const whole = (tokens: string[]) => evaluate([...tokens, ...Array(Math.max(0, depth(tokens))).fill(")")]);

export function press({ tokens, answer }: Calc, key: string): Calc {
  const same = { tokens, answer, error: false };
  if (key === "clear") return { tokens: [], answer: null, error: false };
  if (key === "back") {
    if (answer !== null) return { ...same, answer: null };
    const end = tokens[tokens.length - 1];
    const rest = tokens.slice(0, -1);
    return { ...same, tokens: isNumber(end) && end.length > 1 ? [...rest, end.slice(0, -1)] : rest };
  }
  if (key === "=") {
    if (!tokens.length) return same;
    const result = whole(tokens);
    return result === null ? { ...same, error: true } : { ...same, answer: result };
  }
  // Carry on from an answer: an operator uses it, anything else starts afresh.
  const list = answer === null ? tokens : isOp(key) ? [String(answer)] : [];
  const end: string | undefined = list[list.length - 1];
  const before: string | undefined = list[list.length - 2];
  const head = list.slice(0, -1);
  let next = list;
  if (/\d/.test(key)) {
    if (isNumber(end)) next = [...head, end === "0" ? key : end + key];
    else next = end === ")" ? [...list, "*", key] : [...list, key];
  } else if (key === ".") {
    if (isNumber(end)) next = end.includes(".") ? list : [...head, `${end}.`];
    else next = end === ")" ? [...list, "*", "0."] : [...list, "0."];
  } else if (isOp(key)) {
    // A minus may start a number; any other operator needs something before it.
    if (key === "-" && (end === undefined || end === "(" || (isOp(end) && end !== "-"))) next = [...list, "-"];
    else if (isOp(end)) next = list.length > 1 && !isOp(before) && before !== "(" ? [...head, key] : list;
    else if (end !== undefined && end !== "(") next = [...list, key];
  } else if (key === "(") {
    next = isNumber(end) || end === ")" ? [...list, "*", "("] : [...list, "("];
  } else if (key === ")") {
    next = depth(list) > 0 && (isNumber(end) || end === ")") ? [...list, ")"] : list;
  }
  return { tokens: next, answer: null, error: false };
}
