// One question engine for everything that asks: quizzes, worksheets, team games, the live quiz,
// exit tickets, treasure hunts, escape rooms and the daily question. Plain functions, no drawing.
//
// A question: { id, type, text, image?, points, note?, hint?, tags?, level?, ...what its type needs }
//   choice    options: [text], answer: n            one right answer
//   multi     options: [text], answers: [n]         several
//   truefalse answer: boolean
//   short     answers: [text]                       any of them, capitals and spaces aside
//   number    answer: number, tolerance: number
//   blank     text with [gaps]; the words in the brackets are the answers ("a|b": either)
//   match     pairs: [{ a, b }]
//   order     items: [text] in the right order
//   sort      groups: [text], items: [{ text, group: n }]
//   label     image, spots: [{ x, y, text }]        x, y: parts of the picture (0–1)
//   open      sample: text                          read by the teacher, not marked

export const TYPES = ["choice", "multi", "truefalse", "short", "number", "blank", "match", "order", "sort", "label", "open"];

export const typeWords = {
  choice: ["Çoktan Seçmeli", "Multiple Choice"], multi: ["Çok Doğrulu", "Several Answers"], truefalse: ["Doğru / Yanlış", "True Or False"], short: ["Kısa Cevap", "Short Answer"],
  number: ["Sayısal Cevap", "Number"], blank: ["Boşluk Doldurma", "Fill In The Gaps"], match: ["Eşleştirme", "Matching"], order: ["Sıralama", "Ordering"], sort: ["Sınıflandırma", "Sorting"],
  label: ["Resim Etiketleme", "Label A Picture"], open: ["Açık Uçlu", "Open Question"],
};

const newId = () => Math.random().toString(36).slice(2, 10);
const str = (value, max = 2000) => (typeof value === "string" ? value.slice(0, max) : "");
const list = (value, max = 30) => (Array.isArray(value) ? value.slice(0, max) : []);

export function blankQuestion(type = "choice") {
  const base = { id: newId(), type, text: "", points: 1 };
  if (type === "choice") return { ...base, options: ["", "", "", ""], answer: 0 };
  if (type === "multi") return { ...base, options: ["", "", "", ""], answers: [] };
  if (type === "truefalse") return { ...base, answer: true };
  if (type === "short") return { ...base, answers: [""] };
  if (type === "number") return { ...base, answer: 0, tolerance: 0 };
  if (type === "match") return { ...base, pairs: [{ a: "", b: "" }, { a: "", b: "" }, { a: "", b: "" }] };
  if (type === "order") return { ...base, items: ["", "", ""] };
  if (type === "sort") return { ...base, groups: ["", ""], items: [{ text: "", group: 0 }, { text: "", group: 1 }] };
  if (type === "label") return { ...base, image: null, spots: [] };
  if (type === "open") return { ...base, sample: "" };
  return base;
}

