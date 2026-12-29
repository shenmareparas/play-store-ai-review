import { test } from "bun:test";
import assert from "node:assert/strict";
import { mergeReviewRecords } from "../src/features/reviews/merge-reviews.ts";
const item = {
  id: "official",
  reviewText: "Please fix",
  authorName: "Reviewer",
  reviewDate: "2026-01-01",
  status: "PENDING",
};
test("a historical import retains local drafts and dismissed reviews", () => {
  const saved = { ...item, draft: "local", status: "DISMISSED" };
  assert.deepEqual(
    mergeReviewRecords([saved], [item]).map((r) => [r.draft, r.status]),
    [["local", "DISMISSED"]],
  );
});
test("live IDs replace local IDs without losing edits", () => {
  const saved = { ...item, id: "rev-1", draft: "local" };
  const result = mergeReviewRecords([saved], [item]);
  assert.equal(result.length, 1);
  assert.equal(result[0].id, item.id);
  assert.equal(result[0].draft, "local");
});
test("identical text from separate official IDs stays separate", () => {
  assert.equal(
    mergeReviewRecords([item], [{ ...item, id: "another" }]).length,
    2,
  );
});
test("previously published responses survive overlapping reports", () => {
  const pushedReply = { text: "Thanks!" };
  const saved = { ...item, pushedReply, status: "REPLIED" };
  const [after] = mergeReviewRecords([saved], [item]);
  assert.equal(after.status, "REPLIED");
  assert.deepEqual(after.pushedReply, pushedReply);
});
