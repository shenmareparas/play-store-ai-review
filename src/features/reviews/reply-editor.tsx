import { Send, Sparkles } from "lucide-react";
import type { Review } from "@/types/play-store";
import type { useReplyActions } from "./use-reply-actions";
import { getReplyText, MAX_REPLY_LENGTH } from "./review-queries";

type ReplyEditorProps = ReturnType<typeof useReplyActions> & {
  review: Review;
  packageName: string;
  instruction: string;
  onInstructionChange: (value: string) => void;
  updateReview: (id: string, update: (review: Review) => Review) => void;
};
export function ReplyEditor({
  review,
  packageName,
  instruction,
  onInstructionChange,
  updateReview,
  actionLabel,
  generateDrafts,
  publishReply,
}: ReplyEditorProps) {
  const text = getReplyText(review);
  return (
    <>
      <h2>Developer reply</h2>
      <textarea
        aria-label="Reply"
        disabled={!!actionLabel}
        value={text}
        placeholder="Write your reply or generate a draft…"
        onChange={(e) => {
          const value = e.currentTarget.value;
          updateReview(review.id, (old) => ({ ...old, draft: value }));
        }}
      />
      <div className="row strip">
        <small>
          {review.aiReply?.model} {review.aiReply?.fallbackReason}
        </small>
        <span
          className={text.length > MAX_REPLY_LENGTH ? "text-destructive" : ""}
        >
          {text.length} / {MAX_REPLY_LENGTH}
        </span>
      </div>
      {text === review.aiReply?.text && <p>{review.aiReply.translatedText}</p>}
      {review.failure && <p role="alert">{review.failure}</p>}
      <input
        className="control w-full"
        aria-label="Instruct AI (optional)"
        placeholder="Instruct AI (optional)"
        value={instruction}
        onChange={(e) => onInstructionChange(e.target.value)}
      />
      <div className="row edits">
        {text &&
          ["Shorter", "Friendlier", "Professional", "Empathetic"].map((t) => (
            <button
              className="control"
              disabled={!!actionLabel}
              key={t}
              onClick={() =>
                generateDrafts(
                  [review],
                  instruction +
                    " " +
                    t +
                    `, within ${MAX_REPLY_LENGTH} characters`,
                )
              }
            >
              {t}
            </button>
          ))}
        {review.previous !== undefined && (
          <button
            disabled={!!actionLabel}
            onClick={() =>
              updateReview(review.id, (old) => ({
                ...old,
                draft: old.previous,
                previous: text,
              }))
            }
          >
            Undo rewrite
          </button>
        )}
      </div>
      <div className="row strip">
        <button
          className="control"
          disabled={!!actionLabel}
          onClick={() => generateDrafts([review], instruction)}
        >
          <Sparkles />
          {actionLabel || (text ? "Regenerate" : "Generate draft")}
        </button>
        {review.status !== "REPLIED" && (
          <button
            disabled={!!actionLabel}
            onClick={() =>
              updateReview(review.id, (old) => ({
                ...old,
                status: old.status === "DISMISSED" ? "PENDING" : "DISMISSED",
              }))
            }
          >
            {review.status === "DISMISSED" ? "Restore" : "Dismiss"}
          </button>
        )}
        <button
          className="control primaryAction"
          disabled={
            !!actionLabel ||
            !text.trim() ||
            text.length > MAX_REPLY_LENGTH ||
            text === review.pushedReply?.text ||
            !packageName ||
            review.status === "DISMISSED"
          }
          onClick={() => publishReply(review)}
        >
          <Send />
          Publish reply
        </button>
      </div>
      {!packageName && <p>Save a package in Settings to publish.</p>}
    </>
  );
}
