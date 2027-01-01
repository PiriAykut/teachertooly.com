// Eight switches: a byte.
export const WEIGHTS = [128, 64, 32, 16, 8, 4, 2, 1];
export const bitsOf = (value) => WEIGHTS.map((weight) => Math.floor(value / weight) % 2 === 1);
export const textOf = (value) => value.toString(2).padStart(8, "0");
export const hexOf = (value) => value.toString(16).toUpperCase().padStart(2, "0");
// Letters that fit in one byte (ASCII, and Ç Ö Ü … of Latin-1); others are left out.
export const MOST = 8;
export const fits = (letter) => { const code = letter.codePointAt(0); return (code >= 32 && code < 127) || (code > 160 && code < 256 && code !== 173); };
export const wordOf = (text) => [...String(text)].filter(fits).slice(0, MOST).join("");
export const charOf = (value) => (value === 32 ? "␣" : fits(String.fromCharCode(value)) ? String.fromCharCode(value) : "");
// Dividing by two again and again: [number, half, rest].
export const halves = (value) => { const out = []; for (let n = value; n > 0; n = Math.floor(n / 2)) out.push([n, Math.floor(n / 2), n % 2]); return out; };
