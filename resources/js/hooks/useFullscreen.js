import { useEffect, useRef, useState } from "react";

// One element on the whole screen (a tool with its buttons), and back.
export default function useFullscreen() {
  const ref = useRef(null);
  const [full, setFull] = useState(false);
  useEffect(() => {
    const follow = () => setFull(Boolean(ref.current) && document.fullscreenElement === ref.current);
    document.addEventListener("fullscreenchange", follow);
    return () => document.removeEventListener("fullscreenchange", follow);
  }, []);
  const toggle = () => {
    if (document.fullscreenElement === ref.current) return document.exitFullscreen().catch(() => {});
    return ref.current?.requestFullscreen?.().catch(() => {});
  };
  return { ref, full, toggle };
}
