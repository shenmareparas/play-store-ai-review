import { ReviewFilters } from "./review-filters";
import { ReplyEditor } from "./reply-editor";
import { getReadableLanguageName } from "@/lib/language-names";
import { useMemo, useDeferredValue, useState, useEffect, useRef } from "react";
import { ArrowLeft, ChevronRight, ChevronLeft, Sparkles } from "lucide-react";
import { Review, PlayStoreConfig, ReleasePatchNote } from "@/types/play-store";
import { useReplyActions } from "./use-reply-actions";
import {
  DEFAULT_FILTERS,
  filterReviews,
  getReplyText,
  matchesReviewView,
  type ReviewView,
} from "./review-queries";
const PAGE_SIZE = 40;

type ReviewInboxProps = {
  reviews: Review[];
  view: ReviewView;
  setView: (view: ReviewView) => void;
  config: PlayStoreConfig;
  notes: ReleasePatchNote[];
  updateReview: (id: string, update: (review: Review) => Review) => void;
  showToast: (s: string) => void;
};
export function ReviewInbox({
  reviews,
  view,
  setView,
  config,
  notes,
  updateReview,
  showToast,
}: ReviewInboxProps) {
  const [filterValues, setFilters] = useState(DEFAULT_FILTERS);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeId, setActiveId] = useState("");
  const [page, setPage] = useState(0);
  const { actionLabel, generateDrafts, publishReply } = useReplyActions({
    config,
    notes,
    updateReview,
    showToast,
    clearSelection: () => setSelectedIds([]),
  });
  const [instructionsById, setInstructions] = useState<Record<string, string>>(
    {},
  );
  const root = useRef<HTMLDivElement>(null);
  const filters = useDeferredValue(filterValues);
  const rows = useMemo(
    () => filterReviews(reviews, view, filters),
    [reviews, view, filters],
  );
  const currentPage = Math.max(
    0,
    Math.min(page, Math.ceil(rows.length / PAGE_SIZE) - 1),
  );
  const visibleReviews = rows.slice(
    currentPage * PAGE_SIZE,
    currentPage * PAGE_SIZE + PAGE_SIZE,
  );
  const review =
    visibleReviews.find((item) => item.id === activeId) ?? visibleReviews[0];
  const index = currentPage * PAGE_SIZE + visibleReviews.indexOf(review);

  const instruction = instructionsById[review?.id] ?? "";
  useEffect(() => {
    const active = root.current?.querySelector(".entry[data-active=true]");
    if (activeId && active && root.current?.offsetWidth)
      active.scrollIntoView({ block: "nearest" });
  }, [activeId]);
  function selectReview(i: number) {
    if (rows[i]) {
      setPage(Math.floor(i / PAGE_SIZE));
      setActiveId(rows[i].id);
    }
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        !root.current?.offsetWidth ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey
      )
        return;
      if (e.key === "j") selectReview(index + 1);
      if (e.key === "k") selectReview(index - 1);
      if (e.key === "Escape") setActiveId("");
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  function filter(values: Partial<typeof filterValues>) {
    setFilters({ ...filterValues, ...values });
    setPage(0);
    setActiveId("");
    setSelectedIds([]);
  }
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const draftCandidates = rows.filter(
    (item) =>
      selectedSet.has(item.id) &&
      matchesReviewView(item, "Unanswered") &&
      !getReplyText(item),
  );
  return (
    <div ref={root}>
      <ReviewFilters {...{ reviews, view, setView, filterValues, filter }} />{" "}
      {!review ? (
        <section className="panel">
          No matching reviews. Reset filters to see everything.
        </section>
      ) : (
        <div
          className={
            "split panel " +
            (activeId && activeId === review.id ? "reading" : "")
          }
        >
          <div className="queue">
            <div className="row strip">
              <label>
                <input
                  type="checkbox"
                  checked={visibleReviews.every((x) => selectedSet.has(x.id))}
                  onChange={(e) =>
                    setSelectedIds(
                      e.target.checked
                        ? Array.from(
                            new Set([
                              ...selectedIds,
                              ...visibleReviews.map((x) => x.id),
                            ]),
                          )
                        : selectedIds.filter(
                            (key) => !visibleReviews.some((x) => x.id === key),
                          ),
                    )
                  }
                />{" "}
                {rows.length} reviews
              </label>
              <button
                className="control"
                disabled={!!actionLabel || !draftCandidates.length}
                onClick={() => generateDrafts(draftCandidates)}
              >
                <Sparkles />
                {actionLabel ||
                  "Draft selected (" + draftCandidates.length + ")"}
              </button>
            </div>
            <div className="scrollList" key={currentPage}>
              {visibleReviews.map((item, i) => (
                <div
                  key={item.id}
                  className="entry"
                  data-active={item === review}
                >
                  <input
                    aria-label={"Select " + item.authorName}
                    type="checkbox"
                    checked={selectedSet.has(item.id)}
                    onChange={(e) =>
                      setSelectedIds(
                        e.target.checked
                          ? [...selectedIds, item.id]
                          : selectedIds.filter((x) => x !== item.id),
                      )
                    }
                  />
                  <button
                    onClick={() => selectReview(currentPage * PAGE_SIZE + i)}
                  >
                    <b>{item.authorName}</b>
                    <small>{item.reviewDate.slice(0, 10)}</small>
                    <div>
                      <span className="stars">{"★".repeat(item.rating)}</span> ·{" "}
                      {item.failure
                        ? "Failed"
                        : matchesReviewView(item, "Drafts")
                          ? "Draft"
                          : item.status.toLowerCase()}
                    </div>
                    <p>{item.reviewText || "Rating only"}</p>
                  </button>
                </div>
              ))}
            </div>
            <div className="row strip">
              <button
                aria-label="Previous page"
                disabled={!currentPage}
                onClick={() => {
                  setPage(currentPage - 1);
                  setActiveId("");
                }}
              >
                <ChevronLeft />
              </button>
              Page {currentPage + 1} of {Math.ceil(rows.length / PAGE_SIZE)}
              <button
                aria-label="Next page"
                disabled={(currentPage + 1) * PAGE_SIZE >= rows.length}
                onClick={() => {
                  setPage(currentPage + 1);
                  setActiveId("");
                }}
              >
                <ChevronRight />
              </button>
            </div>
          </div>
          <article key={review.id}>
            <div className="row strip">
              <button className="back" onClick={() => setActiveId("")}>
                <ArrowLeft /> Inbox
              </button>
              <small>
                {review.source || "Saved"} · {review.reviewDate.slice(0, 10)}
              </small>
              <div className="row">
                <button
                  aria-label="Previous review (K)"
                  disabled={!index}
                  onClick={() => selectReview(index - 1)}
                >
                  <ChevronLeft />
                </button>
                {index + 1} / {rows.length}
                <button
                  aria-label="Next review (J)"
                  disabled={index === rows.length - 1}
                  onClick={() => selectReview(index + 1)}
                >
                  <ChevronRight />
                </button>
              </div>
            </div>
            <div className="row">
              <strong className="avatar">{review.authorName.charAt(0)}</strong>
              <div>
                <h2>{review.authorName}</h2>
                <span className="stars">
                  {"★".repeat(review.rating)}
                  {"☆".repeat(5 - review.rating)}
                </span>
              </div>
            </div>
            <p className="quote">{review.reviewText || "Rating only"}</p>
            {review.translatedText &&
              review.translatedText !== review.reviewText && (
                <p>{review.translatedText}</p>
              )}
            <small>
              {[
                review.metadata.deviceName,
                review.metadata.androidVersion,
                getReadableLanguageName(review.metadata.deviceLanguage),
                review.metadata.appVersionName,
              ]
                .filter(Boolean)
                .join(" · ")}
            </small>
            {review.pushedReply && (
              <blockquote>Published · {review.pushedReply.text}</blockquote>
            )}
            <hr />
            <ReplyEditor
              review={review}
              packageName={config.packageName}
              instruction={instruction}
              onInstructionChange={(value) =>
                setInstructions((prev) => ({ ...prev, [review.id]: value }))
              }
              {...{ updateReview, actionLabel, generateDrafts, publishReply }}
            />
          </article>
        </div>
      )}
    </div>
  );
}
