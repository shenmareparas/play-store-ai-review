/**
 * Zero-cost translation utility for reviews and developer responses.
 * Uses robust free Google Translate endpoints (dict-chrome-ex, at) with
 * fallback to MyMemory to avoid 429 rate limits or blocked responses.
 */

export interface TranslationResult {
  translatedText: string;
  detectedLanguage?: string;
}

export async function translateToEnglishFree(
  text: string,
  hintLanguage?: string,
): Promise<TranslationResult | null> {
  const trimmed = text?.trim();
  if (!trimmed) return null;

  // 1. Primary: Google Translate (dict-chrome-ex client)
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl=auto&tl=en&dt=t&q=${encodeURIComponent(trimmed)}`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data[0])) {
        const translated = data[0]
          .map((part: string[]) => part[0])
          .join("")
          .trim();
        const detectedLang =
          typeof data[2] === "string" ? data[2] : hintLanguage;
        if (translated && translated.toLowerCase() !== trimmed.toLowerCase()) {
          return { translatedText: translated, detectedLanguage: detectedLang };
        }
      }
    }
  } catch {
    // continue to fallback
  }

  // 2. Secondary: Google Translate (Android Translate client)
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=at&sl=auto&tl=en&dt=t&q=${encodeURIComponent(trimmed)}`;
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "GoogleTranslate/6.28.0.05.357839667 (Linux; U; Android 10; Pixel 4)",
      },
    });
    if (res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data[0])) {
        const translated = data[0]
          .map((part: string[]) => part[0])
          .join("")
          .trim();
        const detectedLang =
          typeof data[2] === "string" ? data[2] : hintLanguage;
        if (translated && translated.toLowerCase() !== trimmed.toLowerCase()) {
          return { translatedText: translated, detectedLanguage: detectedLang };
        }
      }
    }
  } catch {
    // continue to fallback
  }

  // 3. Tertiary: MyMemory Translation API (requires valid 2-letter language pair)
  try {
    const validLang =
      hintLanguage && /^[a-z]{2}/i.test(hintLanguage.trim())
        ? hintLanguage.trim().slice(0, 2).toLowerCase()
        : null;
    if (validLang && validLang !== "en") {
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(trimmed)}&langpair=${validLang}|en`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        const translated = data?.responseData?.translatedText?.trim();
        if (
          translated &&
          !translated.includes("INVALID SOURCE LANGUAGE") &&
          !translated.includes("MYMEMORY WARNING") &&
          translated.toLowerCase() !== trimmed.toLowerCase()
        ) {
          return { translatedText: translated, detectedLanguage: validLang };
        }
      }
    }
  } catch {
    // all fallbacks exhausted
  }

  return null;
}
