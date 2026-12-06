import { useEffect, useState } from "react";

// pdf.js is loaded only when a PDF is opened, so it never slows down the board.
// The legacy build also works on the older browsers many classroom boards ship with.
let pdfjs = null;
export const loadPdfjs = async () => {
  if (!pdfjs) {
    const [lib, worker] = await Promise.all([
      import("pdfjs-dist/legacy/build/pdf.min.mjs"),
      import("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url"),
    ]);
    lib.GlobalWorkerOptions.workerSrc = worker.default;
    pdfjs = lib;
  }
  return pdfjs;
};

export const ZOOMS = [1, 1.25, 1.5, 2, 3];

// Draws a page into the canvas to fit the frame's width, so resizing enlarges it.
export function usePdfPage(doc, page, zoom, frameRef, canvasRef) {
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(frame);
    return () => observer.disconnect();
  }, [doc, frameRef]);

  useEffect(() => {
    if (!doc || !width) return;
    let task;
    let cancelled = false;
    doc.getPage(page).then((pdfPage) => {
      if (cancelled) return;
      const base = pdfPage.getViewport({ scale: 1 });
      const scale = (width / base.width) * (ZOOMS[zoom] ?? 1);
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const viewport = pdfPage.getViewport({ scale: scale * ratio });
      const canvas = canvasRef.current;
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      canvas.style.width = `${Math.floor(viewport.width / ratio)}px`;
      task = pdfPage.render({ canvasContext: canvas.getContext("2d"), viewport });
      task.promise.catch(() => {});
    });
    return () => {
      cancelled = true;
      task?.cancel();
    };
  }, [doc, page, width, zoom, canvasRef]);
}
