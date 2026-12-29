export function findPlayCsvColumns(headers: string[]) {
  const pkgIdx = headers.findIndex(
    (h) =>
      h.includes("package name") ||
      h.includes("package_name") ||
      h.includes("app id") ||
      h.includes("appid"),
  );
  const reviewIdIdx = headers.findIndex(
    (h) =>
      h.includes("review id") ||
      h.includes("review_id") ||
      h.includes("reviewid") ||
      h === "id",
  );
  const reviewLinkIdx = headers.findIndex(
    (h) =>
      h.includes("review link") ||
      h.includes("review_link") ||
      h.includes("reviewlink") ||
      h.includes("review url") ||
      h.includes("review_url") ||
      h.includes("link") ||
      h.includes("url"),
  );
  const textIdx = headers.findIndex(
    (h) =>
      h.includes("review text") || h.includes("text") || h.includes("comment"),
  );
  const ratingIdx = headers.findIndex(
    (h) => h.includes("star rating") || h.includes("rating"),
  );
  const dateIdx = headers.findIndex(
    (h) =>
      h.includes("review submit date") ||
      h.includes("date") ||
      h.includes("time"),
  );
  const versionIdx = headers.findIndex(
    (h) =>
      h.includes("app version name") ||
      h.includes("version name") ||
      h.includes("version"),
  );
  const deviceIdx = headers.findIndex(
    (h) => h.includes("device") || h.includes("model"),
  );
  const langIdx = headers.findIndex(
    (h) => h.includes("reviewer language") || h.includes("language"),
  );
  const devReplyTextIdx = headers.findIndex(
    (h) =>
      h.includes("developer reply text") ||
      h.includes("developer reply") ||
      h.includes("developer comment") ||
      h.includes("reply text") ||
      h.includes("reply_text") ||
      (h.includes("reply") &&
        !h.includes("date") &&
        !h.includes("link") &&
        !h.includes("time")),
  );
  const devReplyDateIdx = headers.findIndex(
    (h) =>
      h.includes("developer reply date") ||
      h.includes("reply date") ||
      h.includes("reply_date") ||
      h.includes("developer reply time") ||
      h.includes("reply submit date"),
  );

  // Match reviewer name / author specifically while avoiding package name, app version, device model, or language
  const authorIdx = headers.findIndex(
    (h, idx) =>
      idx !== pkgIdx &&
      idx !== versionIdx &&
      idx !== deviceIdx &&
      idx !== langIdx &&
      idx !== textIdx &&
      idx !== ratingIdx &&
      idx !== dateIdx &&
      idx !== devReplyTextIdx &&
      idx !== devReplyDateIdx &&
      !h.includes("package") &&
      !h.includes("version") &&
      !h.includes("device") &&
      !h.includes("language") &&
      !h.includes("date") &&
      !h.includes("reply") &&
      (h.includes("reviewer name") ||
        h.includes("author name") ||
        h.includes("user name") ||
        h.includes("reviewer") ||
        h.includes("author") ||
        h.includes("user") ||
        h.includes("username") ||
        h === "name"),
  );

  return {
    pkgIdx,
    reviewIdIdx,
    reviewLinkIdx,
    textIdx,
    ratingIdx,
    dateIdx,
    versionIdx,
    deviceIdx,
    langIdx,
    devReplyTextIdx,
    devReplyDateIdx,
    authorIdx,
  };
}
