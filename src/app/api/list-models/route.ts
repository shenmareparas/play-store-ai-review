import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

interface ListModelsRequest {
  apiKey?: string;
}

export async function POST(req: Request) {
  try {
    const body: ListModelsRequest = await req.json();
    const { apiKey } = body;

    const effectiveApiKey = apiKey || process.env.GEMINI_API_KEY;

    if (!effectiveApiKey) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Gemini API key is missing. Please configure your key in Settings.",
          isKeyMissing: true,
        },
        { status: 401 },
      );
    }

    const ai = new GoogleGenAI({ apiKey: effectiveApiKey });
    const modelsList: {
      name: string;
      displayName: string;
      description?: string;
    }[] = [];

    try {
      const response = await ai.models.list();

      // Iterate through models and filter text generation models
      for await (const m of response) {
        const rawName = m.name || "";
        const cleanName = rawName.startsWith("models/")
          ? rawName.replace("models/", "")
          : rawName;

        // Include generateContent models (gemini models)
        if (
          cleanName.includes("gemini") &&
          !cleanName.includes("embedding") &&
          !cleanName.includes("imagen") &&
          !cleanName.includes("audio") &&
          !cleanName.includes("tts")
        ) {
          modelsList.push({
            name: cleanName,
            displayName: m.displayName || cleanName,
            description: m.description || undefined,
          });
        }
      }
    } catch {
      // Fallback via direct REST call if SDK iterator has issues
      const restRes = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models",
        { headers: { "x-goog-api-key": effectiveApiKey } },
      );
      if (restRes.ok) {
        const restData = await restRes.json();

        if (restData && restData.models) {
          restData.models.forEach(
            (m: {
              name: string;
              displayName?: string;
              description?: string;
              supportedGenerationMethods?: string[];
            }) => {
              const rawName = m.name || "";
              const cleanName = rawName.startsWith("models/")
                ? rawName.replace("models/", "")
                : rawName;
              const supportedMethods = new Set(
                m.supportedGenerationMethods || [],
              );

              if (
                cleanName.includes("gemini") &&
                supportedMethods.has("generateContent")
              ) {
                modelsList.push({
                  name: cleanName,
                  displayName: m.displayName || cleanName,
                  description: m.description || undefined,
                });
              }
            },
          );
        }
      }
    }

    // Sort models with flash models first
    modelsList.sort((a, b) => {
      if (a.name.includes("flash") && !b.name.includes("flash")) return -1;
      if (!a.name.includes("flash") && b.name.includes("flash")) return 1;
      return a.name.localeCompare(b.name);
    });

    return NextResponse.json({
      success: true,
      count: modelsList.length,
      models: modelsList,
      fetchedAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch available Gemini models from Google AI Studio.",
      },
      { status: 500 },
    );
  }
}
