import { usePersistedValue } from "./use-persisted-value";
import {
  loadPackageReviews,
  loadPackageNotes,
  readStoredValue,
  reviewStorageKey,
} from "./workspace-storage";
import { useState } from "react";
import { Review } from "@/types/play-store";
import { mergeReviewRecords } from "@/features/reviews/merge-reviews";

export function useWorkspace(packageName: string) {
  const key = reviewStorageKey(packageName);
  const [reviews, setReviews] = useState(() => loadPackageReviews(packageName));
  const [notes, setNotes] = useState(() => loadPackageNotes(packageName));
  const [sync, setSync] = useState(() =>
    readStoredValue<Record<string, string>>(key + ":sync", {}),
  );
  const reviewError = usePersistedValue(key, reviews, 300);
  const notesError = usePersistedValue(key + ":notes", notes);
  const syncError = usePersistedValue(key + ":sync", sync);
  const error = reviewError || notesError || syncError;
  function mergeReviews(rows: Review[], source: Review["source"]) {
    setReviews((prev) =>
      mergeReviewRecords(
        prev,
        rows.map((r) => ({ ...r, source })),
      ),
    );
    if (source)
      setSync((prev) => ({ ...prev, [source]: new Date().toISOString() }));
  }
  function updateReview(id: string, update: (review: Review) => Review) {
    setReviews((rows) => rows.map((r) => (r.id === id ? update(r) : r)));
  }
  return { reviews, notes, setNotes, mergeReviews, updateReview, sync, error };
}
