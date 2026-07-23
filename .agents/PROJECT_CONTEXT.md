# Play Store AI Review & Reply Manager — Project Context

Comprehensive technical reference for humans and coding agents working on this repository.

---

## Overview & purpose

**Play Store AI Console** is a Next.js app for mobile developer relations / support teams. It centralizes Google Play review operations:

1. Pull **live** reviews from the official Play Developer API.
2. Import **historical** reviews via CSV upload or full **Cloud Storage** report sync.
3. Show device/environment metadata and free English translations.
4. Load **release notes** from Play Console tracks as AI context.
5. Draft **Gemini** (or fallback) developer replies with strict omission guardrails.
6. **Push** approved replies back to Play Console in one click.

Primary UI shell: sticky header with three tabs — **Reviews**, **Patch Notes**, **Settings** — plus theme toggle.

---

## Technical stack

| Concern | Implementation |
|---------|----------------|
| Framework | Next.js **16.2** App Router |
| UI library | React **19** |
| Runtime / PM | **Bun** (`bun dev`, `bun add`, `bun run build`) |
| Play API | `googleapis` → `androidpublisher` **v3** |
| GCS historical | `@google-cloud/storage` |
| AI SDK | `@google/genai` |
| Components | shadcn/ui **base-nova** + `@base-ui/react` |
| CSS | Tailwind CSS **v4** (`src/app/globals.css`) |
| Fonts | Inter, Plus Jakarta Sans, JetBrains Mono via `next/font/google` |
| Theme | `next-themes` (`defaultTheme="system"`) |
| Icons | `lucide-react` |

**Note:** `google-play-scraper` appears in `package.json` but is **not used** by application source under `src/`. Prefer official `googleapis` for Play data.

---

## Credentials & configuration

### Sources of truth (priority)

1. **Settings UI** → saved to `localStorage` key `playstore_ai_config`.
2. **Environment** (server-side fallbacks for API routes):
   - `GEMINI_API_KEY`
   - `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` (stringified JSON)
   - `GOOGLE_PLAY_STORAGE_URI` (e.g. `gs://pubsite_prod_rev_…/reviews/`)

### Config shape (`PlayStoreConfig`)

| Field | Role |
|-------|------|
| `packageName` | Android application id |
| `appName` | Display label (default placeholder) |
| `geminiApiKey` | Optional; enables Gemini generation + model list |
| `geminiModel` | Selected model id after discovery |
| `serviceAccountJson` | Full SA JSON string for Play + GCS |
| `storageBucketUri` | Play Console reviews bucket URI |
| `replyTone` | Prompt tone for generation |
| `autoGenerateOnFetch` | Present on type; batch is currently manual via UI |
| `isMockMode` | Legacy/future flag — **no mock seed data** is loaded |

### Service account setup (product expectation)

1. Enable **Google Play Android Developer API** in GCP.
2. Create SA + JSON key.
3. Invite SA email in Play Console with **Reply to reviews** (and report access for GCS).
4. Paste JSON in Settings; optionally **Auto-Detect Apps**.

---

## Application data model

Defined in `src/types/playstore.ts`.

### `Review`

- Identity: `id` (Play Review ID when available).
- Content: `authorName`, `rating` (1–5), `reviewText`, optional `translatedText` / `originalLanguage`, `reviewDate` (ISO).
- `metadata: DeviceMetadata` — device name, language, version code/name, Android string, optional RAM/DPI/CPU.
- `status`: `PENDING | APPROVED | REPLIED | DISMISSED`.
- Optional `aiReply` — text, generatedAt, model badge, optional confidence/sentiment fields.
- Optional `pushedReply` — text, pushedAt, pushedBy (Console or API).

### `ReleasePatchNote`

- Version identity, title, highlights, bugFixes, knownIssues, `CURRENT | ARCHIVED`.

### Persistence

| Key | Value |
|-----|--------|
| `playstore_ai_reviews` | `Review[]` |
| `playstore_ai_patchnotes` | `ReleasePatchNote[]` |
| `playstore_ai_config` | `PlayStoreConfig` |

