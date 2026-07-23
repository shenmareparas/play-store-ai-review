# Google Play Store AI Review & Direct Reply Manager

A Next.js console for Android developer relations teams: fetch live Google Play reviews, sync full historical CSV reports from Cloud Storage, generate contextual Gemini AI developer replies, and push approved responses straight back to Play Console.

![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js) ![React](https://img.shields.io/badge/React-19-sky?style=flat-square&logo=react) ![Bun](https://img.shields.io/badge/Bun-v1.3+-amber?style=flat-square&logo=bun) ![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v4-sky?style=flat-square&logo=tailwindcss) ![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-Base%20UI-slate?style=flat-square) ![Gemini](https://img.shields.io/badge/Gemini_AI-Dynamic_Models-purple?style=flat-square&logo=google) ![Google Play](https://img.shields.io/badge/Google_Play_Developer_API-v3-green?style=flat-square&logo=googleplay)

---

## Key Features

- **Live Google Play review fetching**
  - Official Google Play Developer API (`androidpublisher_v3`) via service account credentials.
  - Page-token pagination (default up to 1000 reviews, hard cap 5000).
  - Auto-fetch on load when package name + service account JSON are already saved.
- **Historical review import (two paths)**
  - **Import CSV** — upload monthly/annual Play Console review reports (preserves official Review IDs).
  - **Sync Cloud Storage** — one-click pull of all `gs://pubsite_prod_rev_.../reviews/` CSV reports via `@google-cloud/storage`.
- **Zero-cost review translation**
  - Prefers Play Console free auto-translations (`userComment.originalText` vs `userComment.text`).
  - Falls back to free Google Translate (`client=gtx`) for non-English / non-ASCII text.
  - Human-readable language badges via `languageUtils.ts`.
- **Device & version context**
  - Device manufacturer/model, Android SDK, app version name/code, language, optional RAM.
- **Live release patch notes**
  - Fetches production / beta / alpha / internal track changelogs from Play Console.
  - Also backfills historical version stubs from recent reviews.
  - Manual add/edit in the Patch Notes tab; persisted in `localStorage`.
- **Search, sort & filter**
  - Live search by reviewer name, review text, or device.
  - Sort: Newest, Oldest, Lowest Rating, Highest Rating.
  - Filters: star rating, reply status (Pending / Pushed), app version.
  - Glassmorphism filter bar with “Showing X of Y” count pill.
- **Dual-key review deduplication**
  - Merges by **Review ID** and **content signature** (`authorName_reviewText_date`).
  - Auto-dedupe on mount; one-click **Deduplicate Storage** in the filter bar.
- **Dynamic Gemini model discovery**
  - Settings → **Fetch Available Models** (`/api/list-models`).
  - Exact model badge on each AI reply card (e.g. `gemini-2.0-flash`).
- **Gemini AI reply engine**
  - Context: rating, author, device metadata, active patch notes, configurable reply tone.
  - Guardrails: never mention device models, OS versions, or app/build numbers in the reply text.
  - Smart rule-based fallback when no Gemini key is set.
  - Per-review generate / edit / regenerate + **Batch Reply** for all pending drafts.
- **Direct push to Play Console**
  - One-click `androidpublisher.reviews.reply` after you approve a draft.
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
   git clone https://github.com/shenmareparas/play-store-ai-review.git
   cd play-store-ai-review
   ```

2. Install dependencies:

   ```bash
   bun install
   ```

3. (Optional) Create `.env.local`:

   ```env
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

| Command        | Description              |
|----------------|--------------------------|
| `bun dev`      | Development server       |
| `bun run build`| Production build         |
| `bun start`    | Serve production build   |
| `bun run lint` | ESLint                   |

---

## How to Get Credentials

### 1. Google Play Service Account JSON

1. In [Google Cloud Console](https://console.cloud.google.com/), enable **Google Play Android Developer API**.
2. Create a **Service Account** → **Keys** → **Create new key (JSON)** and download it.
3. In [Google Play Console](https://play.google.com/console) → **Users & permissions**, invite the service account email with **Reply to reviews** (and report/read access as needed).
4. Paste the JSON into **Settings**, or set `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` in `.env.local`.
5. Optionally click **Auto-Detect Apps** to list packages authorized for that account.

### 2. Gemini API Key

1. Create a key at [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Paste it in **Settings** and click **Fetch Available Models**.
3. Pick a model (flash models are sorted first). Without a key, the smart fallback engine still generates basic replies.

### 3. Cloud Storage URI (historical reviews)

1. Play Console → **Download reports** → **Reviews**.
2. Click **Copy Cloud Storage URI** (e.g. `gs://pubsite_prod_rev_.../reviews/`).
3. Paste into Settings. Use **Sync Cloud Storage** on the Reviews tab to import every monthly CSV.

### 4. Manual CSV import

1. Export reviews from Play Console (**Download reports → Reviews** or **Quality → Reviews → Export CSV**).
2. Click **Import CSV** on the Reviews tab.
3. Rows keep official Review IDs so AI drafts can still be pushed via the API.

---

## Project Architecture

```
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
│   └── page.tsx                           # Dashboard: tabs, filters, state
├── components/
│   ├── ui/                                # shadcn/ui (Base UI primitives)
│   ├── MetadataCard.tsx                   # Device / version / language badges
│   ├── PatchNotesManager.tsx              # Release notes editor + live fetch
│   ├── ReviewCard.tsx                     # Review UI, translation, AI draft, push
│   ├── SettingsTab.tsx                    # Credentials, apps, models, storage URI
│   ├── ThemeToggle.tsx                    # Light / Dark / System
│   └── theme-provider.tsx
├── data/
│   └── mockData.ts                        # Empty default arrays (no fake reviews)
├── lib/
│   ├── csvParser.ts                       # Play Console CSV parse + package filter
│   ├── languageUtils.ts                   # ISO 639-1 → readable language names
│   └── utils.ts                           # cn() helper
└── types/
    └── playstore.ts                       # Review, DeviceMetadata, config types
```

### Data flow (high level)

```
Settings (SA JSON + package + optional Gemini key + GCS URI)
        │
        ▼
┌───────────────────┐   merge+dedupe    ┌──────────────────┐
│ Live API reviews  │ ───────────────►  │                  │
│ CSV file import   │ ───────────────►  │  localStorage    │
│ GCS bucket sync*  │ ── replace all ─► │  reviews state   │
└───────────────────┘                   └────────┬─────────┘
                                                 │
                    patch notes ◄────────────────┤
                                                 ▼
                              ReviewCard → generate-reply → push-reply
```

\* **Sync Cloud Storage** replaces the in-memory/local review list with the full bucket parse (by Review ID). Live fetch and CSV import **merge** into existing data.

### localStorage keys

| Key                       | Contents                          |
|---------------------------|-----------------------------------|
| `playstore_ai_config`     | Package, keys, model, storage URI |
| `playstore_ai_reviews`    | Full review list + AI/pushed state|
| `playstore_ai_patchnotes` | Release notes for AI context      |

---

## API Routes

All routes are `POST` JSON handlers under `src/app/api/`.

| Route                      | Purpose |
|----------------------------|---------|
| `/api/fetch-reviews`       | Live `reviews.list` + pagination + free translation |
| `/api/fetch-bucket-reviews`| Download/parse all CSVs from Play Console GCS URI |
| `/api/fetch-patchnotes`    | Track release notes + historical version stubs |
| `/api/list-apps`           | Discover packages for the service account |
| `/api/list-models`         | List Gemini models for the API key |
| `/api/generate-reply`      | Contextual Gemini reply (or smart fallback) |
| `/api/push-reply`          | `reviews.reply` push to Play Console |

---

## Tech Stack

| Layer        | Choice |
|--------------|--------|
| Framework    | Next.js 16 (App Router), React 19 |
| Runtime      | Bun |
| Play API     | `googleapis` (`androidpublisher` v3) |
| Historical   | `@google-cloud/storage` + `csvParser.ts` |
| AI           | `@google/genai` (dynamic models) |
| UI           | shadcn/ui + `@base-ui/react`, Tailwind CSS v4 |
| Icons        | `lucide-react` |
| Themes       | `next-themes` |

---

## UI Tabs

1. **Reviews** — fetch / import / cloud sync, search & filters, batch AI, per-card generate & push  
2. **Patch Notes** — live fetch from Console tracks, manual create/delete, AI context  
3. **Settings** — service account JSON, package name, storage URI, Gemini key & model picker  

---

## Notes & Limitations

- Replies require a valid official **Review ID** (live API, CSV, or bucket import). Synthetic IDs cannot be pushed.
- Live API review volume depends on Google’s retention window; use CSV / Cloud Storage for full history.
- Free Translate is best-effort and rate-limited by Google’s public endpoint.
- Service account JSON and API keys stored in `localStorage` stay on the user’s machine; treat the browser as trusted.
- `isMockMode` exists on the config type for future use; the app does **not** load mock reviews by default.
