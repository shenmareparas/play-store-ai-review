# Google Play Store AI Review & Direct Reply Manager

A Next.js console for Android developer relations teams: fetch live Google Play reviews, sync full historical CSV reports from Cloud Storage, generate contextual Gemini AI developer replies with custom system prompts & per-review instructions ("Instruct AI"), and push approved responses straight back to Play Console.

![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js) ![React](https://img.shields.io/badge/React-19-sky?style=flat-square&logo=react) ![Bun](https://img.shields.io/badge/Bun-v1.3+-amber?style=flat-square&logo=bun) ![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v4-sky?style=flat-square&logo=tailwindcss) ![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-Base%20UI-slate?style=flat-square) ![Gemini](https://img.shields.io/badge/Gemini_AI-Dynamic_Models-purple?style=flat-square&logo=google) ![Google Play](https://img.shields.io/badge/Google_Play_Developer_API-v3-green?style=flat-square&logo=googleplay)

---

## Key Features

- **Live Google Play review fetching**
  - Official Google Play Developer API (`androidpublisher_v3`) via service account credentials.
  - Page-token pagination (default up to 1000 reviews, hard cap 5000).
  - Auto-fetch on load when package name + service account JSON are saved.
- **Historical review import (two paths)**
  - **Import CSV** — upload monthly/annual Play Console review reports (preserves official Review IDs).
  - **Sync Cloud Storage** — one-click pull of all `gs://pubsite_prod_rev_.../reviews/` CSV reports via `@google-cloud/storage`.
- **Zero-cost multi-tier review translation**
  - Prefers Play Console free auto-translations (`userComment.originalText` vs `userComment.text`).
  - Robust multi-tier fallback service (`translateService.ts`) with dictionary, web, app endpoints and sanitized MyMemory fallback.
  - Automatically translates non-English review text and non-English AI responses without requiring third-party API keys.
  - Human-readable language badges via `languageUtils.ts`.
- **Author name sanitization & generic greeting guardrails**
  - Excludes language column matching during CSV parse; sanitizes 2-5 letter language codes (`en`, `es`, `hi`, `fr`, `de`, `pt-BR`) to `'Google Play User'`.
  - Replies generated for generic users (`'Google Play User'` or unknown) greet generally (`Hi,`, `Hello,`) and **never** address or output the literal phrase `'Google Play User'`.
- **Device & version context**
  - Device manufacturer/model, Android SDK, app version name/code, language, optional RAM.
- **Live release patch notes**
  - Fetches production / beta / alpha / internal track changelogs from Play Console.
  - Backfills historical version stubs from recent reviews.
  - Manual add/edit in the Patch Notes tab; persisted in `localStorage`.
- **System Prompt Customization & Interactive Placeholders**
  - Customize AI System Prompt in Settings UI or via `GEMINI_SYSTEM_PROMPT` in `.env.local`.
  - 12 Dynamic Placeholders: `{{authorName}}`, `{{rating}}`, `{{reviewText}}`, `{{replyTone}}`, `{{deviceName}}`, `{{deviceLanguage}}`, `{{appVersionName}}`, `{{appVersionCode}}`, `{{latestAppVersionName}}`, `{{latestAppVersionCode}}`, `{{androidVersion}}`, `{{activePatchNotesText}}`.
  - Interactive **Click-to-Insert** tags grid in Settings tab inserts variables at cursor position.
- **Targeted Per-Review Instructions ("Instruct AI")**
  - Expandable **Instruct AI** panel on each review card (`ReviewCard.tsx`).
  - Custom instruction input + 4 one-click quick preset chips (`Ask for crash log & email support`, `Mention fix coming in next build`, `Apologize & offer promo code`, `Ask user to re-rate if issue resolved`).
- **Outdated App Version Bug/Lag Auto-Update Advice**
  - Detects bug/performance keywords (`buggy`, `laggy`, `bug`, `lag`, `crash`, `freeze`, `slow`, `glitch`) on outdated app versions and explicitly instructs user to update from Google Play.
- **Google Play 350-Character Response Limit Guardrails**
  - Prompt length instruction ($< 320$ chars) & server-side auto-trimming under 340 chars.
  - Server-side `/api/push-reply` length validation ($\le 350$ chars).
  - Live character counter pill (`X / 350 characters`) in `ReviewCard.tsx` with red warning badge and disabled push button if $> 350$ chars.
- **Dynamic Gemini Model Discovery & Smart Fallback Engine**
  - Settings → **Fetch Available Models** (`/api/list-models`).
  - Dynamic live model resolution order: request payload $\rightarrow$ `GEMINI_MODEL` $\rightarrow$ live API model discovery (`ai.models.list()`) $\rightarrow$ fallback.
  - Automatic fallback to local Smart Rule Engine when Gemini API encounters errors or limits, with detailed reason extraction.
- **Persistent Notifications & Live Quota Countdown (`QuotaToast`)**
  - Toast notifications remain on screen until manually dismissed with the `✕` close button.
  - When Gemini free tier quota (429 / Resource Exhausted) is hit, displays a live second-by-second countdown timer (`🕒 Retry in Xh Ym Zs`), fallback engine status, and direct rate-limit documentation links.
- **Direct push to Play Console**
  - One-click `androidpublisher.reviews.reply` after approving a draft.
- **Local persistence**
  - Config, reviews, and patch notes stored in browser `localStorage` across sessions.
- **Theme**
  - Light / Dark / System via `next-themes`.

---

## Quick Start

### Prerequisites

- [Bun](https://bun.sh) (v1.0+) installed

### Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/your-username/play-store-ai-review.git
   cd play-store-ai-review
   ```

2. Install dependencies:

   ```bash
   bun install
   ```

3. (Optional) Create `.env.local` (or copy `.env.example`):

   ```env
   NEXT_PUBLIC_DEFAULT_PACKAGE_NAME="com.example.myapp"
   GEMINI_API_KEY="your_google_gemini_api_key_here"
   GOOGLE_PLAY_SERVICE_ACCOUNT_JSON='{"type": "service_account", ...}'
   GOOGLE_PLAY_STORAGE_URI="gs://pubsite_prod_rev_XXXX/reviews/"
   ```

   Credentials can also be entered entirely in the **Settings** tab (saved to `localStorage`).

4. Start the dev server:

   ```bash
   bun dev
   ```

5. Open [http://localhost:3000](http://localhost:3000).

### Scripts

| Command                       | Description                                    |
| ----------------------------- | ---------------------------------------------- |
| `bun dev`                     | Development server                             |
| `bun run build`               | Production build                               |
| `bun start`                   | Serve production build                         |
| `bun run lint`                | ESLint                                         |
| `bunx react-doctor@latest .`  | React codebase health & architecture scan      |

---

## How to Get Credentials

### 1. Google Play Service Account JSON

1. In [Google Cloud Console](https://console.cloud.google.com/), enable **Google Play Android Developer API**.
2. Create a **Service Account** → **Keys** → **Create new key (JSON)** and download it.
3. In [Google Play Console](https://play.google.com/console) → **Users & permissions**, invite the service account email with **Reply to reviews** (and report/read access as needed).
4. Paste the JSON into **Settings**, or set `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` in `.env.local`.
5. Optionally click **Auto-Detect Authorized Apps** to list packages authorized for that account.

### 2. Gemini API Key

1. Create a key at [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Paste it in **Settings** and click **Fetch Available Models**.
3. Select an active model (flash models are sorted first). Without a key, the smart fallback engine still generates contextual replies.

### 3. Cloud Storage URI (historical reviews)

1. Play Console → **Download reports** → **Reviews**.
2. Click **Copy Cloud Storage URI** (e.g. `gs://pubsite_prod_rev_.../reviews/`).
3. Paste into Settings. Use **Sync Cloud Storage** on the Reviews tab to import every monthly CSV.

---

## Project Architecture

```text
src/
├── app/
│   ├── api/
│   │   ├── fetch-bucket-reviews/route.ts  # GCS historical CSV sync
│   │   ├── fetch-patchnotes/route.ts      # Play Console track release notes
│   │   ├── fetch-reviews/route.ts         # Live reviews + zero-cost translation
│   │   ├── generate-reply/route.ts        # Gemini / fallback reply generator
│   │   ├── list-apps/route.ts             # Authorized app package discovery
│   │   ├── list-models/route.ts           # Live Gemini model list
│   │   └── push-reply/route.ts            # Direct Play Console reply push
│   ├── globals.css                        # Tailwind v4 + theme tokens
│   ├── layout.tsx                         # Fonts + ThemeProvider
│   └── page.tsx                           # Main app shell & layout coordinator
├── components/
│   ├── ui/                                # shadcn/ui (Base UI primitives)
│   ├── InstructAiPanel.tsx                # Expandable per-review directions panel
│   ├── MetadataCard.tsx                   # Device / version / language badges
│   ├── NavigationHeader.tsx               # Top header bar & tab navigation
│   ├── PatchNotesManager.tsx              # Release notes editor + live fetch
│   ├── PushedReplyBox.tsx                 # Published developer reply box
│   ├── ReviewCard.tsx                     # Review item UI & direct push
│   ├── ReviewFeed.tsx                     # Review list renderer & empty state
│   ├── ReviewFilterBar.tsx                # Search, filter, and sort controls
│   ├── ReviewsHeaderControls.tsx          # CSV import, GCS sync, & live fetch buttons
│   ├── SettingsTab.tsx                    # Credentials form & app package selector
│   ├── SystemPromptSettingsCard.tsx       # System prompt editor & placeholder tags
│   ├── ThemeToggle.tsx                    # Light / Dark / System
│   └── theme-provider.tsx
├── data/
│   └── mockData.ts                        # Empty default arrays
├── hooks/
│   └── usePlayStoreActions.ts             # Hook managing Play Store API calls
├── lib/
│   ├── csvParser.ts                       # Play Console CSV parse & author sanitization
│   ├── languageUtils.ts                   # ISO 639-1 → readable language names
│   ├── reviewDedupe.ts                    # Dual-key deduplication helpers
│   └── utils.ts                           # cn() helper
└── types/
    └── playstore.ts                       # Review, DeviceMetadata, config types & storage keys
```

---

## API Routes

All routes are `POST` JSON handlers under `src/app/api/`.

| Route                       | Purpose                                             |
| --------------------------- | --------------------------------------------------- |
| `/api/fetch-reviews`        | Live `reviews.list` + pagination + free translation |
| `/api/fetch-bucket-reviews` | Download/parse all CSVs from Play Console GCS URI   |
| `/api/fetch-patchnotes`     | Track release notes + historical version stubs     |
| `/api/list-apps`            | Discover packages for the service account           |
| `/api/list-models`          | List Gemini models for the API key                  |
| `/api/generate-reply`       | Contextual Gemini reply (or smart fallback)         |
| `/api/push-reply`           | `reviews.reply` push to Play Console                |

---

## Tech Stack

| Layer      | Choice                                        |
| ---------- | --------------------------------------------- |
| Framework  | Next.js 16 (App Router), React 19             |
| Runtime    | Bun                                           |
| Play API   | `googleapis` (`androidpublisher` v3)          |
| Historical | `@google-cloud/storage` + `csvParser.ts`      |
| AI         | `@google/genai` (dynamic model list)          |
| UI         | shadcn/ui + `@base-ui/react`, Tailwind CSS v4 |
| Icons      | `lucide-react`                                |
| Themes     | `next-themes`                                 |
