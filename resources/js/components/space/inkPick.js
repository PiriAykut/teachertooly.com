// The drawing is one picture, so a "line" is found in it: all the ink that touches the spot
// tapped. That works for any stroke, also those drawn before the page was last opened.
// Coordinates are in the picture's own pixels.
export default function inkAt(canvas, x, y, reach) {
  const { width, height } = canvas;
  const data = canvas.getContext("2d").getImageData(0, 0, width, height).data;
  const inked = (i) => data[i * 4 + 3] > 12;

  // The inked pixel nearest to the tap, within a fingertip.
  let seed = -1;
  let best = reach * reach + 1;
  for (let py = Math.max(0, Math.floor(y - reach)); py <= Math.min(height - 1, y + reach); py++) {
    for (let px = Math.max(0, Math.floor(x - reach)); px <= Math.min(width - 1, x + reach); px++) {
      const far = (px - x) ** 2 + (py - y) ** 2;
      if (far < best && data[(py * width + px) * 4 + 3] > 60) {
        best = far;
        seed = py * width + px;
      }
    }
  }
  if (seed < 0) return null;

  const seen = new Uint8Array(width * height);
  const found = [seed];
  seen[seed] = 1;
  let left = width;
  let top = height;
  let right = 0;
  let bottom = 0;
  for (let n = 0; n < found.length; n++) {
    const px = found[n] % width;
    const py = (found[n] - px) / width;
    left = Math.min(left, px);
    right = Math.max(right, px);
    top = Math.min(top, py);
    bottom = Math.max(bottom, py);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = px + dx;
        const ny = py + dy;
        const i = ny * width + nx;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height || seen[i] || !inked(i)) continue;
        seen[i] = 1;
        found.push(i);
      }
    }
  }

  // A mask of exactly that ink, a pixel wider so no faint edge stays behind.
  const box = { x: left - 1, y: top - 1, width: right - left + 3, height: bottom - top + 3 };
  const exact = document.createElement("canvas");
  exact.width = box.width;
  exact.height = box.height;
  const pixels = exact.getContext("2d").createImageData(box.width, box.height);
  for (const i of found) {
    const px = i % width;
    pixels.data[(((i - px) / width - box.y) * box.width + px - box.x) * 4 + 3] = 255;
  }
  exact.getContext("2d").putImageData(pixels, 0, 0);
  const mask = document.createElement("canvas");
  mask.width = box.width;
  mask.height = box.height;
  for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) mask.getContext("2d").drawImage(exact, dx, dy);
  return { ...box, mask };
}
