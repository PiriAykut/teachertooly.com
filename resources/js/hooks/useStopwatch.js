import { useEffect, useState } from "react";
import { serverNow } from "../pair";

export default function useStopwatch(resolution = 100) {
  const [startedAt, setStartedAt] = useState(null);
  const [accumulated, setAccumulated] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const running = startedAt !== null;
  // The same start as a clock time, for paired devices.
  const [since, setSince] = useState(null);

  useEffect(() => {
    if (startedAt === null) return;
    const tick = () => setElapsed(accumulated + performance.now() - startedAt);
    const interval = setInterval(tick, resolution);
    return () => clearInterval(interval);
  }, [startedAt, accumulated, resolution]);

  const toggle = () => {
    if (running) {
      const time = accumulated + performance.now() - startedAt;
      setAccumulated(time);
      setElapsed(time);
      setStartedAt(null);
      setSince(null);
    } else {
      setStartedAt(performance.now());
      setSince(serverNow());
    }
  };

  const reset = () => {
    setSince(null);
    setStartedAt(null);
    setAccumulated(0);
    setElapsed(0);
  };

  const restore = (shared) => {
    setSince(shared.since);
    setAccumulated(shared.accumulated);
    setStartedAt(shared.since === null ? null : performance.now() - (serverNow() - shared.since));
    if (shared.since === null) setElapsed(shared.accumulated);
  };

  return { elapsed, running, toggle, reset, shared: { since, accumulated }, restore };
}
