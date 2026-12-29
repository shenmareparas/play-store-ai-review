import { useEffect, useState, useRef } from "react";
import {
  PLAYSTORE_STORAGE_KEYS as K,
  PlayStoreConfig,
  Review,
  ReleasePatchNote,
} from "@/types/playstore";
import { deduplicateReviews } from "@/lib/reviewDedupe";

export function read<T>(key: string, fallback: T, legacy?: string): T {
  const value =
    localStorage.getItem(key) ?? (legacy ? localStorage.getItem(legacy) : null);
  if (!value) return fallback;
  try {
    return JSON.parse(value) ?? fallback;
  } catch {
    // Keep the original recoverable before replacing a malformed cache.
    localStorage.setItem(key + ":invalid:" + Date.now(), value);
    return fallback;
  }
}
export function initialConfig(): PlayStoreConfig {
  const config = read<PlayStoreConfig>(
    K.CONFIG,
    {
      packageName: process.env.NEXT_PUBLIC_DEFAULT_PACKAGE_NAME || "",
      appName: "Play Store",
      geminiApiKey: "",
      autoGenerateOnFetch: false,
      replyTone: "Empathetic & Friendly",
      isMockMode: false,
    },
    K.LEGACY_CONFIG,
  );
  if (localStorage.getItem("reviews:owner") === null)
    localStorage.setItem("reviews:owner", config.packageName);
  return config;
}
export function useWorkspace(pkg: string) {
  const key = "reviews:v2:" + pkg;
  const migrate = localStorage.getItem("reviews:owner") === pkg;
  const [reviews, setReviews] = useState<Review[]>(() =>
    read(
      key,
      migrate && !localStorage.getItem(key)
        ? deduplicateReviews(read(K.REVIEWS, [], K.LEGACY_REVIEWS))
        : [],
    ),
  );
  const [notes, setNotes] = useState<ReleasePatchNote[]>(() =>
    read(
      key + ":notes",
      migrate && !localStorage.getItem(key + ":notes")
        ? read(K.PATCHNOTES, [], K.LEGACY_PATCHNOTES)
        : [],
    ),
  );
  const [sync, setSync] = useState<Record<string, string>>(() =>
    read(key + ":sync", {}),
  );
  const reviewError = useSave(key, reviews, 300);
  const notesError = useSave(key + ":notes", notes);
  const syncError = useSave(key + ":sync", sync);
  const error = reviewError || notesError || syncError;
  function mergeReviews(rows: Review[], source: Review["source"]) {
    setReviews((prev) =>
      deduplicateReviews(
        prev,
        rows.map((r) => ({ ...r, source })),
      ),
    );
    if (source)
      setSync((prev) => ({ ...prev, [source]: new Date().toISOString() }));
  }
  function change(id: string, update: (review: Review) => Review) {
    setReviews((rows) => rows.map((r) => (r.id === id ? update(r) : r)));
  }
  return { reviews, notes, setNotes, mergeReviews, change, sync, error };
}
export async function request(route: string, body: object) {
  const res = await fetch("/api/" + route, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok || data.success === false)
    throw Error(data.error || "Request failed. Check your settings and retry.");
  return data;
}

// Collapse typing bursts into one snapshot, flushing before navigation or package changes.
function useSave(key: string, value: unknown, delay = 0) {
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
