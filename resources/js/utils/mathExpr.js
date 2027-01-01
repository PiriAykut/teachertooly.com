// Mathematics as a teacher types it: "(x+1)/2", "x^2 - 4", "sqrt(b^2-4ac)".
// Two uses: a function of x to plot (compile) and a formula to typeset (toMathML).
// Nothing typed is ever run as code.

const FUNCTIONS = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, cot: (x) => 1 / Math.tan(x), sec: (x) => 1 / Math.cos(x), csc: (x) => 1 / Math.sin(x),
  arcsin: Math.asin, arccos: Math.acos, arctan: Math.atan, sqrt: Math.sqrt, abs: Math.abs, log: Math.log10, ln: Math.log, exp: Math.exp,
};
// Other names people write, here and in other countries.
const SAME = { "kök": "sqrt", karekök: "sqrt", "mutlak": "abs", tg: "tan", ctg: "cot", cotan: "cot", cosec: "csc", asin: "arcsin", acos: "arccos", atan: "arctan", sen: "sin", "π": "pi" };
const CONSTANTS = { pi: Math.PI, e: Math.E };
const SYMBOLS = {
  pi: "π", alpha: "α", beta: "β", gamma: "γ", delta: "δ", theta: "θ", lambda: "λ", mu: "μ", sigma: "σ", phi: "φ", omega: "ω",
  Delta: "Δ", Sigma: "Σ", Omega: "Ω", infinity: "∞", inf: "∞", sum: "∑", int: "∫", prod: "∏", degree: "°",
};
const NAMES = new Set([...Object.keys(FUNCTIONS), ...Object.keys(SYMBOLS), "root", "lim"]);
const RELATIONS = { "=": "=", "<": "<", ">": ">", "<=": "≤", ">=": "≥", "!=": "≠", "->": "→", "=>": "⇒", "≈": "≈", "≤": "≤", "≥": "≥", "≠": "≠", "→": "→", "⇒": "⇒", "∈": "∈", ",": ",", ";": ";", ":": ":" };

// "xsinx" is x sin x: names of functions with only `letters` around them. Any other word stays whole.
const inWords = ["arcsin", "arccos", "arctan", "sqrt", "sin", "cos", "tan", "cot", "abs", "log", "exp", "ln", "pi", "π"];
function splitWord(piece, letters) {
  const out = [];
  let named = false;
  for (let at = 0; at < piece.length;) {
    const name = inWords.find((one) => piece.startsWith(one, at));
    if (name) { out.push(SAME[name] ?? name); at += name.length; named = true; } else if (letters.includes(piece[at])) out.push(piece[at++]);
    else return null;
  }
  return named || letters.length > 1 ? out : null;
}
function tokens(text, letters = ["x"]) {
  const out = [];
  const rest = text.replace(/[−–]/g, "-").replace(/\*\*/g, "^").replace(/[⁰¹²³⁴-⁹]+/g, (up) => `^${[...up].map((one) => "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(one)).join("")}`);
  const pattern = /\s+|\d+(?:[.,]\d+)?|\p{L}+|<=|>=|!=|->|=>|\+-|./gu;
  for (const [piece] of rest.matchAll(pattern)) {
    if (/^\s+$/.test(piece)) continue;
    if (/^\d/.test(piece)) out.push({ type: "number", text: piece });
    else if (/^\p{L}/u.test(piece)) {
      // "4ac" is a times c, "sin" and "alpha" are one name; a longer word stays a word.
      const own = SAME[piece] ?? piece;
      const split = NAMES.has(own) ? [own] : splitWord(piece, letters);
      if (split) out.push(...split.map((one) => ({ type: "name", text: one })));
      else if (piece.length <= 2) out.push(...[...piece].map((letter) => ({ type: "name", text: letter })));
      else out.push({ type: "word", text: piece });
    } else out.push({ type: "mark", text: piece === "+-" ? "±" : piece });
  }
  return out;
}

