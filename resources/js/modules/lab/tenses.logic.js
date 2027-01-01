// The twelve tenses of English: every form is put together from a checked table of verbs.

// [base, past, past participle, -ing, -s, what follows, how long it can go on, Turkish meaning].
// "it": the sentence still makes sense with "it" (an animal, for example).
const table = {
  eat: ["eat", "ate", "eaten", "eating", "eats", "lunch", "for an hour", "öğle yemeği yemek", "it"],
  drink: ["drink", "drank", "drunk", "drinking", "drinks", "water", "for a minute", "su içmek", "it"],
  write: ["write", "wrote", "written", "writing", "writes", "a letter", "for an hour", "mektup yazmak"],
  read: ["read", "read", "read", "reading", "reads", "a book", "for an hour", "kitap okumak"],
  speak: ["speak", "spoke", "spoken", "speaking", "speaks", "English", "for an hour", "İngilizce konuşmak"],
  go: ["go", "went", "gone", "going", "goes", "to the gym", "for two years", "spor salonuna gitmek"],
  do: ["do", "did", "done", "doing", "does", "homework", "for an hour", "ödev yapmak"],
  have: ["have", "had", "had", "having", "has", "breakfast", "for an hour", "kahvaltı yapmak"],
  make: ["make", "made", "made", "making", "makes", "a cake", "for an hour", "pasta yapmak"],
  take: ["take", "took", "taken", "taking", "takes", "photos", "for an hour", "fotoğraf çekmek"],
  run: ["run", "ran", "run", "running", "runs", "in the park", "for an hour", "parkta koşmak", "it"],
  swim: ["swim", "swam", "swum", "swimming", "swims", "in the sea", "for an hour", "denizde yüzmek", "it"],
  sleep: ["sleep", "slept", "slept", "sleeping", "sleeps", "on the sofa", "for an hour", "kanepede uyumak", "it"],
  sit: ["sit", "sat", "sat", "sitting", "sits", "in the garden", "for an hour", "bahçede oturmak", "it"],
  sing: ["sing", "sang", "sung", "singing", "sings", "a song", "for an hour", "şarkı söylemek"],
  draw: ["draw", "drew", "drawn", "drawing", "draws", "a picture", "for an hour", "resim çizmek"],
  drive: ["drive", "drove", "driven", "driving", "drives", "a car", "for an hour", "araba sürmek"],
  ride: ["ride", "rode", "ridden", "riding", "rides", "a bike", "for an hour", "bisiklet sürmek"],
  wear: ["wear", "wore", "worn", "wearing", "wears", "a uniform", "for an hour", "üniforma giymek"],
  teach: ["teach", "taught", "taught", "teaching", "teaches", "maths", "for two years", "matematik öğretmek"],
  build: ["build", "built", "built", "building", "builds", "a model", "for an hour", "maket yapmak"],
  play: ["play", "played", "played", "playing", "plays", "football", "for an hour", "futbol oynamak"],
  work: ["work", "worked", "worked", "working", "works", "in the garden", "for an hour", "bahçede çalışmak"],
  study: ["study", "studied", "studied", "studying", "studies", "English", "for an hour", "İngilizce çalışmak"],
  watch: ["watch", "watched", "watched", "watching", "watches", "TV", "for an hour", "televizyon izlemek"],
  clean: ["clean", "cleaned", "cleaned", "cleaning", "cleans", "the room", "for an hour", "odayı temizlemek"],
  cook: ["cook", "cooked", "cooked", "cooking", "cooks", "dinner", "for an hour", "akşam yemeği pişirmek"],
  walk: ["walk", "walked", "walked", "walking", "walks", "in the park", "for an hour", "parkta yürümek", "it"],
  plan: ["plan", "planned", "planned", "planning", "plans", "a trip", "for an hour", "gezi planlamak"],
  dance: ["dance", "danced", "danced", "dancing", "dances", "on the stage", "for an hour", "sahnede dans etmek"],
};
export const verbs = Object.fromEntries(Object.entries(table).map(([id, [base, past, done, ing, third, rest, long, tr, it]]) => [id, { id, base, past, done, ing, third, rest, long, tr, it: Boolean(it), regular: past.endsWith("ed") && done === past }]));
export const verbIds = Object.keys(verbs);

export const subjects = { i: "I", you: "You", he: "He", she: "She", it: "It", we: "We", they: "They" };
export const subjectIds = Object.keys(subjects);
const third = (s) => s === "he" || s === "she" || s === "it";

