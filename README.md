<p align="center">
  <img src="public/review-desk.svg" alt="Review Desk logo" width="96" height="96" />
</p>

# Review Desk for Google Play

Review Desk helps Android teams collect Google Play feedback, draft replies with Gemini and review each response before publishing. Start with a CSV or connect a Play service account for live sync.

[Architecture audit](docs/architecture.md) · [Performance audit](docs/performance.md) · [Agent guide](.agents/AGENTS.md) · [React Doctor](.agents/skills/react-doctor/SKILL.md)

![Review Desk inbox in dark mode](docs/screenshots/inbox-dark.png)

## Working with reviews

- Connect a package in Settings. Sync live reviews, upload CSV files or import Cloud Storage history. Use a trusted private deployment because the API routes can use server credentials.
- Browse the inbox with J and K. Filter by date, language, version, stars or status. Select reviews and draft missing replies in groups of four. Only a confirmed individual reply can be published.
- Manual edits persist in this browser. Undo restores the last draft after regeneration. Replies are limited to 350 characters. CSV placeholder IDs need a matching live review before publication.
- Overview links to filtered queues. Analytics exports the date range as CSV and optionally sends up to 100 recent review texts to Gemini for theme analysis.
- Compare releases and select which notes to include in AI context.
- Browser storage is scoped by package for reviews, sync timestamps and notes. Legacy data is copied for the original package. Settings remain browser-wide. Prefer server environment variables for keys.

## Checks

Use `bun run check` for formatting checks, native lint, Next.js ESLint rules, type checking and unit tests. GitHub Actions runs the same checks and builds on pull requests and pushes to main. TypeScript 6 is retained because typescript-eslint currently rejects TypeScript 7.

## Deployment

The public product page lives at `/` and the workspace at `/console`. Set `SITE_URL` to the absolute public origin before building. Vercel deployments can also use `VERCEL_PROJECT_PRODUCTION_URL`. Without either setting, canonical and social image URLs are omitted and the sitemap has no entries.

There is no built-in authentication. Keep `/console` and `/api/*` behind deployment access controls if you configure server credentials. Search indexing rules do not restrict access.

## Quick Start

### Prerequisites

- [Bun](https://bun.sh) 1.5.0 and Node.js 24 installed

### Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/shenmareparas/play-store-ai-review.git
   cd play-store-ai-review
   ```

2. Install dependencies:

   ```bash
   bun install --frozen-lockfile
   ```

3. (Optional) Create `.env.local` (or copy `.env.example`):

   ```env
   NEXT_PUBLIC_DEFAULT_PACKAGE_NAME="com.example.myapp"
   GEMINI_API_KEY="your_google_gemini_api_key_here"
   GOOGLE_PLAY_SERVICE_ACCOUNT_JSON='{"type": "service_account", ...}'
   GOOGLE_PLAY_STORAGE_URI="gs://pubsite_prod_rev_XXXX/reviews/"
   ```

   Optional server defaults include `GEMINI_MODEL` and `GEMINI_SYSTEM_PROMPT`. Resetting the prompt in Settings restores the shared application default. Credentials entered in Settings are saved in plaintext in browser storage and can override server defaults.

4. Start the dev server:

   ```bash
   bun dev
   ```

5. Open [http://localhost:3000](http://localhost:3000) or go directly to [the console](http://localhost:3000/console). Sync timestamps use UTC.

### Scripts

| Command                       | Description                                    |
| ----------------------------- | ---------------------------------------------- |
| `bun dev`                     | Development server                             |
| `bun run build`               | Production build                               |
| `bun start`                   | Serve production build                         |
| `bun fmt` | Format source and tests |
| `bun run fmt:check` | Verify formatting without edits |
| `bun lint` | Native Bun lint |
| `bun run lint:next` | ESLint with Next.js rules |
| `bun test` | Offline unit and API validation tests |
| `bun run check` | All checks before build |
| `bun run doctor --scope full --no-score`  | React codebase health & architecture scan      |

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
3. Paste into Settings. Sync Cloud Storage to merge monthly reports into the active package. Existing drafts are preserved.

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
| `/api/themes` | Optional Gemini summary of recent feedback |
| `/api/push-reply`           | `reviews.reply` push to Play Console                |

---

## Tech Stack

| Layer      | Choice                                        |
| ---------- | --------------------------------------------- |
| Framework  | Next.js 16 (App Router), React 19             |
| Runtime    | Bun                                           |
| Play API   | `googleapis` (`androidpublisher` v3)          |
| Historical | `@google-cloud/storage` + `src/features/reviews/parse-play-csv.ts`      |
| AI         | `@google/genai` (dynamic model list)          |
| UI         | shadcn/ui + `@base-ui/react`, Tailwind CSS v4 |
| Icons      | `lucide-react`                                |
| Themes     | `next-themes`                                 |
