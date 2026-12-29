import type { Review, ReleasePatchNote } from "@/types/play-store";
import { mergeReviewRecords } from "@/features/reviews/merge-reviews";
import {
  PLAYSTORE_STORAGE_KEYS as STORAGE_KEYS,
  type PlayStoreConfig,
} from "@/types/play-store";
export function readStoredValue<T>(
  key: string,
  fallback: T,
  legacy?: string,
): T {
  if (typeof localStorage === "undefined") return fallback;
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
export function loadWorkspaceConfig(): PlayStoreConfig {
  const config = readStoredValue<PlayStoreConfig>(
    STORAGE_KEYS.CONFIG,
    {
      packageName: process.env.NEXT_PUBLIC_DEFAULT_PACKAGE_NAME || "",
      appName: "Play Store",
      geminiApiKey: "",
      autoGenerateOnFetch: false,
      replyTone: "Empathetic & Friendly",
      isMockMode: false,
    },
    STORAGE_KEYS.LEGACY_CONFIG,
  );
  if (
    typeof localStorage !== "undefined" &&
    localStorage.getItem("reviews:owner") === null
  )
    localStorage.setItem("reviews:owner", config.packageName);
  return config;
}

export const reviewStorageKey = (packageName: string) =>
  "reviews:v2:" + packageName;
export function saveWorkspaceConfig(
  config: PlayStoreConfig,
  values: Partial<PlayStoreConfig>,
  confirmCopy: (message: string) => boolean,
) {
  const next = { ...config, ...values };
  next.packageName = next.packageName.trim();
  if (
    !config.packageName &&
    next.packageName &&
    !localStorage.getItem(reviewStorageKey(next.packageName))
  ) {
    const rows = localStorage.getItem(reviewStorageKey(""));
    if (
      rows &&
      rows !== "[]" &&
      confirmCopy(
        "Copy these unassigned reviews to " +
          next.packageName +
          "? Only continue if they belong to this app.",
      )
    ) {
      localStorage.setItem(reviewStorageKey(next.packageName), rows);
    }
  }
  localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(next));
  return next;
}

function canMigrate(packageName: string, key: string) {
  return (
    typeof localStorage !== "undefined" &&
    localStorage.getItem("reviews:owner") === packageName &&
    !localStorage.getItem(key)
  );
}
export function loadPackageReviews(packageName: string) {
  const key = reviewStorageKey(packageName);
  if (canMigrate(packageName, key))
    return mergeReviewRecords(
      readStoredValue<Review[]>(
        STORAGE_KEYS.REVIEWS,
        [],
        STORAGE_KEYS.LEGACY_REVIEWS,
      ),
    );
  return readStoredValue<Review[]>(key, []);
}
export function loadPackageNotes(packageName: string) {
  const key = reviewStorageKey(packageName) + ":notes";
  if (canMigrate(packageName, key))
    return readStoredValue<ReleasePatchNote[]>(
      STORAGE_KEYS.PATCHNOTES,
      [],
      STORAGE_KEYS.LEGACY_PATCHNOTES,
    );
  return readStoredValue<ReleasePatchNote[]>(key, []);
}