export const times = ["past", "present", "future"];
export const aspects = ["simple", "continuous", "perfect", "perfectContinuous"];
// "past.simple"…
export const tenseIds = aspects.flatMap((aspect) => times.map((time) => `${time}.${aspect}`));
export const basic = ["past.simple", "present.simple", "future.simple", "present.continuous"];

const when = {
  "present.simple": () => "every day", "present.continuous": () => "now", "present.perfect": () => "this week", "present.perfectContinuous": (v) => v.long,
  "past.simple": () => "yesterday", "past.continuous": () => "at eight o'clock yesterday", "past.perfect": () => "before the lesson started", "past.perfectContinuous": (v) => `${v.long} before the lesson started`,
  "future.simple": () => "tomorrow", "future.continuous": () => "at this time tomorrow", "future.perfect": () => "by tomorrow evening", "future.perfectContinuous": (v) => `${v.long} by then`,
};
const be = (s, time) => (time === "past" ? (s === "i" || third(s) ? "was" : "were") : s === "i" ? "am" : third(s) ? "is" : "are");

// The helping words and the form of the verb: { aux: [first, others…], form, ending }. Without a
// helper of its own the simple present and past take "do" in negatives and questions.
export function formOf(tense, subject, verb) {
  const [time, aspect] = tense.split(".");
  const v = verbs[verb];
  const have = time === "past" ? "had" : third(subject) ? "has" : "have";
  if (time === "future") {
    return { simple: { aux: ["will"], form: v.base }, continuous: { aux: ["will", "be"], form: v.ing }, perfect: { aux: ["will", "have"], form: v.done }, perfectContinuous: { aux: ["will", "have", "been"], form: v.ing } }[aspect];
  }
  if (aspect === "continuous") return { aux: [be(subject, time)], form: v.ing };
  if (aspect === "perfect") return { aux: [have], form: v.done };
  if (aspect === "perfectContinuous") return { aux: [have, "been"], form: v.ing };
  return { aux: [], form: time === "past" ? v.past : third(subject) ? v.third : v.base, help: time === "past" ? "did" : third(subject) ? "does" : "do", bare: v.base };
}
const no = { am: "am not", is: "isn't", are: "aren't", was: "wasn't", were: "weren't", do: "don't", does: "doesn't", did: "didn't", have: "haven't", has: "hasn't", had: "hadn't", will: "won't" };
const joined = { am: "'m", is: "'s", are: "'re", have: "'ve", has: "'s", had: "'d", will: "'ll" };
const cap = (text) => text[0].toUpperCase() + text.slice(1);
const low = (subject) => (subject === "i" ? "I" : subjects[subject].toLowerCase());

// The sentence in parts: [{ role: "subject" | "aux" | "not" | "verb" | "rest" | "time", text }], and its end mark.
export function sentence({ tense, subject, verb, kind, short = false }) {
  const { aux, form, help, bare } = formOf(tense, subject, verb);
  const { rest } = verbs[verb];
  const [first, ...others] = aux.length ? aux : kind === "positive" ? [] : [help];
  const main = aux.length || kind === "positive" ? form : bare;
  const parts = [];
  if (kind === "question") parts.push({ role: "aux", text: cap(first) }, { role: "subject", text: low(subject) });
  else if (kind === "negative") {
    // "I'm not" is the short form of "I am not"; there is no "amn't".
    if (short && first === "am") parts.push({ role: "subject", text: "I", glue: true }, { role: "aux", text: "'m" }, { role: "not", text: "not" });
    else parts.push({ role: "subject", text: subjects[subject] }, ...(short ? [{ role: "not", text: no[first] }] : [{ role: "aux", text: first }, { role: "not", text: "not" }]));
  } else if (first) parts.push({ role: "subject", text: subjects[subject], ...(short ? { glue: true } : {}) }, { role: "aux", text: short ? joined[first] : first });
  else parts.push({ role: "subject", text: subjects[subject] });
  if (others.length) parts.push({ role: "aux", text: others.join(" ") });
  parts.push({ role: "verb", text: main }, { role: "rest", text: rest }, { role: "time", text: when[tense](verbs[verb]) });
  return { parts, end: kind === "question" ? "?" : "." };
}
export const write = ({ parts, end }) => parts.map(({ text, glue }) => text + (glue ? "" : " ")).join("").trim() + end;
// "Yes, she does." "No, she doesn't."
export function answers(tense, subject, verb) {
  const { aux, help } = formOf(tense, subject, verb);
  // Asked "Are you…?" one answers for oneself.
  const who = subject === "you" ? "i" : subject === "i" ? "you" : subject;
  const own = formOf(tense, who, verb);
  const first = aux.length ? own.aux[0] : own.help ?? help;
  return [`Yes, ${low(who)} ${first}.`, `No, ${first === "am" ? "I'm not" : `${low(who)} ${no[first]}`}.`];
}

