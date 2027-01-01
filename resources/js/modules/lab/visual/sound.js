// Small checks for contents that come from a file or from another device.
export const isText = (v, max = 400) => typeof v === "string" && v.length <= max;
export const isNum = (v, min = -1e6, max = 1e6) => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
export const isInt = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
export const isList = (v, max, each) => Array.isArray(v) && v.length <= max && v.every(each);
export const isId = (v) => typeof v === "string" && /^[\w-]{1,24}$/.test(v);
export const isColor = (v) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
// Pictures are only ever the data addresses pickPicture makes: nothing is fetched.
export const isPic = (v) => v === null || (typeof v === "string" && v.length <= 720000 && /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(v));
export const uniqueIds = (list) => new Set(list.map((one) => one.id)).size === list.length;
export const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
export const round = (v, digits = 1) => Number(v.toFixed(digits));
export const makeId = () => Math.random().toString(36).slice(2, 9).padEnd(5, "0");

export function shuffled(list, random = Math.random) {
  const out = [...list];
  for (let n = out.length - 1; n > 0; n -= 1) {
    const m = Math.floor(random() * (n + 1));
    [out[n], out[m]] = [out[m], out[n]];
  }
  return out;
}
// Shuffled, and not by chance as it was (unless there is no other way).
export function mixed(list, random = Math.random) {
  if (new Set(list).size < 2) return [...list];
  for (let n = 0; n < 20; n += 1) {
    const out = shuffled(list, random);
    if (out.some((one, at) => one !== list[at])) return out;
  }
  return [...list.slice(1), list[0]];
}
