import { useEffect } from "react";

// Whatever was just put on the board, or just touched, lies on top of the rest, so nothing
// new opens hidden under something older. The order lasts until the page is reloaded.
export default function useBringToFront(boardRef, loaded) {
  useEffect(() => {
    const board = boardRef.current;
    if (!board || !loaded) return undefined;
    const order = [];
    const raise = (element) => {
      const at = order.indexOf(element);
      if (at >= 0) order.splice(at, 1);
      order.push(element);
      for (let i = order.length - 1; i >= 0; i--) if (!order[i].isConnected) order.splice(i, 1);
      // Under the drawing (z 18), which in turn is under the open tools (20 and up).
      order.forEach((item, i) => { item.style.zIndex = Math.max(7, 17 - (order.length - 1 - i)); });
    };
    // The curtain and the rulers have their own place, above the drawing.
    const kept = ".board-widget:not(.curtain, .measure)";
    const down = (event) => {
      const widget = event.target.closest?.(kept);
      if (widget) raise(widget);
    };
    board.addEventListener("pointerdown", down, true);
    // What the board is loading with is not "new".
    let watching = false;
    const settled = setTimeout(() => { watching = true; }, 1500);
    const observer = new MutationObserver((changes) => {
      if (!watching) return;
      for (const { addedNodes } of changes) {
        for (const node of addedNodes) if (node.matches?.(kept)) raise(node);
      }
    });
    observer.observe(board, { childList: true, subtree: true });
    return () => {
      clearTimeout(settled);
      observer.disconnect();
      board.removeEventListener("pointerdown", down, true);
    };
  }, [boardRef, loaded]);
}
