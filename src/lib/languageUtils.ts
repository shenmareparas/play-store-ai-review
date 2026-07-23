// Helper mapping ISO 639-1 language codes to human-readable names
export const LANGUAGE_NAME_MAP: Record<string, string> = {
  en: 'English',
  'en-us': 'English (US)',
  'en-gb': 'English (UK)',
  es: 'Spanish',
  'es-es': 'Spanish (Spain)',
  'es-419': 'Spanish (Latin America)',
  hi: 'Hindi',
  fr: 'French',
  de: 'German',
  it: 'Italian',
  pt: 'Portuguese',
  'pt-br': 'Portuguese (Brazil)',
  ru: 'Russian',
  ja: 'Japanese',
  ko: 'Korean',
  zh: 'Chinese',
  'zh-cn': 'Chinese (Simplified)',
  'zh-tw': 'Chinese (Traditional)',
  ar: 'Arabic',
  tr: 'Turkish',
  nl: 'Dutch',
  pl: 'Polish',
  id: 'Indonesian',
  vi: 'Vietnamese',
  th: 'Thai',
  uk: 'Ukrainian',
  cs: 'Czech',
  ro: 'Romanian',
  hu: 'Hungarian',
  el: 'Greek',
  sv: 'Swedish',
  da: 'Danish',
  fi: 'Finnish',
  no: 'Norwegian',
  he: 'Hebrew',
  bn: 'Bengali',
  ms: 'Malay',
  fa: 'Persian',
  ur: 'Urdu',
  mr: 'Marathi',
  ta: 'Tamil',
  te: 'Telugu',
  kn: 'Kannada',
  ml: 'Malayalam',
  gu: 'Gujarati',
  pa: 'Punjabi'
};

export function getReadableLanguageName(codeOrName?: string): string {
  if (!codeOrName) return 'Unknown Language';
  const clean = codeOrName.trim().toLowerCase();
  
  if (LANGUAGE_NAME_MAP[clean]) {
    return LANGUAGE_NAME_MAP[clean];
  }

  // If already full English name e.g. "Spanish" or "Hindi"
  if (codeOrName.length > 3 && !codeOrName.includes('-')) {
    return codeOrName;
  }

  // Try matching primary language code (e.g. "es-MX" -> "es")
  const primary = clean.split('-')[0];
  if (LANGUAGE_NAME_MAP[primary]) {
    return LANGUAGE_NAME_MAP[primary];
  }

  return codeOrName;
}