// One grammar for both uses; `make` says what each part becomes.
function parse(text, make, letters) {
  const list = tokens(text, letters);
  let at = 0;
  const peek = () => list[at];
  const is = (...marks) => peek()?.type === "mark" && marks.includes(peek().text);
  const take = () => list[at++];

  const relation = () => {
    const parts = [sum()];
    while (peek()?.type === "mark" && RELATIONS[peek().text] !== undefined) {
      parts.push(make.operator(RELATIONS[take().text]));
      if (peek()) parts.push(sum());
    }
    return parts.length === 1 ? parts[0] : make.row(parts);
  };
  const sum = () => {
    let left = is("+", "-", "±") ? make.sign(take().text, product()) : product();
    while (is("+", "-", "±")) {
      const sign = take().text;
      left = make.add(left, sign, peek() ? product() : make.empty());
    }
    return left;
  };
  // What can follow without a sign between: "2x", "3(x+1)", "x sin(x)".
  // "2|x|" too; between two bars the next one closes them.
  let bars = false;
  const startsValue = () => peek() && (peek().type !== "mark" || ["(", "[", "{", "√"].includes(peek().text) || (!bars && peek().text === "|"));
  const product = () => {
    let left = fraction();
    for (;;) {
      if (is("*", "×", "·", "÷", ".")) {
        const sign = take().text;
        left = make.multiply(left, sign, peek() ? fraction() : make.empty());
      } else if (startsValue()) left = make.multiply(left, "", fraction());
      else return left;
    }
  };
  const fraction = () => {
    let left = power();
    while (is("/")) {
      take();
      left = make.divide(left, peek() ? power() : make.empty());
    }
    return left;
  };
  const power = () => {
    let base = value();
    let below = null;
    let above = null;
    while (is("^", "_", "!", "°", "'")) {
      const mark = take().text;
      // "a^b^c" stacks; "sum_(i=1)^n" keeps both bounds on the sum.
      if (mark === "^") above = above ? make.script(above, null, exponent()) : exponent();
      else if (mark === "_") below = exponent();
      else base = make.after(base, mark);
    }
    return above || below ? make.script(base, below, above) : base;
  };
  const exponent = () => {
    if (is("-", "+")) return make.sign(take().text, exponent());
    return peek() ? value() : make.empty();
  };
  const group = (open, close) => {
    const before = bars;
    bars = open === "|";
    const inner = is(close) || !peek() ? make.empty() : relation();
    bars = before;
    if (is(close)) take();
    return make.group(open, inner, close);
  };
  const value = () => {
    const token = take();
    if (!token) return make.empty();
    if (token.type === "number") return make.number(token.text);
    if (token.type === "word") return make.word(token.text);
    if (token.type === "name") {
      const name = token.text;
      if (name === "root" && is("(")) {
        take();
        const degree = sum();
        if (is(",", ";")) take();
        const inside = peek() && !is(")") ? sum() : make.empty();
        if (is(")")) take();
        return make.root(degree, inside);
      }
      if (name in FUNCTIONS) {
        if (is("(")) {
          take();
          return make.call(name, group("(", ")"));
        }
        // "sin x", "sin^2(x)"
        if (is("^")) {
          take();
          const to = exponent();
          return make.script(make.call(name, power()), null, to);
        }
        if (!peek()) return make.call(name, make.empty());
        // "sin 2x" is the sine of 2x; a bracket or another function begins something new.
        let inner = power();
        while (peek() && (peek().type === "number" || (peek().type === "name" && !(peek().text in FUNCTIONS) && peek().text !== "root"))) inner = make.multiply(inner, "", power());
        return make.call(name, inner);
      }
      return make.name(name);
    }
    if (token.text === "(") return group("(", ")");
    if (token.text === "[") return group("[", "]");
    if (token.text === "{") return group("{", "}");
    if (token.text === "|") return group("|", "|");
    if (token.text === "√") return make.call("sqrt", power());
    return make.mark(token.text);
  };

  const parts = [];
  while (at < list.length) {
    const before = at;
    parts.push(relation());
    // A stray closing mark is shown as it is rather than lost.
    if (at === before || is(")", "]", "}", "|")) parts.push(make.mark(take().text));
  }
  return make.row(parts);
}

const fail = (code = "other", piece = "") => {
  throw Object.assign(new Error("bad"), { code, piece });
};

const calculate = {
  number: (text) => {
    const n = Number(text.replace(",", "."));
    return () => n;
  },
  name: (name) => {
    if (name === "x") return (x) => x;
    return name in CONSTANTS ? () => CONSTANTS[name] : fail("word", name);
  },
  word: (text) => fail("word", text),
  mark: (text) => fail(text === ")" ? "close" : "mark", text),
  operator: (text) => fail("relation", text),
  empty: () => fail("end"),
  after: (base, mark) => (mark === "°" ? (x) => (base(x) * Math.PI) / 180 : fail()),
  sign: (sign, a) => (sign === "-" ? (x) => -a(x) : sign === "+" ? a : fail()),
  add: (a, sign, b) => (sign === "+" ? (x) => a(x) + b(x) : sign === "-" ? (x) => a(x) - b(x) : fail()),
  multiply: (a, sign, b) => (sign === "÷" ? (x) => a(x) / b(x) : (x) => a(x) * b(x)),
  divide: (a, b) => (x) => a(x) / b(x),
  script: (base, below, above) => (below || !above ? fail() : (x) => base(x) ** above(x)),
  group: (open, inner) => (open === "|" ? (x) => Math.abs(inner(x)) : inner),
  call: (name, inner) => (x) => FUNCTIONS[name](inner(x)),
  root: (degree, inside) => (x) => {
    const n = degree(x);
    const v = inside(x);
    return v < 0 && Math.abs(n % 2) === 1 ? -((-v) ** (1 / n)) : v ** (1 / n);
  },
  row: (parts) => (parts.length === 1 ? parts[0] : fail()),
};