// Anything saved, imported, sent by another device or written by the AI goes through here.
// Gives back a sound question, or null.
export function cleanQuestion(raw) {
  if (!raw || typeof raw !== "object" || !TYPES.includes(raw.type)) return null;
  const q = { id: str(raw.id, 40) || newId(), type: raw.type, text: str(raw.text), points: Number.isFinite(raw.points) ? Math.min(100, Math.max(0, raw.points)) : 1 };
  if (typeof raw.image === "string" && /^data:image\/(png|jpeg|webp|gif);base64,/.test(raw.image) && raw.image.length < 800000) q.image = raw.image;
  if (str(raw.note)) q.note = str(raw.note);
  if (str(raw.hint)) q.hint = str(raw.hint, 400);
  if (str(raw.level)) q.level = str(raw.level, 40);
  if (Array.isArray(raw.tags)) q.tags = list(raw.tags, 10).map((tag) => str(tag, 40)).filter(Boolean);
  const inside = (n, size) => Number.isInteger(n) && n >= 0 && n < size;
  if (q.type === "choice" || q.type === "multi") {
    q.options = list(raw.options, 8).map((text) => str(text, 400));
    if (q.options.length < 2) return null;
    if (q.type === "choice") q.answer = inside(raw.answer, q.options.length) ? raw.answer : 0;
    else q.answers = [...new Set(list(raw.answers, 8).filter((n) => inside(n, q.options.length)))].sort();
  }
  if (q.type === "truefalse") q.answer = raw.answer === true;
  if (q.type === "short") q.answers = list(raw.answers, 10).map((text) => str(String(text ?? ""), 200));
  if (q.type === "number") {
    q.answer = Number.isFinite(Number(raw.answer)) ? Number(raw.answer) : 0;
    q.tolerance = Number.isFinite(Number(raw.tolerance)) ? Math.abs(Number(raw.tolerance)) : 0;
  }
  if (q.type === "match") q.pairs = list(raw.pairs, 12).map((pair) => ({ a: str(pair?.a, 300), b: str(pair?.b, 300) }));
  if (q.type === "order") q.items = list(raw.items, 12).map((text) => str(text, 300));
  if (q.type === "sort") {
    q.groups = list(raw.groups, 5).map((text) => str(text, 100));
    if (q.groups.length < 2) return null;
    q.items = list(raw.items, 24).map((item) => ({ text: str(item?.text, 200), group: inside(item?.group, q.groups.length) ? item.group : 0 }));
  }
  if (q.type === "label") {
    const part = (n) => Math.min(1, Math.max(0, Number(n) || 0));
    q.image = q.image ?? null;
    q.spots = list(raw.spots, 20).map((spot) => ({ x: part(spot?.x), y: part(spot?.y), text: str(spot?.text, 200) }));
  }
  if (q.type === "open") q.sample = str(raw.sample);
  return q;
}
export const cleanQuestions = (raw, max = 200) => list(raw, max).map(cleanQuestion).filter(Boolean);

// What is missing before a question can be asked: "text", "options", "answer", "image", or null.
export function problemOf(q) {
  const filled = (texts, n) => texts.filter((text) => text.trim()).length >= n;
  if (q.type === "label" ? !q.image : !q.text.trim()) return q.type === "label" ? "image" : "text";
  if (q.type === "choice") return !filled(q.options, 2) ? "options" : q.options[q.answer]?.trim() ? null : "answer";
  if (q.type === "multi") return !filled(q.options, 2) ? "options" : q.answers.some((n) => q.options[n]?.trim()) ? null : "answer";
  if (q.type === "short") return filled(q.answers, 1) ? null : "answer";
  if (q.type === "blank") return gapsOf(q).length ? null : "answer";
  if (q.type === "match") return q.pairs.filter((pair) => pair.a.trim() && pair.b.trim()).length >= 2 ? null : "options";
  if (q.type === "order") return filled(q.items, 2) ? null : "options";
  if (q.type === "sort") return filled(q.groups, 2) && filled(q.items.map((item) => item.text), 2) ? null : "options";
  if (q.type === "label") return q.spots.some((spot) => spot.text.trim()) ? null : "answer";
  return null;
}

// A question as it is asked: the rows its teacher left empty are not part of it. What `asked`
// gives, `mark` checks and the paper shows all count the same rows.
export function trimmed(q) {
  if (q.type === "match") return { ...q, pairs: q.pairs.filter((pair) => pair.a.trim() && pair.b.trim()) };
  if (q.type === "order") return { ...q, items: q.items.filter((text) => text.trim()) };
  if (q.type === "sort") return { ...q, items: q.items.filter((item) => item.text.trim()) };
  if (q.type === "label") return { ...q, spots: q.spots.filter((spot) => spot.text.trim()) };
  return q;
}

