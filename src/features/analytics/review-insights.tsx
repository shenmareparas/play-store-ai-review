import { useState } from "react";
import { Review, PlayStoreConfig } from "@/types/play-store";
import { request } from "@/lib/api-client";
import {
  matchesReviewView,
  type ReviewView,
} from "@/features/reviews/review-queries";
import { downloadReviewsCsv } from "./reviews-csv";
function averageRating(rows: Review[]) {
  return rows.length
    ? (rows.reduce((n, review) => n + review.rating, 0) / rows.length).toFixed(
        2,
      )
    : "—";
}
export function ReviewInsights({
  reviews,
  config,
  openReviewView,
  analytics,
}: {
  reviews: Review[];
  config: PlayStoreConfig;
  openReviewView: (v: ReviewView) => void;
  analytics: boolean;
}) {
  const [from, setStartDate] = useState(""),
    [to, setEndDate] = useState(""),
    [summary, setSummary] = useState("");
  const [expandedGroup, setExpandedGroup] = useState("");
  const [loading, setLoading] = useState(false);
  const rows = reviews
    .filter(
      (review) =>
        (!analytics || !from || review.reviewDate.slice(0, 10) >= from) &&
        (!analytics || !to || review.reviewDate.slice(0, 10) <= to),
    )
    .sort((a, b) => b.reviewDate.localeCompare(a.reviewDate));
  const count = (v: ReviewView) =>
    rows.filter((review) => matchesReviewView(review, v)).length;
  const metrics: [string, string | number, ReviewView][] = [
    ["Average rating", averageRating(rows), "All"],
    ["Total reviews", rows.length, "All"],
    ["Unanswered", count("Unanswered"), "Unanswered"],
    [
      "Response rate",
      rows.length
        ? Math.round((100 * count("Published")) / rows.length) + "%"
        : "—",
      "Published",
    ],
  ];
  function chart(title: string, key: (review: Review) => string) {
    const groups = new Map<string, Review[]>();
    for (const row of rows) {
      const k = key(row) || "Unknown";
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k)!.push(row);
    }
    const items = Array.from(groups);
    if (title === "Monthly volume")
      items.sort(([a], [b]) => b.localeCompare(a));
    else if (title === "Rating distribution")
      items.sort(([a], [b]) => b.localeCompare(a));
    else items.sort((a, b) => b[1].length - a[1].length);
    const max = Math.max(...items.map((x) => x[1].length));
    return (
      <section className="panel" key={title}>
        <h2>{title}</h2>
        <small>Reviews · average rating</small>
        {items.slice(0, 12).map(([label, list]) => (
          <div key={label}>
            <button
              className="bar"
              aria-expanded={expandedGroup === title + label}
              onClick={() =>
                setExpandedGroup(
                  expandedGroup === title + label ? "" : title + label,
                )
              }
            >
              <span>{label}</span>
              <i style={{ width: (100 * list.length) / max + "%" }} />
              <b>
                {list.length} · {averageRating(list)} ★
              </b>
            </button>
            {expandedGroup === title + label &&
              list
                .slice(0, 3)
                .map((review) => (
                  <p key={review.id}>{review.reviewText || "Rating only"}</p>
                ))}
          </div>
        ))}
        {items.length > 12 && <small>Showing 12 of {items.length}</small>}
      </section>
    );
  }
  const texts = rows
    .map((review) => review.reviewText)
    .filter(Boolean)
    .slice(0, 100);
  async function analyzeFeedback() {
    setLoading(true);
    try {
      setSummary(
        (
          await request("themes", {
            texts,
            model: config.geminiModel,
            apiKey: config.geminiApiKey,
          })
        ).summary,
      );
    } catch (e) {
      setSummary(String(e));
    } finally {
      setLoading(false);
    }
  }
  return (
    <>
      {analytics && (
        <div className="row mb-4">
          From
          <input
            disabled={loading}
            className="control"
            type="date"
            value={from}
            aria-label="Start date"
            onChange={(e) => {
              setStartDate(e.target.value);
              setSummary("");
            }}
          />
          To
          <input
            disabled={loading}
            className="control"
            type="date"
            value={to}
            aria-label="End date"
            onChange={(e) => {
              setEndDate(e.target.value);
              setSummary("");
            }}
          />
          <button className="control" onClick={() => downloadReviewsCsv(rows)}>
            Export CSV
          </button>
        </div>
      )}
      <div className="metrics">
        {metrics.map(([label, value, view]) => (
          <button
            className="panel"
            key={label}
            disabled={analytics}
            onClick={() => openReviewView(view)}
          >
            <small>{label}</small>
            <h2>{value}</h2>
          </button>
        ))}
      </div>
      <p>
        Based on saved reviews ·{" "}
        {rows.filter((review) => review.source === "Live").length} live ·{" "}
        {
          rows.filter(
            (review) => review.source === "CSV" || review.source === "Cloud",
          ).length
        }{" "}
        historical · {rows.filter((review) => !review.source).length}{" "}
        unspecified
      </p>
      {rows.length ? (
        <div className="charts">
          {chart("Rating distribution", (review) => review.rating + " ★")}
          {chart("Monthly volume", (review) => review.reviewDate.slice(0, 7))}
          {chart("App versions", (review) => review.metadata.appVersionName)}
          {analytics ? (
            <>
              {chart("Languages", (review) => review.metadata.deviceLanguage)}
              {chart("Devices", (review) => review.metadata.deviceName)}
              <section className="panel">
                <h2>Complaints & requests</h2>
                <p>
                  Send the latest {texts.length} review texts in this range to
                  Gemini.
                </p>
                <button
                  className="control"
                  disabled={loading || !texts.length}
                  onClick={analyzeFeedback}
                >
                  {loading ? "Analyzing…" : "Analyze feedback"}
                </button>
                <p className="whitespace-pre-line">{summary}</p>
              </section>
            </>
          ) : (
            <section className="panel">
              <h2>Needs attention</h2>
              {rows
                .filter((review) => matchesReviewView(review, "Critical"))
                .slice(0, 4)
                .map((review) => (
                  <p key={review.id}>
                    {review.rating} ★ · {review.reviewText}
                  </p>
                ))}
              <button
                className="control"
                onClick={() => openReviewView("Critical")}
              >
                View critical reviews ({count("Critical")})
              </button>
            </section>
          )}
        </div>
      ) : (
        <p>No reviews in this range.</p>
      )}
    </>
  );
}
