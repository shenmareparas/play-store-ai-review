import { Review } from "@/types/playstore";
import { translateToEnglishFree } from "@/lib/translateService";

/**
 * Parses Google Play Console official Review CSV reports.
 * Play Console CSV headers typically include:
 * Package Name, App Version Code, App Version Name, Reviewer Language, Device,
 * Review Submit Date and Time, Star Rating, Review Title, Review Text,
 * Developer Reply Date and Time, Developer Reply Text, Review Link, Review ID
 */
export async function parsePlayConsoleCsv(
  csvText: string,
  targetPackageName?: string,
): Promise<Review[]> {
  const lines = csvText.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length <= 1) return [];

  // Parse header line respecting CSV quotes
  const headers = parseCsvLine(lines[0]).map((h) => h.trim().toLowerCase());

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

  const rawParsedItems = [];

  for (let i = 1; i < lines.length; i++) {
    const columns = parseCsvLine(lines[i]);
    if (columns.length < 3) continue;

    // Filter by Application Package Name if specified
    if (targetPackageName) {
      const cleanTarget = targetPackageName.trim().toLowerCase();
      if (pkgIdx !== -1 && columns[pkgIdx]) {
        const rowPkg = columns[pkgIdx].trim().toLowerCase();
        if (rowPkg && rowPkg !== cleanTarget) {
          continue; // Skip review from other apps in the developer account bucket
        }
      } else {
        const lineText = lines[i].toLowerCase();
        if (lineText.includes("com.") && !lineText.includes(cleanTarget)) {
          const matchPkg = lineText.match(/com\.[a-z0-9_]+\.[a-z0-9_.]+/i);
          if (matchPkg && matchPkg[0].toLowerCase() !== cleanTarget) {
            continue;
          }
        }
      }
    }

    const rawReviewId =
      reviewIdIdx !== -1 && columns[reviewIdIdx]
        ? columns[reviewIdIdx].trim()
        : "";
    const rawReviewLink =
      reviewLinkIdx !== -1 && columns[reviewLinkIdx]
        ? columns[reviewLinkIdx].trim()
        : "";
    const extractedId =
      extractReviewIdFromVal(rawReviewId) ||
      extractReviewIdFromVal(rawReviewLink);

    const reviewText =
      textIdx !== -1 && columns[textIdx] ? columns[textIdx].trim() : "";
    if (!reviewText) continue; // Skip empty review rows

    const rating =
      ratingIdx !== -1 && columns[ratingIdx]
        ? parseInt(columns[ratingIdx], 10) || 5
        : 5;
    const rawAuthor =
      authorIdx !== -1 && columns[authorIdx] ? columns[authorIdx].trim() : "";
    const authorName =
      rawAuthor && isValidAuthorName(rawAuthor)
        ? rawAuthor
        : "Google Play User";
    const rawDate =
      dateIdx !== -1 && columns[dateIdx] ? columns[dateIdx].trim() : "";
    const reviewDate = rawDate
      ? parseFlexibleDate(rawDate)
      : new Date().toISOString();

    const validRawId =
      rawReviewId &&
      !rawReviewId.toLowerCase().startsWith("http") &&
      !rawReviewId.includes("/")
        ? rawReviewId
        : "";
    const fallbackId = `rev-${simpleHash(`${authorName}_${reviewDate}_${reviewText.substring(0, 30)}`)}`;
    const reviewId = extractedId || validRawId || fallbackId;

    const appVersionName =
      versionIdx !== -1 && columns[versionIdx]
        ? columns[versionIdx].trim()
        : "1.0.0";
    const deviceName =
      deviceIdx !== -1 && columns[deviceIdx]
        ? columns[deviceIdx].trim()
        : "Android Device";
    const deviceLanguage =
      langIdx !== -1 && columns[langIdx] ? columns[langIdx].trim() : "English";

    let devReplyText =
      devReplyTextIdx !== -1 && columns[devReplyTextIdx]
        ? columns[devReplyTextIdx].trim()
        : "";
    const devReplyDate =
      devReplyDateIdx !== -1 && columns[devReplyDateIdx]
        ? columns[devReplyDateIdx].trim()
        : "";

    // Fallback: If devReplyText is empty or equals a timestamp, scan row columns for reply text
    if (
      !devReplyText ||
      devReplyText.startsWith("202") ||
      (devReplyText.includes("T") && devReplyText.includes("Z"))
    ) {
      // Find a column that isn't date, ID, or user review text that contains developer response
      for (let colIdx = 0; colIdx < columns.length; colIdx++) {
        if (
          colIdx === textIdx ||
          colIdx === dateIdx ||
          colIdx === devReplyDateIdx ||
          colIdx === reviewIdIdx ||
          colIdx === pkgIdx
        )
          continue;
        const val = columns[colIdx]?.trim();
        if (
          val &&
          val.length > 3 &&
          !val.startsWith("http") &&
          !val.match(/^\d+$/) &&
          !val.match(/^202\d-\d\d-\d\d/)
        ) {
          const headerName = headers[colIdx] || "";
          if (
            headerName.includes("reply") ||
            headerName.includes("developer") ||
            headerName.includes("comment")
          ) {
            devReplyText = val;
            break;
          }
        }
      }
    }

    rawParsedItems.push({
      reviewId,
      authorName,
      rating,
      reviewText,
      reviewDate,
      deviceName,
      deviceLanguage,
      appVersionName,
      devReplyText,
      devReplyDate,
    });
  }

  // Asynchronously perform free translation for non-English reviews
  const parsedReviews: Review[] = await Promise.all(
    rawParsedItems.map(async (item) => {
      let translatedText: string | undefined = undefined;
      let originalLanguage: string | undefined = undefined;

      const isNonEnglishLang =
        item.deviceLanguage &&
        item.deviceLanguage.toLowerCase() !== "en" &&
        item.deviceLanguage.toLowerCase() !== "english" &&
        item.deviceLanguage.toLowerCase() !== "en-us";
      const hasNonAsciiScript = /[^\x00-\x7F]/.test(item.reviewText);

      if (item.reviewText && (isNonEnglishLang || hasNonAsciiScript)) {
        originalLanguage = item.deviceLanguage;
        try {
          const transResult = await translateToEnglishFree(
            item.reviewText,
            item.deviceLanguage,
          );
          if (transResult) {
            translatedText = transResult.translatedText;
            if (transResult.detectedLanguage) {
              originalLanguage = transResult.detectedLanguage;
            }
          }
        } catch (err) {
          console.warn("Free translation error for CSV review:", err);
        }
      }

      const isReplied = !!item.devReplyText;

      return {
        id: item.reviewId,
        authorName: item.authorName,
        rating: item.rating,
        reviewText: item.reviewText,
        translatedText,
        originalLanguage,
        reviewDate: item.reviewDate,
        metadata: {
          deviceName: item.deviceName,
          deviceLanguage: item.deviceLanguage,
          appVersionCode: 1,
          appVersionName: item.appVersionName,
          androidVersion: "Android OS",
        },
        status: isReplied ? "REPLIED" : "PENDING",
        pushedReply: isReplied
          ? {
              text: item.devReplyText,
              pushedAt: item.devReplyDate
                ? parseFlexibleDate(item.devReplyDate)
                : new Date().toISOString(),
              pushedBy: "Google Play Console",
            }
          : undefined,
      };
    }),
  );

  return parsedReviews;
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      result.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

