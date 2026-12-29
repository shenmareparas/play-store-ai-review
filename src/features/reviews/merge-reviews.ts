import type { Review } from "@/types/play-store";

export const cleanAuthorName = (name?: string): string => {
  if (!name) return "Google Play User";
  const trimmed = name.trim();
  if (
    !trimmed ||
    trimmed.startsWith("com.") ||
    /^[a-z]{2}(-[a-z0-9]{2,4})?$/i.test(trimmed)
  ) {
    return "Google Play User";
  }
  return trimmed;
};

export const getReviewSignature = (r: Review): string => {
  return `${r.authorName}_${r.reviewText.trim()}_${r.reviewDate.substring(0, 10)}`;
};

export const mergeReviewRecords = (
  existingReviews: Review[],
  incomingReviews: Review[] = [],
): Review[] => {
  const map = new Map<string, Review>();
  const signatureMap = new Map<string, string>();

  // Load existing reviews into maps
  existingReviews.forEach((rawItem) => {
    const r = { ...rawItem, authorName: cleanAuthorName(rawItem.authorName) };
    const sig = getReviewSignature(r);
    map.set(r.id, r);
    signatureMap.set(sig, r.id);
  });

  // Merge incoming reviews respecting dual-key deduplication
  incomingReviews.forEach((rawItem) => {
    const r = { ...rawItem, authorName: cleanAuthorName(rawItem.authorName) };
    const sig = getReviewSignature(r);
    const existingIdBySig = signatureMap.get(sig);
    const synthetic =
      r.id.startsWith("rev-") || existingIdBySig?.startsWith("rev-");
    const targetId = map.has(r.id)
      ? r.id
      : synthetic
        ? existingIdBySig
        : undefined;

    if (targetId && map.has(targetId)) {
      const existing = map.get(targetId)!;
      const id = targetId.startsWith("rev-") ? r.id : targetId;
      if (id !== targetId) map.delete(targetId);
      signatureMap.set(sig, id);
      map.set(id, {
        ...existing,
        ...r,
        id,
        translatedText: r.translatedText || existing.translatedText,
        originalLanguage: r.originalLanguage || existing.originalLanguage,
        aiReply: existing.aiReply || r.aiReply,
        pushedReply: existing.pushedReply || r.pushedReply,
        status:
          existing.pushedReply ||
          r.pushedReply ||
          existing.status === "REPLIED" ||
          r.status === "REPLIED"
            ? "REPLIED"
            : existing.status,
      });
    } else {
      map.set(r.id, r);
      signatureMap.set(sig, r.id);
    }
  });

  return Array.from(map.values());
};
