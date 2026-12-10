// Makes a teacher's own picture ready for the puzzle: upright, not too long or too tall, and
// small enough to travel to paired devices as one shared value.

const LONGEST = 1280;
const LIMIT = 900000;
const NARROWEST = 0.6;
const WIDEST = 1.8;

const open = async (blob) => {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(blob, { imageOrientation: "from-image" });
    } catch {
      // An old browser, or a kind of picture only <img> reads (SVG).
    }
  }
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
};

// {key, src, w, h}; rejects when the file is not a picture.
export async function puzzlePicture(blob) {
  const image = await open(blob);
  const width = image.width;
  const height = image.height;
  if (!width || !height) throw new Error("not a picture");
  // A very wide or tall picture would give slivers: its middle is used.
  const ratio = Math.min(WIDEST, Math.max(NARROWEST, width / height));
  const cutW = Math.min(width, height * ratio);
  const cutH = Math.min(height, width / ratio);

  let longest = Math.min(LONGEST, Math.max(cutW, cutH));
  let quality = 0.86;
  for (;;) {
    const scale = longest / Math.max(cutW, cutH);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(cutW * scale);
    canvas.height = Math.round(cutH * scale);
    const pen = canvas.getContext("2d");
    pen.fillStyle = "#fff";
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.drawImage(image, (width - cutW) / 2, (height - cutH) / 2, cutW, cutH, 0, 0, canvas.width, canvas.height);
    const src = canvas.toDataURL("image/jpeg", quality);
    if (src.length <= LIMIT) {
      return { key: `${Date.now().toString(36)}-${src.length.toString(36)}`, src, w: canvas.width, h: canvas.height };
    }
    if (quality > 0.6) quality -= 0.1;
    else longest = Math.round(longest * 0.8);
  }
}
