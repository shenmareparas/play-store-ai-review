export interface DeviceMetadata {
  deviceName: string; // e.g., "Redmi Note 14"
  deviceLanguage: string; // e.g., "English"
  appVersionCode: number; // e.g., 3
  appVersionName: string; // e.g., "1.0.2"
  androidVersion: string; // e.g., "Android 16 (SDK 36)"
  ramMb?: number;
  screenDensityDpi?: number;
  cpuArchitecture?: string;
}

export interface Review {
  source?: "Live" | "CSV" | "Cloud";
  draft?: string;
  previous?: string;
  failure?: string;
  id: string;
  authorName: string;
  authorAvatar?: string;
  rating: number; // 1 - 5
  reviewText: string;
  translatedText?: string;
  originalLanguage?: string;
  reviewDate: string;
  metadata: DeviceMetadata;
  status: "PENDING" | "APPROVED" | "REPLIED" | "DISMISSED";
  aiReply?: {
    text: string;
    translatedText?: string;
    generatedAt: string;
    model: string;
    confidenceScore?: number;
    detectedSentiment?: "positive" | "negative" | "neutral" | "bug_report";
    fallbackReason?: string;
  };
  pushedReply?: {
    text: string;
    pushedAt: string;
    pushedBy: string;
  };
}

export interface ReleasePatchNote {
  id: string;
  versionName: string;
  versionCode: number;
  releaseDate: string;
  title: string;
  excluded?: boolean;
  highlights: string[];
  bugFixes: string[];
  knownIssues: string[];
  status: "CURRENT" | "ARCHIVED";
}

export interface PlayStoreConfig {
  packageName: string;
  appName: string;
  geminiApiKey: string;
  geminiModel?: string;
  customSystemPrompt?: string;
  autoGenerateOnFetch: boolean;
  replyTone:
    | "Professional"
    | "Empathetic & Friendly"
    | "Concise & Direct"
    | "Technical Support";
  serviceAccountJson?: string;
  storageBucketUri?: string;
  isMockMode: boolean;
}

export const PLAYSTORE_STORAGE_KEYS = {
  CONFIG: "playstore_ai_config:v1",
  REVIEWS: "playstore_ai_reviews:v1",
  PATCHNOTES: "playstore_ai_patchnotes:v1",

  LEGACY_CONFIG: "playstore_ai_config",
  LEGACY_REVIEWS: "playstore_ai_reviews",
  LEGACY_PATCHNOTES: "playstore_ai_patchnotes",
} as const;
