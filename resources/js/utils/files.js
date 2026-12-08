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

// A picked file's contents; `onPart` hears how much has been read (0 to 1).
export const readBytes = (file, onPart) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onprogress = (event) => event.lengthComputable && onPart?.(event.loaded / event.total);
  reader.onload = () => resolve(new Uint8Array(reader.result));
  reader.onerror = () => reject(reader.error);
  reader.readAsArrayBuffer(file);
});

// Lets the screen draw (a "preparing" message) before work that holds it up.
export const painted = () => new Promise((resolve) => {
  const go = () => setTimeout(resolve, 0);
  requestAnimationFrame(go);
  setTimeout(go, 100);
});

// A name for a file added on a device that is not paired.
export const localName = (extension) => `${[...crypto.getRandomValues(new Uint8Array(20))].map((n) => n.toString(16).padStart(2, "0")).join("")}.${extension}`;
