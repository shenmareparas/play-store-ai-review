import { useState } from "react";
import { Review, PlayStoreConfig } from "@/types/playstore";
import { request } from "@/hooks/useWorkspace";
import { matches, draft } from "./ReviewInbox";
function exportCsv(rows: Review[]) {
  const cells = [
    [
      "Date",
      "Source",
      "Review ID",
      "Author",
      "Rating",
      "Review",
      "Version",
      "Language",
      "Device",
      "Status",
      "Draft",
      "Published",
    ],
    ...rows.map((r) => [
      r.reviewDate,
      r.source,
      r.id,
      r.authorName,
      r.rating,
      r.reviewText,
      r.metadata.appVersionName,
      r.metadata.deviceLanguage,
      r.metadata.deviceName,
      r.status,
      draft(r),
      r.pushedReply?.text,
    ]),
  ];
  const csv = cells
    .map((row) =>
      row
        .map(
          (value) =>
            '"' +
            String(value ?? "")
              .replace(/^(?=\s*[=+@-])/, "'")
              .replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
  );
  link.download = "reviews.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
function average(rows: Review[]) {
  return rows.length
    ? (rows.reduce((n, r) => n + r.rating, 0) / rows.length).toFixed(2)
    : "—";
}
export function Insights({
  reviews,
  config,
  open,
  analytics,
}: {
  reviews: Review[];
  config: PlayStoreConfig;
  open: (v: string) => void;
  analytics: boolean;
}) {
  const [from, start] = useState(""),
    [to, end] = useState(""),
    [summary, report] = useState("");
  const [group, choose] = useState("");
  const [loading, wait] = useState(false);
  const rows = reviews
    .filter(
      (r) =>
        (!analytics || !from || r.reviewDate.slice(0, 10) >= from) &&
        (!analytics || !to || r.reviewDate.slice(0, 10) <= to),
    )
    .sort((a, b) => b.reviewDate.localeCompare(a.reviewDate));
  const count = (v: string) => rows.filter((r) => matches(r, v)).length;
  const metrics = [
    ["Average rating", average(rows), "All"],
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
  function chart(title: string, key: (r: Review) => string) {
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
              aria-expanded={group === title + label}
              onClick={() =>
                choose(group === title + label ? "" : title + label)
              }
            >
              <span>{label}</span>
              <i style={{ width: (100 * list.length) / max + "%" }} />
              <b>
                {list.length} · {average(list)} ★
              </b>
            </button>
            {group === title + label &&
              list
                .slice(0, 3)
                .map((r) => <p key={r.id}>{r.reviewText || "Rating only"}</p>)}
          </div>
        ))}
        {items.length > 12 && <small>Showing 12 of {items.length}</small>}
      </section>
    );
  }
  const texts = rows
    .map((r) => r.reviewText)
    .filter(Boolean)
    .slice(0, 100);
  async function analyze() {
    wait(true);
    try {
      report(
        (
          await request("themes", {
            texts,
            model: config.geminiModel,
            apiKey: config.geminiApiKey,
          })
        ).summary,
      );
    } catch (e) {
      report(String(e));
    } finally {
      wait(false);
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
              start(e.target.value);
              report("");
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
              end(e.target.value);
              report("");
            }}
          />
          <button className="control" onClick={() => exportCsv(rows)}>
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
            onClick={() => open(String(view))}
          >
            <small>{label}</small>
            <h2>{value}</h2>
          </button>
        ))}
      </div>
      <p>
        Based on saved reviews ·{" "}
        {rows.filter((r) => r.source === "Live").length} live ·{" "}
        {rows.filter((r) => r.source === "CSV" || r.source === "Cloud").length}{" "}
        historical · {rows.filter((r) => !r.source).length} unspecified
      </p>
      {rows.length ? (
        <div className="charts">
          {chart("Rating distribution", (r) => r.rating + " ★")}
          {chart("Monthly volume", (r) => r.reviewDate.slice(0, 7))}
          {chart("App versions", (r) => r.metadata.appVersionName)}
          {analytics ? (
            <>
              {chart("Languages", (r) => r.metadata.deviceLanguage)}
              {chart("Devices", (r) => r.metadata.deviceName)}
              <section className="panel">
                <h2>Complaints & requests</h2>
                <p>
                  Send the latest {texts.length} review texts in this range to
                  Gemini.
                </p>
                <button
                  className="control"
                  disabled={loading || !texts.length}
                  onClick={analyze}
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
                .filter((r) => matches(r, "Critical"))
                .slice(0, 4)
                .map((r) => (
                  <p key={r.id}>
                    {r.rating} ★ · {r.reviewText}
                  </p>
                ))}
              <button className="control" onClick={() => open("Critical")}>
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
