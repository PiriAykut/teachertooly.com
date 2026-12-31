// Finding a tool by what is typed. No React Native here.
/** The same letters whatever the case or accent, with the Turkish ı and İ as i. */
const fold = (text: string) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i");

/** Every word typed must be in the text. */
export const matches = (text: string, query: string) => {
  const inside = fold(text);
  return fold(query).split(/\s+/).filter(Boolean).every((word) => inside.includes(word));
};
