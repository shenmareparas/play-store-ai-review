# Play Store AI Review & Reply Manager - Comprehensive Project Context

This document provides a complete technical reference for the **Play Store AI Review & Reply Manager** application.

---

## 🎯 Overview & Core Purpose

The **Play Store AI Review & Reply Manager** is a Next.js application designed for mobile app developer relations and support teams. It streamlines Google Play Store review management by:

1. **Fetching Live Reviews**: Connects directly to the official **Google Play Developer API** (`googleapis` `androidpublisher_v3`) using Service Account Credentials to fetch real-time user reviews with page token pagination up to 500 items.
2. **Zero-Cost Review Translation**: Reads Google Play's native free auto-translations (`userComment.originalText` vs `userComment.text`) and falls back to Google Translate's free web endpoint (`client=gtx`) for zero-cost non-English review translations.
3. **Human-Readable Language Badges**: Uses `languageUtils.ts` to map ISO 639-1 language codes into human-readable language names (e.g. Spanish, Hindi, French, German, Japanese).
4. **Device & Environment Specs**: Displays Play Store user reviews alongside detailed device/environment metadata (Manufacturer, Product Name, Android SDK level, App version code/name, Language).
5. **Live Patch Notes Release History**: Queries Google Play Console tracks via `androidpublisher.edits.tracks` and historical user reviews to list all live and past app version changelogs without hardcoded mock data.
6. **Auto-Detect App Packages**: Includes `/api/list-apps` to query authorized applications under the configured Service Account credentials.
7. **Dynamic Gemini Model Discovery**: Queries live available Gemini models via `/api/list-models` (`gemini-2.0-flash`, `gemini-1.5-flash`, `gemini-1.5-pro`, etc.) and displays the exact model badge on each generated reply card.
8. **Contextual AI Generation**: Leverages Google Gemini AI to craft developer responses taking user ratings and active patch notes into account, strictly omitting device model names, OS versions, and app build numbers.
9. **Direct Play Console Push**: Executes one-click official response pushes back to Google Play Console via `androidpublisher.reviews.reply`.
10. **Advanced Live Filtering & Search**: Instant keyword search, sorting (Newest, Oldest, Rating), rating filter, status filter, and app version filter.

---

## 🛠️ Technical Stack & Dependencies

- **Framework**: Next.js 14+ (App Router, Server-rendered Client Components, API Routes)
- **Runtime & Package Manager**: `bun` (`bun dev`, `bun add`, `bun run build`)
- **Play Store API Client**: `googleapis` (`androidpublisher_v3`)
- **UI Components**: `shadcn/ui` with `@base-ui/react` primitives:
  - `Card`, `CardHeader`, `CardTitle`, `CardContent`, `CardFooter`
  - `Button`, `Badge`, `Input`, `Textarea`, `Select`, `Dialog`, `DropdownMenu`
- **Styling**: Tailwind CSS v4 with OKLCH / HSL theme variables defined in `globals.css`
- **Typography**: Google Fonts via `next/font/google`:
  - UI Body: `Inter`
  - Headings: `Plus_Jakarta_Sans`
  - Monospace / Tech Specs: `JetBrains_Mono`
- **Theming**: `next-themes` (`ThemeProvider` set to `defaultTheme="system"` with `ThemeToggle`)
- **AI Integration**: `@google/genai` (Models: `gemini-2.0-flash`, `gemini-1.5-flash`, `gemini-1.5-pro`...) with dynamic model discovery and smart fallback generator.

---

## 🔐 Credentials & Setup

### 1. Google Play Developer API (Service Account JSON)
- **Required**: Google Cloud Service Account JSON key with **Google Play Android Developer API** enabled and invited to Google Play Console with *Reply to reviews* access.
- **Config**: Configurable via the **Settings** tab in the UI (with auto-save in `localStorage`) or `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` environment variable in `.env.local`.

### 2. Gemini API Key & Model Selection
- **Required for Gemini AI**: API key from Google AI Studio.
- **Dynamic Model Discovery**: Click *Fetch Available Models* in Settings to pull all active models available for your key.
- **Config**: Configurable via the **Settings** tab or `GEMINI_API_KEY` in `.env.local`.

---

## 🤖 API Endpoints

- `POST /api/fetch-bucket-reviews`: Downloads and parses all historical review CSV report files directly from Google Cloud Storage URI (`gs://pubsite_prod_rev_.../reviews/`) using `@google-cloud/storage`.
- `POST /api/fetch-reviews`: Fetches live Play Store user reviews via `androidpublisher.reviews.list` with full page token pagination and zero-cost auto-translation.
- `POST /api/fetch-patchnotes`: Fetches live and historical release changelogs from Google Play Console tracks.
- `POST /api/list-apps`: Discovers authorized applications listed under the Service Account.
- `POST /api/list-models`: Fetches live available Gemini models from Google AI Studio.
- `POST /api/push-reply`: Sends official developer reply back to Play Store via `androidpublisher.reviews.reply`.
- `POST /api/generate-reply`: Passes user feedback, rating, and patch notes to the selected Gemini model while suppressing version and device model names.

---

## 📂 Complete File Structure

```
/Users/parasshenmare/Developer/other_projects/play-store-ai-review/
├── .agents/
│   ├── AGENTS.md                     # LLM agent guidelines & architecture rules
│   └── PROJECT_CONTEXT.md            # Comprehensive technical reference (This file)
├── README.md                         # Repository documentation & setup guide
├── next.config.ts                    # Next.js configuration
├── package.json                      # Project dependencies & scripts
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── fetch-bucket-reviews/
│   │   │   │   └── route.ts          # Google Cloud Storage bucket URI reviews fetcher & parser
│   │   │   ├── fetch-patchnotes/
│   │   │   │   └── route.ts          # Official Google Play Console release patch notes API
│   │   │   ├── fetch-reviews/
│   │   │   │   └── route.ts          # Official Google Play Developer API review fetching & translation
│   │   │   ├── generate-reply/
│   │   │   │   └── route.ts          # Dynamic Gemini AI reply generator
│   │   │   ├── list-apps/
│   │   │   │   └── route.ts          # Google Play authorized application discovery API
│   │   │   ├── list-models/
│   │   │   │   └── route.ts          # Live Gemini model discovery API
│   │   │   └── push-reply/
│   │   │       └── route.ts          # Official Google Play Developer API reply push
│   │   ├── globals.css               # Design tokens & theme variables
│   │   ├── layout.tsx                # Root layout with fonts & ThemeProvider
│   │   └── page.tsx                  # Dashboard, live review feed, search & filters
│   ├── components/
│   │   ├── ui/                       # shadcn/ui components (card, button, input...)
│   │   ├── MetadataCard.tsx          # Device metadata display component
│   │   ├── PatchNotesManager.tsx     # Release patch notes manager & live fetch
│   │   ├── ReviewCard.tsx            # Review card, translation display, AI reply with exact model badge & direct push
│   │   ├── SettingsTab.tsx           # Credentials manager, auto-detect apps, fetch live models & setup guide
│   │   ├── ThemeToggle.tsx           # Dark/Light theme switcher
│   │   └── theme-provider.tsx        # Theme provider wrapper
│   ├── data/
│   │   └── mockData.ts               # Pure state initializers (empty default arrays)
│   ├── lib/
│   │   ├── csvParser.ts              # Play Console CSV parser, package name filter & free translation
│   │   └── languageUtils.ts          # ISO 639-1 language code formatting helper
│   └── types/
│       └── playstore.ts              # TypeScript interfaces
```
