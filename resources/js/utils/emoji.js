// The emoji pictures in /public/emoji are Microsoft's Fluent Emoji (3D style, MIT licence),
// one 160px WebP per emoji, named by code point: 👍 → /emoji/1f44d.webp. Using our own
// pictures means an emoji looks the same on every board, tablet and browser.
export const emojiSrc = (emoji) => `/emoji/${[...emoji].filter((char) => char !== "️").map((char) => char.codePointAt(0).toString(16)).join("-")}.webp`;
