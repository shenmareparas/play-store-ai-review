import { useRef, useEffect, useState } from "react";
// Collapse typing bursts into one snapshot, flushing before navigation or package changes.
export function usePersistedValue(key: string, value: unknown, delay = 0) {
  const [failed, setFailed] = useState(false);
  const pending = useRef<(() => void) | null>(null);
  useEffect(() => {
    const flush = () => pending.current?.();
    const visibility = () => {
      if (document.hidden) flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      flush();
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  useEffect(() => {
    function save() {
      if (pending.current !== save) return;
      try {
        localStorage.setItem(key, JSON.stringify(value));
        pending.current = null;
        setFailed(false);
      } catch {
        setFailed(true);
      }
    }
    pending.current = save;
    const timer = window.setTimeout(save, delay);
    return () => window.clearTimeout(timer);
  }, [key, value, delay]);
  return failed;
}