On mount, reviews are re-deduped before re-save. Patch notes and config hydrate from storage when present.

---

## Review ingestion & merge semantics

### Dual-key dedupe (critical)

Used by `mergeReviews`, mount hydration, and **Deduplicate Storage**:

1. **Primary:** `Review.id`
2. **Secondary signature:**  
   `` `${authorName}_${reviewText.trim()}_${reviewDate.substring(0, 10)}` ``

When colliding, keep a single id and prefer existing `aiReply` / `pushedReply` / `REPLIED` status.

### Path A — Live API (`POST /api/fetch-reviews`)

- Auth: SA JSON + `androidpublisher` scope.
- `reviews.list` with page tokens until `maxResults` (UI sends `1000`) or hard cap **5000**.
- Maps user + developer comments, device metadata, free translation.
- Client: **merge** into current list.
- Auto-invoked once on load if `packageName` and `serviceAccountJson` are already set.

### Path B — CSV import (client)

- File picker → `parsePlayConsoleCsv(content, packageName)`.
- Flexible header matching (Review ID, star rating, device, developer reply, etc.).
- Package-name row filter when multi-app exports are present.
- Free Translate for non-English rows.
- Client: **merge**.

### Path C — GCS bucket (`POST /api/fetch-bucket-reviews`)

- Parses `gs://bucket/prefix` → `@google-cloud/storage` list + download.
- Filters `.csv` files; if package name appears in paths, only matching package files.
- UTF-8 / UTF-16LE handling for Play report encoding.
- Each file → `parsePlayConsoleCsv`.
- Client: **replaces** entire review list with bucket results (id map), not merge-with-previous.

---

## Patch notes pipeline

`POST /api/fetch-patchnotes`:

1. `edits.insert` → read tracks: `production`, `beta`, `alpha`, `internal`.
2. Parse `releaseNotes` (prefer `en-US` / `en`).
3. Heuristic split of lines into highlights vs bugFixes.
4. Cleanup `edits.delete`.
5. Supplement missing versions from a sample of live reviews.
6. Sort by `versionCode` descending.

UI (`PatchNotesManager`): live fetch button, manual create form, delete. Parent currently updates patch notes on live fetch via `updateAndSavePatchNotes`; manual add/delete update React state (live fetch path is the durable `localStorage` writer via `updateAndSavePatchNotes`).

---

## AI generation & push

### Generate — `POST /api/generate-reply`

**Input:** review text, rating, author, metadata, patchNotes[], replyTone, apiKey, model.

**Prompt rules:**

- Tone from config (default Empathetic & Friendly).
- Address user by name when natural.
- **Never** mention device models, OS versions, or app version/build numbers in the reply.
- Short paragraph style (no markdown structure).

**Success path:** Gemini `models.generateContent` with selected model.

**Fallback:** rating + bug-keyword heuristics → still `success: true`, model label `smart-fallback-engine…`.

### Push — `POST /api/push-reply`

- Requires `reviewId`, `replyText`, `packageName`, SA credentials.
- Calls `androidpublisher.reviews.reply`.
- Client sets `status: 'REPLIED'` and `pushedReply` on success.

### Batch

Reviews tab **Batch Reply** loops pending reviews without `aiReply` and calls generate-reply sequentially.

---

## Supporting APIs

| Route | Behavior |
|-------|----------|
| `POST /api/list-apps` | SA auth → attempt `androidpublisher/v3/applications`; may return empty (user then types package manually). |
| `POST /api/list-models` | `@google/genai` `models.list` or REST `v1beta/models`; filter Gemini generateContent; flash models sorted first. |

Error conventions used across routes:

- `success: false`
- `error: string`
- Optional flags: `isCredentialError`, `isBucketError`, `isKeyMissing`
- Optional `details` from Google error payloads

---

## UI component map

