import { test, expect } from "bun:test";
import {
  matchesReviewView,
  getReplyText,
} from "../src/features/reviews/review-queries";
import { parsePlayConsoleCsv } from "../src/features/reviews/parse-play-csv";
import { POST as publish } from "../src/app/api/push-reply/route";
import { POST as themes } from "../src/app/api/themes/route";
import { title, description, site } from "../src/lib/site";
import robots from "../src/app/robots";
import sitemap from "../src/app/sitemap";
import { metadata } from "../src/app/console/layout";
const review = { status: "PENDING", rating: 2, aiReply: { text: "generated" } };
test("manual drafts and intentionally cleared text take precedence over AI", () => {
  expect(getReplyText({ ...review, draft: "edited" })).toBe("edited");
  expect(getReplyText({ ...review, draft: "" })).toBe("");
  expect(getReplyText(review)).toBe("generated");
});
test("critical queue excludes dismissed and published items", () => {
  expect(matchesReviewView(review, "Critical")).toBeTrue();
  expect(matchesReviewView({ ...review, rating: 3 }, "Critical")).toBeFalse();
  for (const status of ["DISMISSED", "REPLIED"]) {
    for (const queue of ["Drafts", "Unanswered", "Critical"])
      expect(matchesReviewView({ ...review, status }, queue)).toBeFalse();
  }
});
test("a cleared draft leaves the drafts queue", () => {
  expect(matchesReviewView(review, "Drafts")).toBeTrue();
  expect(matchesReviewView({ ...review, draft: "" }, "Drafts")).toBeFalse();
});
const header =
  "Package Name,Review ID,Star Rating,Review Text,Review Submit Date,Reviewer Language";
test("CSV scopes packages and preserves quoted commas and IDs", async () => {
  const items = await parsePlayConsoleCsv(
    [
      header,
      'com.example,id123,2,"Nice, but slow",2026-01-01,en',
      "com.other,b,1,Crash,2026-01-01,en",
    ].join("\n"),
    "com.example",
  );
  expect(items).toHaveLength(1);
  expect(items[0]).toMatchObject({
    id: "id123",
    rating: 2,
    reviewText: "Nice, but slow",
  });
});
test("CSV missing review ID gets a stable local ID", async () => {
  const parse = () =>
    parsePlayConsoleCsv(header + "\ncom.example,,4,Great,2026-01-01,en");
  const [first] = await parse();
  expect(first.id).toStartWith("rev-");
  expect((await parse())[0].id).toBe(first.id);
});
const post = (body) =>
  new Request("http://localhost/api", {
    method: "POST",
    body: JSON.stringify(body),
  });
for (const [name, attributes, reason] of [
  ["blank", { replyText: "   " }, "required"],
  ["overlong", { replyText: "x".repeat(351) }, "350"],
  ["placeholder", { reviewId: "rev-123" }, "fallback"],
  ["missing app", { packageName: "" }, "Package Name"],
]) {
  test("rejects " + name + " before calling Play", async () => {
    const res = await publish(
      post({
        packageName: "com.example",
        reviewId: "id",
        replyText: "Thank you",
        serviceAccountJson: "invalid",
        ...attributes,
      }),
    );
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain(reason);
  });
}
test("empty theme analysis never calls Gemini", async () => {
  const res = await themes(post({ texts: [], apiKey: "fake" }));
  expect(res.status).toBe(400);
});
test("only the product page is intended for indexing", () => {
  expect(metadata.robots.index).toBeFalse();
  expect(robots().rules.disallow).toBe("/api/");
  expect(sitemap().some((r) => r.url.includes("/console"))).toBeFalse();
  if (site) expect(sitemap()).toEqual([{ url: new URL("/", site).href }]);
  expect(title).toContain("Google Play");
  expect(description).toContain("Gemini");
});