// How each tense is made, in school notation.
export const formulas = {
  "present.simple": ["V1 / V1 + s", "do / does + not + V1", "Do / Does + … + V1?"], "present.continuous": ["am / is / are + V-ing", "am / is / are + not + V-ing", "Am / Is / Are + … + V-ing?"],
  "present.perfect": ["have / has + V3", "have / has + not + V3", "Have / Has + … + V3?"], "present.perfectContinuous": ["have / has + been + V-ing", "have / has + not + been + V-ing", "Have / Has + … + been + V-ing?"],
  "past.simple": ["V2", "did + not + V1", "Did + … + V1?"], "past.continuous": ["was / were + V-ing", "was / were + not + V-ing", "Was / Were + … + V-ing?"],
  "past.perfect": ["had + V3", "had + not + V3", "Had + … + V3?"], "past.perfectContinuous": ["had + been + V-ing", "had + not + been + V-ing", "Had + … + been + V-ing?"],
  "future.simple": ["will + V1", "will + not + V1", "Will + … + V1?"], "future.continuous": ["will + be + V-ing", "will + not + be + V-ing", "Will + … + be + V-ing?"],
  "future.perfect": ["will + have + V3", "will + not + have + V3", "Will + … + have + V3?"], "future.perfectContinuous": ["will + have + been + V-ing", "will + not + have + been + V-ing", "Will + … + have + been + V-ing?"],
};

// --- Practice -------------------------------------------------------------
const pick = (list, random) => list[Math.floor(random() * list.length)];
const mixed = (list, random) => { const out = [...list]; for (let n = out.length - 1; n > 0; n -= 1) { const m = Math.floor(random() * (n + 1)); [out[n], out[m]] = [out[m], out[n]]; } return out; };
const phrase = (tense, subject, verb) => { const { aux, form } = formOf(tense, subject, verb); return [...aux, form].join(" "); };
// "form": the tense is named and its form is looked for, so only one answer can be right.
// "name": the sentence is there and its tense is looked for.
export function makeQuestion(level, random = Math.random) {
  const pool = level === "basic" ? basic : tenseIds;
  const tense = pick(pool, random);
  const verb = pick(verbIds, random);
  const subject = pick(subjectIds.filter((id) => id !== "it" || verbs[verb].it), random);
  const kind = random() < 0.6 ? "form" : "name";
  return { kind, tense, subject, verb, options: optionsFor({ kind, tense, subject, verb }, pool, random) };
}
export const rightOf = (q) => (q.kind === "name" ? q.tense : phrase(q.tense, q.subject, q.verb));
function optionsFor(q, pool, random) {
  const right = rightOf(q);
  if (q.kind === "name") return mixed([right, ...mixed(pool.filter((id) => id !== right), random).slice(0, 3)], random);
  const v = verbs[q.verb];
  const other = third(q.subject) ? "they" : "she";
  const wrong = new Set([
    // The form for somebody else, the same helper with another form, and other tenses.
    phrase(q.tense, other, q.verb),
    ...[v.base, v.past, v.done, v.ing].map((form) => [...formOf(q.tense, q.subject, q.verb).aux, form].join(" ")),
  ]);
  wrong.delete(right);
  // Two tenses more, or as many as it takes: several forms of "read" are written the same.
  mixed(pool.filter((id) => id !== q.tense), random).forEach((id, n) => { const one = phrase(id, q.subject, q.verb); if (one !== right && (n < 2 || wrong.size < 3)) wrong.add(one); });
  return mixed([right, ...mixed([...wrong], random).slice(0, 3)], random);
}
export const goodQuestion = (q) => Boolean(q) && ["form", "name"].includes(q.kind) && tenseIds.includes(q.tense) && subjectIds.includes(q.subject) && verbIds.includes(q.verb)
  && Array.isArray(q.options) && q.options.length === 4 && new Set(q.options).size === 4 && q.options.every((one) => typeof one === "string" && one.length < 60 && (q.kind === "form" || tenseIds.includes(one))) && q.options.includes(rightOf(q));