// "Su [100] derecede [kaynar|buharlaşır]." → its pieces: texts and gaps.
export function piecesOf(text) {
  const out = [];
  let last = 0;
  for (const found of text.matchAll(/\[([^[\]]+)\]/g)) {
    const answers = found[1].split("|").map((one) => one.trim()).filter(Boolean);
    // "[ ]" has no answer: it stays text.
    if (!answers.length) continue;
    if (found.index > last) out.push({ text: text.slice(last, found.index) });
    out.push({ answers });
    last = found.index + found[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}
export const gapsOf = (q) => piecesOf(q.text).filter((piece) => piece.answers).map((piece) => piece.answers);

// Two answers are the same whatever their capitals, spaces and final full stop. The capitals
// follow the language: in Turkish "I" is a big "ı", not a big "i".
export const plain = (text, lang) => String(text ?? "").normalize("NFC").toLocaleLowerCase(lang).replace(/[\s\u00a0]+/g, " ").trim().replace(/[.!?]+$/, "");
const same = (a, b, lang) => plain(a, lang) === plain(b, lang);
// "3,5" and "3.5", "-2", "1/2".
export function numberOf(text) {
  const found = String(text ?? "").trim().replace(/\s/g, "").replace(/−/g, "-").replace(",", ".");
  const parts = found.match(/^(-?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/);
  if (parts) return Number(parts[2]) ? Number(parts[1]) / Number(parts[2]) : NaN;
  return /^-?(\d+\.?\d*|\.\d+)$/.test(found) ? Number(found) : NaN;
}
// "12,500" and "12.500" may also be twelve thousand five hundred: whoever means that is right, too.
const grouped = (text) => {
  const found = String(text ?? "").trim().replace(/\s/g, "").replace(/−/g, "-");
  return /^-?\d{1,3}([.,])\d{3}(\1\d{3})*$/.test(found) ? Number(found.replace(/[.,]/g, "")) : NaN;
};

// How much of a question an answer gets right: 0 to 1; null when only a person can tell.
//   choice: n · multi: [n] · truefalse: boolean · short, number: text · blank: [text]
//   match: [index of b for each a] · order: [index of item for each place] · sort: [group for each item]
//   label: [text for each spot] · open: text
export function mark(full, answer, lang = "en") {
  const q = trimmed(full);
  const share = (all, good) => (all.length ? all.filter((one, n) => good(one, n)).length / all.length : 0);
  if (q.type === "open") return null;
  if (answer === null || answer === undefined) return 0;
  const given = Array.isArray(answer) ? answer : [];
  if (q.type === "choice") return answer === q.answer ? 1 : 0;
  if (q.type === "truefalse") return answer === q.answer ? 1 : 0;
  if (q.type === "multi") {
    // Ticking everything must not pay: each wrong tick takes back a right one.
    const ticked = [...new Set(given)];
    const right = ticked.filter((n) => q.answers.includes(n)).length;
    return q.answers.length ? Math.max(0, right - (ticked.length - right)) / q.answers.length : 0;
  }
  if (q.type === "short") return q.answers.some((one) => one.trim() && same(one, answer, lang)) ? 1 : 0;
  if (q.type === "number") return [numberOf(answer), grouped(answer)].some((n) => Math.abs(n - q.answer) <= q.tolerance + 1e-9) ? 1 : 0;
  if (q.type === "blank") return share(gapsOf(q), (answers, n) => answers.some((one) => same(one, given[n], lang)));
  if (q.type === "match") return share(q.pairs, (pair, n) => pair.b === q.pairs[given[n]]?.b);
  if (q.type === "order") return share(q.items, (item, n) => item === q.items[given[n]]);
  if (q.type === "sort") return share(q.items, (item, n) => item.group === given[n]);
  if (q.type === "label") return share(q.spots, (spot, n) => same(spot.text, given[n], lang));
  return 0;
}

// The right answer in words, for answer keys and for showing it.
export function answerText(full, yes, no) {
  const q = trimmed(full);
  if (q.type === "choice") return `${letter(q.answer)}) ${q.options[q.answer] ?? ""}`;
  if (q.type === "multi") return q.answers.map((n) => `${letter(n)}) ${q.options[n]}`).join(", ");
  if (q.type === "truefalse") return q.answer ? yes : no;
  if (q.type === "short") return q.answers.filter((text) => text.trim()).join(" / ");
  if (q.type === "number") return `${q.answer}${q.tolerance ? ` ± ${q.tolerance}` : ""}`;
  if (q.type === "blank") return gapsOf(q).map((answers) => answers.join(" / ")).join(", ");
  if (q.type === "match") return q.pairs.map((pair) => `${pair.a} – ${pair.b}`).join("; ");
  if (q.type === "order") return q.items.map((text, n) => `${n + 1}. ${text}`).join("  ");
  if (q.type === "sort") return q.groups.map((group, n) => `${group}: ${q.items.filter((item) => item.group === n).map((item) => item.text).join(", ")}`).join("; ");
  if (q.type === "label") return q.spots.map((spot, n) => `${n + 1}. ${spot.text}`).join("  ");
  return q.sample ?? "";
}
export const letter = (n) => "ABCDEFGH"[n] ?? "?";

// The same question without its answer, for a screen or a device of the class. What has an
// order that would tell (pairs, items) is mixed with `random`; `keys` puts an answer back.
export function asked(full, random = Math.random) {
  const q = trimmed(full);
  const mixed = (size) => {
    const order = Array.from({ length: size }, (_, n) => n);
    for (let n = size - 1; n > 0; n -= 1) {
      const m = Math.floor(random() * (n + 1));
      [order[n], order[m]] = [order[m], order[n]];
    }
    // Mixed means mixed: the right order is never what comes out.
    if (size > 1 && order.every((one, n) => one === n)) order.push(order.shift());
    return order;
  };
  const out = { id: q.id, type: q.type, text: q.text, points: q.points, ...(q.image ? { image: q.image } : {}) };
  if (q.type === "choice" || q.type === "multi") out.options = q.options;
  if (q.type === "blank") out.pieces = piecesOf(q.text).map((piece) => (piece.answers ? { gap: true } : piece));
  if (q.type === "blank") out.text = out.pieces.map((piece) => piece.text ?? "____").join("");
  if (q.type === "match") {
    out.left = q.pairs.map((pair) => pair.a);
    out.keys = mixed(q.pairs.length);
    out.right = out.keys.map((n) => q.pairs[n].b);
  }
  if (q.type === "order") {
    out.keys = mixed(q.items.length);
    out.items = out.keys.map((n) => q.items[n]);
  }
  if (q.type === "sort") {
    out.groups = q.groups;
    out.keys = mixed(q.items.length);
    out.items = out.keys.map((n) => q.items[n].text);
  }
  if (q.type === "label") out.spots = q.spots.map(({ x, y }) => ({ x, y }));
  return out;
}

// Questions written quickly as text, one a line: "Question = answer" (a short answer, or true
// or false), "Question = *right | wrong | wrong" (choices). A test copied from a document works
// too: a question, its options as "A) …" one below the other or side by side, and the right one
// as "Answer: B", as a star at the option, or in a key at the end ("1-B 2-C").
// `unsure: true`: nothing said which option is right, so the first one was taken.
export function readLines(text, lang = "en") {
  const lines = text.replace(/\r/g, "").replace(/\u00a0/g, " ").split("\n").map((line) => line.trim());
  // "1. Dünya Savaşı" is no numbering; "1. …" followed somewhere by "2. …" is.
  const numbers = new Set(lines.map((line) => Number(line.match(NUMBERED)?.[1])));
  const counted = [...numbers].some((n) => numbers.has(n + 1));
  const bare = (line) => (counted || /^\d{1,3}\)/.test(line) ? line.replace(NUMBERED, "") : line);
  const key = new Map();
  const out = [];
  let waiting = [];
  const flush = () => { out.push(...waiting.map((line) => oneLine(bare(line), lang))); waiting = []; };
  for (let at = 0; at < lines.length; at += 1) {
    const line = lines[at];
    const pairs = keyIn(line);
    if (pairs) { flush(); pairs.forEach(([n, right]) => key.set(n, right)); continue; }
    if (!line) { flush(); continue; }
    const found = waiting.length ? optionsAt(lines, at) : null;
    if (!found) { waiting.push(line); continue; }
    // The question may go on over several lines; it begins at its number.
    const from = counted ? Math.max(0, waiting.findLastIndex((one) => NUMBERED.test(one))) : 0;
    const asking = waiting.splice(from);
    flush();
    at = found.next - 1;
    let right = found.right;
    const next = lines.findIndex((one, n) => n >= found.next && one);
    const said = next < 0 ? null : lines[next].match(ANSWER) ?? lines[next].match(SAID);
    if (said) { right = [letterAt(said[1])]; at = next; }
    out.push({ number: counted ? Number(asking[0].match(NUMBERED)?.[1]) : null, text: [bare(asking[0]), ...asking.slice(1)].join("\n"), options: found.options, right });
  }
  flush();
  let order = 0;
  return out.map((one) => {
    if (!one?.right) return one;
    order += 1;
    const right = (one.right.length ? one.right : [key.get(one.number || order)]).filter((n) => n < one.options.length);
    const q = { ...blankQuestion(right.length > 1 ? "multi" : "choice"), text: one.text, options: one.options };
    return right.length > 1 ? { ...q, answers: right } : { ...q, answer: right[0] ?? 0, ...(right.length ? {} : { unsure: true }) };
  }).filter(Boolean);
}
const NUMBERED = /^(\d{1,3})\s*[.)]\s+/;
const ANSWER = /^(?:doğru\s+)?(?:cevap|yanıt|(?:right |correct )?answer)\s*[:=-]?\s*\(?([A-Ha-h])(?![\p{L}\d])/iu;
// In any language: a word or two, a colon and a letter alone.
const SAID = /^[\p{L} ]{2,25}[:=]\s*\(?([A-Ha-h])\)?\.?$/u;
const letterAt = (text) => "abcdefgh".indexOf(text.toLowerCase());
// "1-B, 2-C 3) A", perhaps after a heading: an answer key. Gives [[1, 1], [2, 2], [3, 0]], or null.
function keyIn(line) {
  const all = [...line.matchAll(/(?<![\p{L}\d])(\d{1,3})\s*[-–.):=]\s*([A-Ha-h])(?![\p{L}\d])/gu)];
  const rest = all.reduce((left, [whole]) => left.replace(whole, " "), line).replace(/^[\p{L} ]{3,30}[:=]/u, "").replace(/[\s,;|/.-]+/g, "");
  return all.length && !rest ? all.map(([, n, one]) => [Number(n), letterAt(one)]) : null;
}
// The options that begin at a line, in the order of the letters; null when there are not two.
function optionsAt(lines, start) {
  const options = [];
  const right = [];
  let at = start;
  for (; at < lines.length && options.length < 8; at += 1) {
    // An empty line between two options is skipped.
    if (!lines[at] && options.length && lines[at + 1]) continue;
    let rest = lines[at];
    const before = options.length;
    while (options.length < 8) {
      const letter = "abcdefgh"[options.length];
      const head = rest.match(new RegExp(`^([*✓]?)\\s*\\(?${letter}\\s*[).]\\s*`, "i"));
      if (!head) break;
      rest = rest.slice(head[0].length);
      const follow = rest.match(new RegExp(`\\s+[*✓]?\\(?${"abcdefgh"[options.length + 1] ?? "-"}\\s*[).]\\s*(?=\\S)`, "i"));
      const own = (follow ? rest.slice(0, follow.index) : rest).trim();
      if (head[1] || /\s*[*✓]$/.test(own)) right.push(options.length);
      options.push(own.replace(/\s*[*✓]$/, ""));
      rest = follow ? rest.slice(follow.index).trim() : "";
    }
    if (options.length === before) break;
  }
  return options.length > 1 ? { options, right, next: at } : null;
}
function oneLine(line, lang) {
  const truth = { tr: ["doğru", "yanlış"], en: ["true", "false"] }[lang] ?? ["true", "false"];
  const ticked = line.match(lang === "tr" ? /^\(\s*([DY])\s*\)\s*(.+)$/i : /^\(\s*([TF])\s*\)\s*(.+)$/i);
  if (ticked) return { ...blankQuestion("truefalse"), text: ticked[2], answer: /[DT]/i.test(ticked[1]) };
  const at = line.lastIndexOf("=");
  const question = (at < 0 ? line : line.slice(0, at)).trim();
  const answer = at < 0 ? "" : line.slice(at + 1).trim();
  if (!question) return null;
  if (/\[[^[\]]+\]/.test(line)) return { ...blankQuestion("blank"), text: line.trim() };
  if (!answer) return { ...blankQuestion("open"), text: question };
  if (truth.includes(plain(answer, lang))) return { ...blankQuestion("truefalse"), text: question, answer: plain(answer, lang) === truth[0] };
  if (answer.includes("|")) {
    const options = answer.split("|").map((one) => one.trim()).filter(Boolean).slice(0, 8);
    const right = options.map((one, n) => (one.startsWith("*") ? n : -1)).filter((n) => n >= 0);
    const clean = options.map((one) => one.replace(/^\*\s*/, ""));
    if (clean.length < 2) return null;
    return right.length > 1 ? { ...blankQuestion("multi"), text: question, options: clean, answers: right } : { ...blankQuestion("choice"), text: question, options: clean, answer: right[0] ?? 0 };
  }
  return { ...blankQuestion("short"), text: question, answers: [answer] };
}