// "y = x^2" or "f(x) = x^2" or just "x^2" → a function of x, or null.
// `values`: what other letters stand for, { a: 2 }.
const bodyOf = (text) => text.replace(/^\s*(y|[a-z]\s*\(\s*x\s*\))\s*=/i, "");
function build(text, values) {
  const body = bodyOf(text);
  if (!body.trim()) fail("empty");
  if (body.length > 200) fail();
  return parse(body, { ...calculate, name: (name) => (Object.hasOwn(values, name) ? () => values[name] : calculate.name(name)) }, ["x", ...Object.keys(values)]);
}
export function compile(text, values = {}) {
  try {
    return build(text, values);
  } catch {
    return null;
  }
}
// What is wrong with it, { code, piece }, or null when it can be read. `letters`: allowed beside x.
export function whyNot(text, letters = []) {
  const open = (text.match(/\(/g) ?? []).length - (text.match(/\)/g) ?? []).length;
  try {
    build(text, Object.fromEntries(letters.map((one) => [one, 1])));
    return open > 0 ? { code: "open", piece: "(" } : null;
  } catch (error) {
    return { code: error.code === "end" && open > 0 && /\($/.test(text.trim()) ? "end" : error.code ?? "other", piece: error.piece ?? "" };
  }
}
// The letters of `known` that it uses.
export const lettersOf = (text, known) => known.filter((one) => tokens(bodyOf(text), ["x", ...known]).some((token) => token.type === "name" && token.text === one));

const escape = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const tag = (name, inner, attrs = "") => `<${name}${attrs}>${inner}</${name}>`;
const mo = (text) => tag("mo", escape(text));
const row = (...parts) => tag("mrow", parts.join(""));
// Brackets that only grouped are left out where the layout already groups (fractions, powers).
const bare = (node) => node.replace(/^<mrow data-group="\("><mo>\(<\/mo>(.*)<mo>\)<\/mo><\/mrow>$/s, "<mrow>$1</mrow>");

const typeset = {
  number: (text) => tag("mn", escape(text)),
  name: (name) => (name === "sum" || name === "prod" || name === "int" ? tag("mo", SYMBOLS[name], ' largeop="true"') : name === "lim" ? tag("mi", "lim") : tag("mi", escape(SYMBOLS[name] ?? name))),
  word: (text) => tag("mtext", ` ${escape(text)} `),
  mark: (text) => mo(text),
  operator: (text) => mo(text),
  empty: () => tag("mi", "⬚"),
  after: (base, mark) => row(base, mo(mark === "'" ? "′" : mark)),
  sign: (sign, a) => row(mo(sign === "-" ? "−" : sign), a),
  add: (a, sign, b) => row(a, mo(sign === "-" ? "−" : sign), b),
  multiply: (a, sign, b) => row(a, mo(sign === "" ? "⁢" : sign === "*" || sign === "." ? "·" : sign), b),
  divide: (a, b) => tag("mfrac", row(bare(a)) + row(bare(b))),
  script: (base, below, above) => {
    const big = base.includes('largeop="true"') || base === "<mi>lim</mi>";
    if (below && above) return tag(big ? "munderover" : "msubsup", base + row(bare(below)) + row(bare(above)));
    if (below) return tag(big ? "munder" : "msub", base + row(bare(below)));
    return tag("msup", base + row(bare(above)));
  },
  group: (open, inner, close) => tag("mrow", mo(open) + inner + mo(close), ` data-group="${open}"`),
  call: (name, inner) => (name === "sqrt" ? tag("msqrt", bare(inner)) : name === "abs" ? row(mo("|"), bare(inner), mo("|")) : row(tag("mi", name), mo("⁡"), inner)),
  root: (degree, inside) => tag("mroot", row(inside) + row(degree)),
  row: (parts) => (parts.length === 1 ? parts[0] : row(...parts)),
};

// MathML for one line. Every piece of the line is escaped on the way in.
export const toMathML = (text, letters = []) => `<math display="block">${parse(text.slice(0, 300), typeset, ["x", ...letters])}</math>`;
