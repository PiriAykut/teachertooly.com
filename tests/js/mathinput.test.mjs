// What teachers type for a function of x, and what is said when it cannot be read.
//   node --test tests/js/mathinput.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { compile, lettersOf, toMathML, whyNot } from "../../resources/js/utils/mathExpr.js";
import { lettersIn, read } from "../../resources/js/modules/lab/functionTools.js";
import { accept, offered } from "../../resources/js/modules/kit/commands.js";

const same = (text, f, values) => {
  const made = compile(text, values);
  assert.ok(made, `${text} is not read`);
  for (const x of [0.3, 1, 2.5]) assert.ok(Math.abs(made(x) - f(x)) < 1e-9, `${text} at ${x}: ${made(x)}, not ${f(x)}`);
};

test("the usual ways of writing are read", () => {
  for (const text of ["x^2", "x²", "y = x^2", "f(x) = x²", "x·x", "x × x", "xx", "x**2"]) same(text, (x) => x * x);
  same("x¹²", (x) => x ** 12);
  same("2x² − 3x + 1", (x) => 2 * x * x - 3 * x + 1);
  same("0,5x", (x) => x / 2);
  same("√x", Math.sqrt); same("√(x+1)", (x) => Math.sqrt(x + 1)); same("kök(x)", Math.sqrt); same("sqrt x", Math.sqrt);
  same("|x - 2|", (x) => Math.abs(x - 2)); same("2|x|", (x) => 2 * Math.abs(x));
  same("sinx", Math.sin); same("sin x", Math.sin); same("sin(x)", Math.sin); same("xsinx", (x) => x * Math.sin(x));
  same("sin 2x", (x) => Math.sin(2 * x)); same("sin2x", (x) => Math.sin(2 * x)); same("sin x + 1", (x) => Math.sin(x) + 1);
  same("sin²x", (x) => Math.sin(x) ** 2); same("sin(x)cos(x)", (x) => Math.sin(x) * Math.cos(x)); same("sin x cos x", (x) => Math.sin(x) * Math.cos(x));
  same("cot x", (x) => 1 / Math.tan(x)); same("arctan(x)", Math.atan); same("lnx", Math.log); same("πx", (x) => Math.PI * x);
  same("e^x", Math.exp); same("2^x", (x) => 2 ** x); same("1/(x+1)", (x) => 1 / (x + 1)); same("-x^2", (x) => -x * x);
  same("(x+1)/()".replace("()", "(2)"), (x) => (x + 1) / 2);
});

test("the sliders' letters", () => {
  same("ax²+bx+c", (x) => 2 * x * x - 3 * x + 4, { a: 2, b: -3, c: 4 });
  same("a sin(bx)", (x) => 2 * Math.sin(3 * x), { a: 2, b: 3 });
  same("abx", (x) => 6 * x, { a: 2, b: 3, c: 1 });
  assert.deepEqual(lettersIn("a cos(x) + c"), ["a", "c"]);
  assert.deepEqual(lettersIn("abs(x)"), []);
  assert.deepEqual(lettersOf("tan x", ["a"]), []);
  assert.equal(compile("ax"), null);
  assert.ok(read("x^2"));
});

test("a mistake is named", () => {
  const code = (text, letters) => whyNot(text, letters)?.code ?? null;
  assert.equal(code("x^2 - 4"), null);
  assert.equal(code(""), "empty");
  assert.equal(code("y ="), "empty");
  assert.equal(code("x +"), "end");
  assert.equal(code("x^"), "end");
  assert.equal(code("sin("), "end");
  assert.equal(code("1/()"), "end");
  assert.equal(code("(x + 1"), "open");
  assert.equal(code("x + 1)"), "close");
  assert.equal(code("x = 3"), "relation");
  assert.equal(code("x $ 2"), "mark");
  assert.deepEqual(whyNot("karesi"), { code: "word", piece: "karesi" });
  assert.deepEqual(whyNot("2t"), { code: "word", piece: "t" });
  assert.equal(code("ax", ["a", "b"]), null);
});

test("what is typed never becomes markup", () => {
  assert.ok(!toMathML("<img src=x onerror=alert(1)>").includes("<img"));
  assert.ok(toMathML("x^2/3").includes("<mfrac>"));
});

test("a closer look is offered to phones and its steps are checked", () => {
  const list = [...Array.from({ length: 50 }, (_, n) => ({ id: `b${n}`, type: "button", label: "B" })), { id: "look", type: "look", label: "L", value: 2, turns: true, words: {} }];
  assert.equal(offered(list).at(-1).type, "look");
  assert.equal(offered(list).length, 41);
  const take = (value) => accept(list, "look", value)?.value ?? null;
  assert.deepEqual(take({ g: "a", dx: 0.5 }), { g: "a", dx: 0.5, dy: 0, by: 1, turn: false });
  assert.deepEqual(take({ home: true, by: "x" }), { home: true });
  for (const bad of [null, 3, {}, { g: "" }, { g: "a", dx: NaN }, { g: "a", dy: "1" }, { g: "a", by: 0 }, { g: "a", by: 1e9 }, { g: "x".repeat(40) }]) assert.equal(take(bad), null, JSON.stringify(bad));
});
