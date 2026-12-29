import type { Review } from "@/types/play-store";
export const REVIEW_VIEWS = [
  "All",
  "Unanswered",
  "Critical",
  "Drafts",
  "Published",
  "Dismissed",
] as const;
export type ReviewView = (typeof REVIEW_VIEWS)[number];
export const MAX_REPLY_LENGTH = 350;
export const getReplyText = (review: Review) =>
  review.draft ?? review.aiReply?.text ?? review.pushedReply?.text ?? "";
export function matchesReviewView(review: Review, view: ReviewView) {
  const pending = review.status === "PENDING" || review.status === "APPROVED";
  switch (view) {
    case "Unanswered":
      return pending;
    case "Drafts":
      return pending && !!getReplyText(review);
    case "Critical":
      return pending && review.rating <= 2;
    case "Published":
      return review.status === "REPLIED";
    case "Dismissed":
      return review.status === "DISMISSED";
    default:
      return true;
  }
}
export const DEFAULT_FILTERS = {
  search: "",
  rating: "",
  version: "",
  language: "",
  from: "",
  to: "",
  sort: "Newest",
};

export function filterReviews(
  reviews: Review[],
  view: ReviewView,
  filters: typeof DEFAULT_FILTERS,
) {
  const query = filters.search.trim().toLowerCase();
  return reviews
    .filter(
      (review) =>
        matchesReviewView(review, view) &&
        (!filters.rating || review.rating === +filters.rating) &&
        (!filters.version ||
          review.metadata.appVersionName === filters.version) &&
        (!filters.language ||
          review.metadata.deviceLanguage === filters.language) &&
        (!filters.from || review.reviewDate.slice(0, 10) >= filters.from) &&
        (!filters.to || review.reviewDate.slice(0, 10) <= filters.to) &&
        (!query ||
          [review.authorName, review.reviewText, review.translatedText]
            .join(" ")
            .toLowerCase()
            .includes(query)),
    )
    .sort((a, b) =>
      filters.sort === "Lowest"
        ? a.rating - b.rating
        : filters.sort === "Highest"
          ? b.rating - a.rating
          : (filters.sort === "Newest" ? -1 : 1) *
            a.reviewDate.localeCompare(b.reviewDate),
    );
}
