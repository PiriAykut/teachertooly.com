// What leaves a tool: a picture, a PDF, paper, a file.

export function download(name, data, type = "application/octet-stream") {
  const url = typeof data === "string" && data.startsWith("data:") ? data : URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  if (!url.startsWith("data:")) setTimeout(() => URL.revokeObjectURL(url), 10000);
}
export const fileName = (name, extension) => `${(name || "teachertooly").replace(/[\\/:*?"<>|]+/g, " ").trim().slice(0, 80) || "teachertooly"}.${extension}`;

const visible = (node) => !(node.dataset && "noprint" in node.dataset);

export async function pictureOf(node, { ratio = 2, kind = "png" } = {}) {
  const { toBlob, toJpeg } = await import("html-to-image");
  const options = { pixelRatio: ratio, backgroundColor: "#ffffff", filter: visible, cacheBust: false };
  return kind === "jpeg" ? toJpeg(node, { ...options, quality: 0.92 }) : toBlob(node, options);
}

// A PDF with one picture on each page. `pages`: [{ jpeg: data URL, width, height }] with the
// page's size in points (A4 is 595 × 842).
export function pdfOf(pages) {
  const encoder = new TextEncoder();
  const parts = [];
  const offsets = [];
  let length = 0;
  const add = (data) => {
    const bytes = typeof data === "string" ? encoder.encode(data) : data;
    parts.push(bytes);
    length += bytes.length;
  };
  const object = (n, head, body) => {
    offsets[n] = length;
    add(`${n} 0 obj\n${head}\n`);
    if (body) {
      add("stream\n");
      add(body);
      add("\nendstream\n");
    }
    add("endobj\n");
  };
  add("%PDF-1.4\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, n) => `${3 + n * 3} 0 R`).join(" ")}] >>`);
  pages.forEach(({ jpeg, width, height }, n) => {
    const bytes = Uint8Array.from(atob(jpeg.split(",")[1]), (char) => char.charCodeAt(0));
    const size = jpegSize(bytes);
    const at = 3 + n * 3;
    const draw = encoder.encode(`q ${width} 0 0 ${height} 0 0 cm /P Do Q`);
    object(at, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Contents ${at + 1} 0 R /Resources << /XObject << /P ${at + 2} 0 R >> >> >>`);
    object(at + 1, `<< /Length ${draw.length} >>`, draw);
    object(at + 2, `<< /Type /XObject /Subtype /Image /Width ${size.width} /Height ${size.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>`, bytes);
  });
  const table = length;
  const count = 3 + pages.length * 3;
  add(`xref\n0 ${count}\n0000000000 65535 f \n${Array.from({ length: count - 1 }, (_, n) => `${String(offsets[n + 1]).padStart(10, "0")} 00000 n \n`).join("")}`);
  add(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF`);
  return new Blob(parts, { type: "application/pdf" });
}
// The size a JPEG says it has (its start-of-frame marker).
export function jpegSize(bytes) {
  let at = 2;
  while (at < bytes.length) {
    const marker = bytes[at + 1];
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { height: (bytes[at + 5] << 8) | bytes[at + 6], width: (bytes[at + 7] << 8) | bytes[at + 8] };
    at += 2 + ((bytes[at + 2] << 8) | bytes[at + 3]);
  }
  return { width: 1, height: 1 };
}

// Sheets as they are on screen, onto paper: a copy beside the page is all that prints.
export function printSheets(sheets, landscape = false) {
  const root = document.createElement("div");
  root.className = "print-root";
  const style = document.createElement("style");
  style.textContent = `@page { size: A4 ${landscape ? "landscape" : "portrait"}; margin: 0; }`;
  root.append(style, ...[...sheets].map((sheet) => {
    const copy = sheet.cloneNode(true);
    copy.style.transform = "";
    return copy;
  }));
  document.body.append(root);
  document.documentElement.classList.add("printing");
  const done = () => {
    document.documentElement.classList.remove("printing");
    root.remove();
    window.removeEventListener("afterprint", done);
  };
  window.addEventListener("afterprint", done);
  // A moment for the copy to be laid out. Some tablets never say that printing ended.
  setTimeout(() => {
    window.print();
    setTimeout(done, 60000);
  }, 50);
}
export async function pdfSheets(sheets, landscape = false) {
  const pages = [];
  for (const sheet of sheets) {
    const kept = sheet.style.transform;
    sheet.style.transform = "none";
    try {
      pages.push({ jpeg: await pictureOf(sheet, { kind: "jpeg" }), width: landscape ? 842 : 595, height: landscape ? 595 : 842 });
    } finally {
      sheet.style.transform = kept;
    }
  }
  return pdfOf(pages);
}
