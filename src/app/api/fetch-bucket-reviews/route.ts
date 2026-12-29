import {
  resolveServiceAccount,
  parseServiceAccount,
} from "@/server/google/service-account";
import { NextResponse } from "next/server";
import { Storage } from "@google-cloud/storage";
import { parsePlayConsoleCsv } from "@/features/reviews/parse-play-csv";

interface FetchBucketReviewsRequest {
  checkOnly?: boolean;
  packageName?: string;
  serviceAccountJson?: string;
  storageBucketUri?: string;
}

export async function POST(req: Request) {
  try {
    const body: FetchBucketReviewsRequest = await req.json();
    const { serviceAccountJson, storageBucketUri } = body;

    const serviceAccount = resolveServiceAccount(serviceAccountJson);
    const bucketUri = storageBucketUri || process.env.GOOGLE_PLAY_STORAGE_URI;

    if (!serviceAccount) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Google Play Service Account Credentials JSON is required to access your Play Console reports storage bucket.",
          isCredentialError: true,
        },
        { status: 401 },
      );
    }

    if (!bucketUri) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Cloud Storage Bucket URI is required. Paste your Play Console Storage URI (e.g. gs://pubsite_prod_rev_.../reviews/) in Settings.",
          isBucketError: true,
        },
        { status: 400 },
      );
    }

    let credentials;
    try {
      credentials = parseServiceAccount(serviceAccount);
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid Service Account JSON format." },
        { status: 400 },
      );
    }

    // Extract bucket name and prefix from URI (e.g. "gs://pubsite_prod_rev_123/reviews/" -> bucket "pubsite_prod_rev_123", prefix "reviews/")
    let bucketName = bucketUri.replace(/^gs:\/\//, "").trim();
    let prefix = "";

    if (bucketName.includes("/")) {
      const parts = bucketName.split("/");
      bucketName = parts[0];
      prefix = parts.slice(1).join("/");
    }

    // Initialize Google Cloud Storage client with service account credentials
    const storage = new Storage({
      credentials,
      projectId: credentials.project_id,
    });

    const bucket = storage.bucket(bucketName);
    if (body.checkOnly) {
      await bucket.getFiles({ prefix, maxResults: 1, autoPaginate: false });
      return NextResponse.json({ success: true });
    }
    const [files] = await bucket.getFiles({ prefix });

    const targetPackageName = body.packageName || undefined;

    // Filter for CSV files matching the reviews prefix and optional package name in filename/path
    const csvFiles = files.filter((file) => {
      if (!file.name.endsWith(".csv")) return false;
      if (targetPackageName) {
        const lowerName = file.name.toLowerCase();
        const lowerPkg = targetPackageName.toLowerCase();
        // If file path includes package name, strictly match it; if filename contains a different com.*, exclude it
        if (lowerName.includes("com.") && !lowerName.includes(lowerPkg)) {
          return false;
        }
      }
      return true;
    });

    if (csvFiles.length === 0) {
      return NextResponse.json({
        success: true,
        count: 0,
        reviews: [],
        message:
          "No CSV review reports found in specified storage bucket URI prefix.",
      });
    }

    // Sort files to pick the latest report files (e.g. reviews_202607_*.csv)
    csvFiles.sort((a, b) => b.name.localeCompare(a.name));

    // Fetch and parse all historical monthly review CSV files without limit
    const targetFiles = csvFiles;
    let allReviews: import("@/types/play-store").Review[] = [];

    for (const file of targetFiles) {
      const [contentBuffer] = await file.download();

      // Play Console CSVs can be UTF-8 or UTF-16LE
      let textContent = contentBuffer.toString("utf-8");
      if (
        textContent.includes("\uFFFD") ||
        (contentBuffer[0] === 0xff && contentBuffer[1] === 0xfe)
      ) {
        textContent = contentBuffer.toString("utf16le");
      }

      const parsed = await parsePlayConsoleCsv(textContent, targetPackageName);
      allReviews = allReviews.concat(parsed);
    }

    return NextResponse.json({
      success: true,
      count: allReviews.length,
      reviews: allReviews,
      bucketName,
      fetchedFilesCount: targetFiles.length,
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: "Failed to access Play Console Storage URI bucket.",
      },
      { status: 500 },
    );
  }
}
