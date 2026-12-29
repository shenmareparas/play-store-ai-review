import { test, expect } from "bun:test";
import {
  filterReviews,
  DEFAULT_FILTERS,
} from "../src/features/reviews/review-queries";
import { serializeReviewsCsv } from "../src/features/analytics/reviews-csv";
const review = {
  id: "one",
  authorName: "Alex",
  rating: 2,
  status: "PENDING",
  reviewDate: "2026-01-01T12:00:00Z",
  metadata: { deviceLanguage: "fr", appVersionName: "4.0" },
  reviewText: "Un problème",
  translatedText: "Crashes at startup",
};
const reviews = [
  review,
  {
    ...review,
    id: "two",
    rating: 4,
    reviewDate: "2026-01-02T12:00:00Z",
    status: "REPLIED",
  },
];
test("combined translated search and inclusive date filters respect the selected queue", () => {
  const filters = {
    ...DEFAULT_FILTERS,
    search: " CRASHES ",
    from: "2026-01-01",
    to: "2026-01-01",
    version: "4.0",
    language: "fr",
    rating: "2",
  };
  expect(filterReviews(reviews, "Critical", filters)).toEqual([review]);
  expect(filterReviews(reviews, "Published", filters)).toEqual([]);
  expect(filterReviews(reviews, "All", { ...filters, language: "en" })).toEqual(
    [],
  );
});
test("sorting a filtered view preserves the persisted input order", () => {
  for (const [sort, first] of [
    ["Oldest", "one"],
    ["Newest", "two"],
    ["Highest", "two"],
    ["Lowest", "one"],
  ]) {
    expect(
      filterReviews(reviews, "All", { ...DEFAULT_FILTERS, sort })[0].id,
    ).toBe(first);
  }
  expect(reviews[0].id).toBe("one");
});
test("CSV export escapes quoted feedback and keeps drafts distinct from published replies", () => {
  const csv = serializeReviewsCsv([
    {
      ...review,
      reviewText: 'It says "Retry", again',
      draft: "Revised",
      pushedReply: { text: "Original" },
    },
  ]);
  expect(csv).toContain('"It says ""Retry"", again"');
  expect(csv).toEndWith('"Revised","Original"');
});
