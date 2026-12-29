import { NextResponse } from "next/server";
import { google } from "googleapis";

interface FetchPatchNotesRequest {
  packageName: string;
  serviceAccountJson?: string;
}

const KNOWN_TRACK_NAMES = ["production", "beta", "alpha", "internal"] as const;

export async function POST(req: Request) {
  try {
    const body: FetchPatchNotesRequest = await req.json();
    const { packageName, serviceAccountJson } = body;

    const credsJson =
      serviceAccountJson || process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON;

    if (!packageName) {
      return NextResponse.json(
        { success: false, error: "Package name (Application ID) is required." },
        { status: 400 },
      );
    }

    if (!credsJson) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Google Play Service Account JSON is missing. Please configure credentials in Settings.",
          isCredentialError: true,
        },
        { status: 401 },
      );
    }

    let credentials;
    try {
      credentials =
        typeof credsJson === "string" ? JSON.parse(credsJson) : credsJson;
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid Service Account JSON format." },
        { status: 400 },
      );
    }

    // Authenticate with Google Play Developer API
    const auth = new google.auth.GoogleAuth({
      credentials,
      scopes: ["https://www.googleapis.com/auth/androidpublisher"],
    });

    const androidpublisher = google.androidpublisher({
      version: "v3",
      auth,
    });

    // Fetch edits & production track release notes (recent whatsnew / changelog)
    const editRes = await androidpublisher.edits.insert({ packageName });
    const editId = editRes.data.id;

    if (!editId) {
      return NextResponse.json(
        {
          success: false,
          error: "Failed to create Play Console edit session.",
        },
        { status: 500 },
      );
    }

    const patchNotesList: import("@/types/playstore").ReleasePatchNote[] = [];
    const processedVersions = new Set<string>();

    const trackResponses = await Promise.allSettled(
      KNOWN_TRACK_NAMES.map((trackName) =>
        androidpublisher.edits.tracks
          .get({
            packageName,
            editId,
            track: trackName,
          })
          .then((res) => ({ trackName, trackRes: res })),
      ),
    );

    for (const result of trackResponses) {
      if (result.status !== "fulfilled") continue;
      const { trackName, trackRes } = result.value;

      const releases = trackRes.data.releases || [];
      releases.forEach((rel) => {
        const releaseNotes = rel.releaseNotes || [];
        const englishNote =
          releaseNotes.find(
            (n) =>
              n.language?.toLowerCase() === "en-us" ||
              n.language?.toLowerCase() === "en",
          ) || releaseNotes[0];

        const noteText = englishNote?.text?.trim() || "";
        const versionCode = rel.versionCodes?.[0]
          ? Number(rel.versionCodes[0])
          : 1;

        let rawVersionName = rel.name || `${versionCode}`;
        if (rawVersionName.startsWith("v"))
          rawVersionName = rawVersionName.substring(1);

        const versionName = rawVersionName;
        const key = `${versionName}-${versionCode}`;

        const lines = noteText
          ? noteText
              .split("\n")
              .map((l: string) => l.trim())
              .filter(Boolean)
          : [];
        const bugFixes = lines.filter(
          (l: string) =>
            l.toLowerCase().includes("fix") ||
            l.toLowerCase().includes("resolved") ||
            l.toLowerCase().includes("bug"),
        );
        const bugFixesSet = new Set(bugFixes);
        const highlights = lines.filter((l: string) => !bugFixesSet.has(l));

        if (!processedVersions.has(key)) {
          processedVersions.add(key);

          patchNotesList.push({
            id: `patch-${versionName}-${versionCode}`,
            versionName,
            versionCode,
            releaseDate: new Date().toISOString().split("T")[0],
            title: `Release v${versionName} (Build ${versionCode}) - ${trackName.toUpperCase()}`,
            highlights:
              highlights.length > 0
                ? highlights
                : [
                    noteText ||
                      `Release build ${versionCode} (${rel.status || "Archived"})`,
                  ],
            bugFixes,
            knownIssues: [],
            status:
              trackName === "production" &&
              (rel.status === "completed" || rel.status === "inProgress")
                ? "CURRENT"
                : "ARCHIVED",
          });
        }
      });
    }

    // Clean up edit session
    try {
      await androidpublisher.edits.delete({ packageName, editId });
    } catch {
      // Ignore delete errors
    }

    // Also inspect live reviews to ensure every historical app version code/name has a patch note
    try {
      const reviewsListRes = await androidpublisher.reviews
        .list({ packageName, maxResults: 100 })
        .catch(() => null);
      const rawRevItems = reviewsListRes?.data.reviews || [];

      rawRevItems.forEach((revItem) => {
        const userComment = revItem.comments?.[0]?.userComment;
        const vName = userComment?.appVersionName;
        const vCode = userComment?.appVersionCode
          ? Number(userComment.appVersionCode)
          : undefined;

        if (vName || vCode) {
          let cleanVName = String(vName || `v${vCode}`);
          if (cleanVName.startsWith("v")) cleanVName = cleanVName.substring(1);

          const versionCodeNum = vCode || 1;
          const key = `${cleanVName}-${versionCodeNum}`;

          if (!processedVersions.has(key)) {
            processedVersions.add(key);

            patchNotesList.push({
              id: `patch-${cleanVName}-${versionCodeNum}`,
              versionName: cleanVName,
              versionCode: versionCodeNum,
              releaseDate: new Date().toISOString().split("T")[0],
              title: `Release v${cleanVName} (Build ${versionCodeNum})`,
              highlights: [
                `Historical production release v${cleanVName} (Build ${versionCodeNum})`,
              ],
              bugFixes: [],
              knownIssues: [],
              status: "ARCHIVED",
            });
          }
        }
      });
    } catch {
      // Ignore review inspection error
    }

    // Sort patch notes by versionCode descending (newest first)
    patchNotesList.sort((a, b) => b.versionCode - a.versionCode);

    return NextResponse.json({
      success: true,
      count: patchNotesList.length,
      patchNotes: patchNotesList,
      packageName,
      fetchedAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch release notes from Google Play Developer API.",
      },
      { status: 500 },
    );
  }
}