| Component | Responsibility |
|-----------|----------------|
| `page.tsx` | Tabs, state, filters, fetch/import/sync, merge, batch, toast |
| `ReviewCard` | Stars, translation banner, metadata, live reply box, AI draft edit, push |
| `MetadataCard` | Device / version / OS / language / RAM badges |
| `PatchNotesManager` | List, add form, delete, live fetch |
| `SettingsTab` | SA JSON, storage URI, package, Gemini key, model fetch/select, app detect, help dialogs |
| `ThemeToggle` / `theme-provider` | Light / Dark / System |

### Reviews filter bar

- Glass container: `bg-card/70 backdrop-blur-md`
- Search + sort + rating + status + dynamic version filter
- Reset filters, Deduplicate Storage
- Count badge: `Showing {filtered} of {total} reviews`

### Date / hydration

- Always format dates with explicit locale (`'en-US'`).
- `layout.tsx`: `suppressHydrationWarning` on `html` and `body`.
- Base UI: use `render={...}` on triggers, not `asChild`.

---

## File structure

```
play-store-ai-review/
├── .agents/
│   ├── AGENTS.md                 # Agent coding rules (this project)
│   └── PROJECT_CONTEXT.md        # This document
├── README.md                     # User-facing docs
├── package.json
├── components.json               # shadcn config (base-nova)
├── next.config.ts
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── fetch-bucket-reviews/route.ts
│   │   │   ├── fetch-patchnotes/route.ts
│   │   │   ├── fetch-reviews/route.ts
│   │   │   ├── generate-reply/route.ts
│   │   │   ├── list-apps/route.ts
│   │   │   ├── list-models/route.ts
│   │   │   └── push-reply/route.ts
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── ui/                   # badge, button, card, dialog, dropdown-menu, input, select, textarea
│   │   ├── MetadataCard.tsx
│   │   ├── PatchNotesManager.tsx
│   │   ├── ReviewCard.tsx
│   │   ├── SettingsTab.tsx
│   │   ├── ThemeToggle.tsx
│   │   └── theme-provider.tsx
│   ├── data/
│   │   └── mockData.ts           # empty INITIAL_PATCH_NOTES / MOCK_REVIEWS
│   ├── lib/
│   │   ├── csvParser.ts
│   │   ├── languageUtils.ts
│   │   └── utils.ts
│   └── types/
│       └── playstore.ts
```

---

## End-to-end workflows

### First-time setup

1. Settings → paste SA JSON → Auto-Detect Apps or type package → Save.
2. Optional: Gemini key → Fetch Available Models → select model → Save.
3. Optional: paste GCS reviews URI for historical sync.
4. Reviews tab auto-fetches live reviews/patch notes if credentials already present.

### Daily reply loop

1. Fetch Live Reviews (or rely on auto-fetch).
2. Optionally Sync Cloud Storage / Import CSV for older items.
3. Filter low-star pending reviews.
4. Generate (or Batch Reply) → edit draft → Direct Push to Play Store.
5. Card shows **Pushed to Store** + live developer reply block.

### Context-aware replies

1. Patch Notes tab → Fetch Live Release Notes (or add manually).
2. Generation includes those notes so the model can acknowledge fixes without naming version numbers in the public reply.

---

## Constraints & known edges

- Live API only returns reviews Google still exposes; full history needs CSV/GCS.
- Push requires a real Play **Review ID**; hashed fallback IDs from incomplete CSVs cannot be replied to via API.
- Free Translate is unofficial/best-effort.
- Secrets in `localStorage` are browser-local; suitable for personal/dev machines, not multi-user production without a backend secret store.
- Cloud Storage sync **overwrites** the local review list; live/CSV paths merge.
- Manual patch-note add/delete in UI currently call `setPatchNotes` without the shared `updateAndSavePatchNotes` helper — prefer the helper if changing that flow so `localStorage` stays consistent.

---

## Agent maintenance note

When changing architecture, APIs, merge rules, or credentials, update **both**:

1. `README.md` (user-facing)
2. `.agents/AGENTS.md` + this file (agent-facing)

Keep version numbers aligned with `package.json` (Next 16 / React 19 / Bun).