function parseFlexibleDate(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) return d.toISOString();
  } catch {
    // ignore
  }
  return new Date().toISOString();
}

function simpleHash(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return Math.abs(hash).toString(36);
}

export function extractReviewIdFromVal(val: string): string {
  if (!val) return "";
  const trimmed = val.trim();
  if (!trimmed) return "";

  // 1. Check for reviewId= parameter in query string/URL
  const queryMatch = trimmed.match(/reviewId=([^&"\s]+)/i);
  if (queryMatch && queryMatch[1]) {
    return decodeURIComponent(queryMatch[1]);
  }

  // 2. Check for standard Google Play review ID format (gp:...)
  const gpMatch = trimmed.match(/(gp:[A-Za-z0-9_-]+)/i);
  if (gpMatch && gpMatch[1]) {
    return gpMatch[1];
  }

  // 3. Check for path format (/comments/ID or /reviews/ID)
  const pathMatch = trimmed.match(/\/(?:comments|reviews)\/([A-Za-z0-9_-]+)/i);
  if (pathMatch && pathMatch[1] && pathMatch[1].toLowerCase() !== "reply") {
    return pathMatch[1];
  }

  // 4. If string is a plain ID token (no URL protocol or slash)
  if (!trimmed.toLowerCase().startsWith("http") && !trimmed.includes("/")) {
    return trimmed;
  }

  return "";
}

export function isValidAuthorName(name: string): boolean {
  if (!name) return false;
  const clean = name.trim().toLowerCase();
  if (
    !clean ||
    clean.startsWith("com.") ||
    clean.startsWith("http") ||
    clean.startsWith("gs://")
  )
    return false;

  // Language code patterns: "en", "es", "hi", "fr", "de", "pt-br", "en-us", "zh-cn", etc.
  if (/^[a-z]{2}(-[a-z0-9]{2,4})?$/i.test(clean)) {
    return false;
  }

  return true;
}
