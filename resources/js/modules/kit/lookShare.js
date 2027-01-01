import { useCallback, useEffect, useRef } from "react";
import { publish, getPair, useShared } from "../../pair";

// Where a tool is looked at closer goes to the other screens too, a few times a second while the
// hand moves. `key` null: nothing is shared. The value is sent by the returned tell(value).
const PACE = 140;
export default function useLookShare(key, apply) {
  const last = useRef(null);
  const timer = useRef(null);
  const at = useRef(0);
  useShared(key ?? "look", (value) => { last.current = value; apply(value); }, () => (key ? last.current : null));
  useEffect(() => () => {
    clearTimeout(timer.current);
    timer.current = null;
    // Opened again, the tool starts whole.
    if (key && getPair().room?.is_owner) publish(key, null);
  }, [key]);
  return useCallback((value) => {
    if (!key) return;
    last.current = value;
    if (timer.current) return;
    timer.current = setTimeout(() => { timer.current = null; at.current = Date.now(); publish(key, last.current); }, Math.max(0, PACE - (Date.now() - at.current)));
  }, [key]);
}
