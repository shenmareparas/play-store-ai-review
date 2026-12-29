import { useState } from "react";
import { request } from "@/lib/api-client";
import type {
  PlayStoreConfig,
  ReleasePatchNote,
  Review,
} from "@/types/play-store";
import { getReplyText, MAX_REPLY_LENGTH } from "./review-queries";
const DRAFT_CONCURRENCY = 4;
type ReplyActionsOptions = {
  config: PlayStoreConfig;
  notes: ReleasePatchNote[];
  updateReview: (id: string, update: (review: Review) => Review) => void;
  showToast: (message: string) => void;
  clearSelection: () => void;
};
export function useReplyActions({
  config,
  notes,
  updateReview,
  showToast,
  clearSelection,
}: ReplyActionsOptions) {
  const [actionLabel, setActionLabel] = useState("");
  async function generateDrafts(list: Review[], direction = "") {
    if (actionLabel || !list.length) return;
    let failed = 0;
    setActionLabel("Drafting…");
    try {
      for (let i = 0; i < list.length; i += DRAFT_CONCURRENCY) {
        setActionLabel("Drafting " + (i + 1) + " / " + list.length);
        await Promise.all(
          list.slice(i, i + DRAFT_CONCURRENCY).map(async (item) => {
            const { reviewText, rating, authorName, metadata } = item;
            const before = getReplyText(item);
            try {
              const data = await request("generate-reply", {
                reviewText,
                rating,
                authorName,
                metadata,
                patchNotes: notes,
                replyTone: config.replyTone,
                customSystemPrompt: config.customSystemPrompt,
                apiKey: config.geminiApiKey,
                model: config.geminiModel,
                additionalInstructions:
                  direction + (before ? "\nRevise this draft: " + before : ""),
              });
              if (!data.replyText) throw Error("No draft returned");
              updateReview(item.id, (old) =>
                getReplyText(old) !== before
                  ? old
                  : {
                      ...old,
                      previous: before,
                      draft: data.replyText,
                      failure: undefined,
                      aiReply: {
                        text: data.replyText,
                        translatedText: data.translatedReplyText,
                        generatedAt: new Date().toISOString(),
                        model: data.model,
                        fallbackReason: data.fallbackReason,
                      },
                    },
              );
            } catch (e) {
              failed++;
              updateReview(item.id, (old) => ({ ...old, failure: String(e) }));
            }
          }),
        );
      }
      if (failed)
        showToast(failed + " drafts failed. Open a failed review to retry.");
      clearSelection();
    } finally {
      setActionLabel("");
    }
  }
  async function publishReply(review: Review) {
    const text = getReplyText(review);
    if (
      actionLabel ||
      !text.trim() ||
      text.length > MAX_REPLY_LENGTH ||
      !confirm(
        "Publish publicly to " +
          config.packageName +
          " for " +
          review.authorName +
          "?\n\n" +
          text,
      )
    )
      return;
    setActionLabel("Publishing…");
    try {
      const data = await request("push-reply", {
        packageName: config.packageName,
        serviceAccountJson: config.serviceAccountJson,
        reviewId: review.id,
        replyText: text,
      });
      if (!data.success)
        throw Error("Publication unconfirmed. Sync before retrying.");
      updateReview(review.id, (old) => ({
        ...old,
        status: "REPLIED",
        draft: text,
        failure: undefined,
        pushedReply: { text, pushedAt: data.pushedAt, pushedBy: "Google Play" },
      }));
      showToast("Reply published");
    } catch (e) {
      updateReview(review.id, (old) => ({ ...old, failure: String(e) }));
      showToast("Publication failed. Draft retained.");
    } finally {
      setActionLabel("");
    }
  }
  return { actionLabel, generateDrafts, publishReply };
}
