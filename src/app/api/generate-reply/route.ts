import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { DeviceMetadata, ReleasePatchNote } from "@/types/play-store";
import { translateToEnglishFree as freeTranslateService } from "@/lib/translate-to-english";

import { DEFAULT_SYSTEM_PROMPT } from "@/features/reviews/default-reply-prompt";
interface GenerateRequestBody {
  reviewText: string;
  rating: number;
  authorName: string;
  metadata: DeviceMetadata;
  patchNotes: ReleasePatchNote[];
  replyTone?: string;
  customSystemPrompt?: string;
  additionalInstructions?: string;
  apiKey?: string;
  model?: string;
}

export async function POST(req: Request) {
  try {
    const body: GenerateRequestBody = await req.json();
    const {
      reviewText,
      rating,
      authorName,
      metadata,
      patchNotes,
      replyTone = "Empathetic & Friendly",
      customSystemPrompt,
      additionalInstructions,
      apiKey,
      model,
    } = body;

    const effectiveApiKey = apiKey || process.env.GEMINI_API_KEY;
    const basePrompt =
      customSystemPrompt ||
      process.env.GEMINI_SYSTEM_PROMPT ||
      DEFAULT_SYSTEM_PROMPT;

    // Formulate comprehensive contextual prompt
    const activePatchNotesText = patchNotes
      .map(
        (p) =>
          `Version ${p.versionName} (Build ${p.versionCode}, ${p.releaseDate}):\n- Title: ${p.title}\n- Highlights: ${p.highlights.join(", ")}\n- Bug Fixes: ${p.bugFixes.join(", ")}\n- Known Issues: ${p.knownIssues.join(", ")}`,
      )
      .join("\n\n");

    // Detect if user reported bug/lag issues while using an outdated app version
    const sortedPatchNotes = Array.isArray(patchNotes)
      ? [...patchNotes].sort(
          (a, b) => (b.versionCode || 0) - (a.versionCode || 0),
        )
      : [];
    const latestPatchNote = sortedPatchNotes[0];

    const userVersionCode = metadata.appVersionCode || 1;
    const isOutdatedVersion =
      latestPatchNote &&
      ((userVersionCode > 0 && latestPatchNote.versionCode > userVersionCode) ||
        (metadata.appVersionName &&
          latestPatchNote.versionName &&
          metadata.appVersionName.trim() !==
            latestPatchNote.versionName.trim()));

    const hasBugOrLagKeywords =
      /buggy|laggy|bug|lag|crash|freeze|slow|glitch|error|broken|issue|problem/i.test(
        reviewText,
      );

    const promptVars: Record<string, string> = {
      authorName,
      rating: String(rating),
      reviewText,
      replyTone,
      deviceName: metadata.deviceName || "Android Device",
      deviceLanguage: metadata.deviceLanguage || "English",
      appVersionName: metadata.appVersionName || "1.0.0",
      appVersionCode: String(metadata.appVersionCode || 1),
      latestAppVersionName: latestPatchNote?.versionName || "Latest Release",
      latestAppVersionCode: String(latestPatchNote?.versionCode || ""),
      androidVersion: metadata.androidVersion || "Android OS",
      activePatchNotesText: activePatchNotesText || "No patch notes available.",
    };

    let prompt = basePrompt;
    if (prompt.includes("{{")) {
      for (const [key, value] of Object.entries(promptVars)) {
        prompt = prompt.replaceAll(`{{${key}}}`, value);
      }
    } else {
      prompt = `${basePrompt}\n\nReview details:\nUser: ${authorName}\nRating: ${rating}\nReview: "${reviewText}"\nTone: ${replyTone}\n\nRecent Patch Notes:\n${activePatchNotesText}`;
    }

    if (hasBugOrLagKeywords && isOutdatedVersion && latestPatchNote) {
      prompt += `\n\nCRITICAL DIRECTIVE: The user is reporting bugs/lag/performance issues on an OUTDATED version of the app (installed version: ${metadata.appVersionName}, latest available version: ${latestPatchNote.versionName}). You MUST explicitly urge the user to update their app to the latest release from Google Play to get the newest bug fixes and performance improvements. Remind user to keep total response text strictly under 340 characters.`;
    }

    if (additionalInstructions && additionalInstructions.trim()) {
      prompt += `\n\nDEVELOPER CUSTOM INSTRUCTION FOR THIS RESPONSE: Incorporate the following custom developer instruction/direction into the reply: "${additionalInstructions.trim()}". Maintain polite tone and keep response length strictly under 320 characters.`;
    }

    let geminiFailureReason: string | undefined = undefined;

    if (effectiveApiKey) {
      try {
        const ai = new GoogleGenAI({ apiKey: effectiveApiKey });

        // Dynamically resolve model from request, env, or live API model discovery
        let targetModel = (model || process.env.GEMINI_MODEL || "").trim();
        if (!targetModel) {
          try {
            const modelsList = await ai.models.list();
            for await (const m of modelsList) {
              const cleanName = (m.name || "").replace("models/", "");
              if (
                cleanName.includes("gemini") &&
                cleanName.includes("flash") &&
                !cleanName.includes("embedding")
              ) {
                targetModel = cleanName;
                break;
              }
            }
          } catch {}
        }
        if (!targetModel) targetModel = "gemini-1.5-flash";

        const response = await ai.models.generateContent({
          model: targetModel,
          contents: prompt,
        });

        let replyText = response.text?.trim() || "";

        // Strip accidental "Google Play User" greetings or references if LLM included it
        replyText = replyText
          .replace(/^Hi\s+Google\s+Play\s+User[,!]?\s*/i, "Hi, ")
          .replace(/^Hello\s+Google\s+Play\s+User[,!]?\s*/i, "Hello, ")
          .replace(/^Dear\s+Google\s+Play\s+User[,!]?\s*/i, "Hello, ")
          .replace(/\bGoogle\s+Play\s+User\b/gi, "there");

        // Guarantee response is strictly within Play Store's 350-character limit
        if (replyText.length > 340) {
          const cutIndex = replyText.lastIndexOf(".", 335);
          if (cutIndex > 150) {
            replyText = replyText.slice(0, cutIndex + 1);
          } else {
            replyText = replyText.slice(0, 335) + "...";
          }
        }

        if (replyText) {
          const isReplyNonEnglish = /[^\x00-\x7F]/.test(replyText);
          let translatedReplyText: string | undefined = undefined;
          if (isReplyNonEnglish) {
            translatedReplyText = await translateToEnglishFree(replyText);
          }

          return NextResponse.json({
            success: true,
            replyText,
            translatedReplyText,
            model: targetModel,
            confidenceScore: 0.96,
            generatedAt: new Date().toISOString(),
          });
        }
      } catch {
        geminiFailureReason = "Gemini unavailable. Check key, model and quota.";
      }
    } else {
      geminiFailureReason =
        "Gemini API Key is not configured. Please add your key in the Settings tab.";
    }

    // Fallback Smart Rule Engine when Gemini API key is not configured or failed
    const isGenericAuthor =
      !authorName ||
      authorName.trim() === "" ||
      /^google\s*play\s*user$/i.test(authorName.trim());
    const salutation = isGenericAuthor ? "Hi," : `Hi ${authorName},`;
    let replyText = "";

    if (rating <= 2) {
      if (hasBugOrLagKeywords && isOutdatedVersion && latestPatchNote) {
        replyText = `${salutation} thank you for your feedback! We noticed you are using an older version of our app. We've released performance updates and bug fixes in our latest update. Please update your app from Google Play to the latest version to see if this resolves the issue!`;
      } else if (hasBugOrLagKeywords) {
        replyText = `${salutation} thank you for bringing this to our attention! We are actively working to resolve issues reported by users. Please make sure your app is updated to the latest release on Google Play, or contact our support team directly so we can assist you!`;
      } else {
        replyText = `${salutation} thank you for your feedback! We apologize for any inconvenience you experienced and are continuously working on overall performance improvements.`;
      }
    } else if (rating === 3) {
      if (hasBugOrLagKeywords && isOutdatedVersion && latestPatchNote) {
        replyText = `${salutation} thank you for sharing your thoughts! Please update your app from Google Play to our latest release for performance enhancements and bug fixes.`;
      } else {
        replyText = `${salutation} thank you for sharing your thoughts! We've noted your feedback and will incorporate improvements in our upcoming update.`;
      }
    } else {
      replyText = `${salutation} thank you so much for the ${rating}-star review! We're glad to hear you are enjoying the app. Happy using!`;
    }

    const isReplyNonEnglish = /[^\x00-\x7F]/.test(replyText);
    let translatedReplyText: string | undefined = undefined;
    if (isReplyNonEnglish) {
      translatedReplyText = await translateToEnglishFree(replyText);
    }

    return NextResponse.json({
      success: true,
      replyText,
      translatedReplyText,
      model: "smart-fallback-engine",
      confidenceScore: 0.92,
      fallbackReason: geminiFailureReason,
      generatedAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to generate AI reply" },
      { status: 500 },
    );
  }
}

async function translateToEnglishFree(
  text: string,
): Promise<string | undefined> {
  if (!text) return undefined;
  try {
    const res = await freeTranslateService(text);
    return res?.translatedText;
  } catch {
    return undefined;
  }
}
