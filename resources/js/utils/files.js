// PDFs and presentations kept on this device, by name. A paired device that does not have
// one yet asks the room for it (pair.js → fetchFile).
const address = (name) => `/ftt-file/${encodeURIComponent(name)}`;
const store = async () => window.caches?.open("ftt-files").catch(() => null);

export async function keepFile(name, data) {
  await (await store())?.put(address(name), new Response(data)).catch(() => {});
}

export async function cachedFile(name) {
  const found = await (await store())?.match(address(name));
  return found ? new Uint8Array(await found.arrayBuffer()) : null;
}

// A name for a file added on a device that is not paired.
export const localName = (extension) => `${[...crypto.getRandomValues(new Uint8Array(20))].map((n) => n.toString(16).padStart(2, "0")).join("")}.${extension}`;
