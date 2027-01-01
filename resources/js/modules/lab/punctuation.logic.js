// A sentence taken apart into words and the places where a mark may stand.
export const MARKS = [".", ",", "?", "!", ":", ";", "'", "“", "”", "…"];
// [{ word } | { slot: number, answer: mark | null }], `near`: no space before it.
export function partsOf(sentence) {
  const out = [];
  let slot = 0;
  const put = (answer, near) => { out.push({ slot, answer, near }); slot += 1; };
  for (const chunk of sentence.split(" ")) {
    let first = true;
    let text = "";
    const flush = () => { if (text) { out.push({ word: text, near: !first }); first = false; text = ""; } };
    for (const letter of chunk) {
      if (MARKS.includes(letter)) { flush(); put(letter, !first); first = false; } else text += letter;
    }
    const ends = !text;
    flush();
    // A place that should stay empty.
    if (!ends) put(null, true);
  }
  return out;
}
export const answersOf = (sentence) => Object.fromEntries(partsOf(sentence).filter((part) => part.answer).map((part) => [part.slot, part.answer]));
// What was put in, against the sentence: { right, wrong: [slots], missing: [slots] }.
export function marksCheck(sentence, placed) {
  const parts = partsOf(sentence).filter((part) => part.slot !== undefined);
  const wrong = parts.filter((part) => placed[part.slot] && placed[part.slot] !== part.answer).map((part) => part.slot);
  const missing = parts.filter((part) => part.answer && !placed[part.slot]).map((part) => part.slot);
  return { wrong, missing, right: !wrong.length && !missing.length };
}
// The sentence with the marks it has now, for reading it aloud.
export const spoken = (sentence, placed) => partsOf(sentence).reduce((text, part) => `${text}${part.near || !text ? "" : " "}${part.word ?? placed[part.slot] ?? ""}`, "");
