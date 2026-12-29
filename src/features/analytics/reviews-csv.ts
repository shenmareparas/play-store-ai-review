import type { Review } from "@/types/play-store";
import { getReplyText } from "@/features/reviews/review-queries";
export function serializeReviewsCsv(rows: Review[]) {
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
      getReplyText(r),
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
  return csv;
}
export function downloadReviewsCsv(rows: Review[]) {
  const csv = serializeReviewsCsv(rows);
  const link = document.createElement("a");
  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
  );
  link.href = url;
  link.download = "reviews.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
