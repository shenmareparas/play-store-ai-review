# Play Store AI Review & Reply Manager — Project Context

Comprehensive technical reference for humans and coding agents working on this repository.

---

## Overview & purpose

**Play Store AI Console** is a Next.js app for mobile developer relations / support teams. It centralizes Google Play review operations:

1. Pull **live** reviews from the official Play Developer API.
2. Import **historical** reviews via CSV upload or full **Cloud Storage** report sync.
3. Show device/environment metadata and free English translations.
4. Load **release notes** from Play Console tracks as AI context.
5. Draft **Gemini** (or fallback) developer replies with custom system prompts and per-review instructions ("Instruct AI").
6. Enforce Google Play **350-character limit** guardrails with live character count pills and server-side validation.
7. **Push** approved replies back to Play Console in one click.

Primary UI shell: sticky header with three tabs — **Reviews**, **Patch Notes**, **Settings** — plus theme toggle.

---

## Technical stack

| Concern | Implementation |
|---------|----------------|
| Framework | Next.js **16** App Router |
| UI library | React **19** |
| Runtime / PM | **Bun** (`bun dev`, `bun add`, `bun run build`) |
| Play API | `googleapis` → `androidpublisher` **v3** |
| GCS historical | `@google-cloud/storage` |
| AI SDK | `@google/genai` (dynamic model list & live discovery) |
| Components | shadcn/ui **base-nova** + `@base-ui/react` |
| CSS | Tailwind CSS **v4** (`src/app/globals.css`) |
| Fonts | Inter, Plus Jakarta Sans, JetBrains Mono via `next/font/google` |
| Theme | `next-themes` (`defaultTheme="system"`) |
| Icons | `lucide-react` |

---

## Credentials & configuration

### Sources of truth (priority)

1. **Settings UI** → saved to `localStorage` key `playstore_ai_config`.
2. **Environment** (server-side fallbacks for API routes):
   - `GEMINI_API_KEY`
   - `GEMINI_SYSTEM_PROMPT`
   - `GEMINI_MODEL`
   - `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` (stringified JSON)
   - `GOOGLE_PLAY_STORAGE_URI` (e.g. `gs://pubsite_prod_rev_…/reviews/`)
   - `NEXT_PUBLIC_DEFAULT_PACKAGE_NAME` (single package name env variable)

### Config shape (`PlayStoreConfig`)

| Field | Role |
|-------|------|
| `packageName` | Android application id |
| `appName` | Display label (default placeholder) |
| `geminiApiKey` | Optional; enables Gemini generation + model list |
| `geminiModel` | Selected model id after discovery |
| `customSystemPrompt` | Custom AI system prompt template |
| `serviceAccountJson` | Full SA JSON string for Play + GCS |
| `storageBucketUri` | Play Console reviews bucket URI |
| `replyTone` | Prompt tone for generation |
| `autoGenerateOnFetch` | Batch review generation trigger |
| `isMockMode` | Legacy/future flag — **no mock seed data** is loaded |

---

## Application data model

Defined in `src/types/playstore.ts`.

### `Review`

- Identity: `id` (Play Review ID when available).
- Content: `authorName` (sanitized via `isValidAuthorName()`), `rating` (1–5), `reviewText`, optional `translatedText` / `originalLanguage`, `reviewDate` (ISO).
- `metadata: DeviceMetadata` — device name, language, version code/name, Android string, optional RAM/DPI/CPU.
- `status`: `PENDING | APPROVED | REPLIED | DISMISSED`.
- Optional `aiReply` — text, generatedAt, model badge, optional confidence/sentiment fields.
- Optional `pushedReply` — text, pushedAt, pushedBy (Console or API).

---

## Review ingestion & deduplication

### Dual-key dedupe & author sanitization

1. **Primary:** `Review.id`
2. **Secondary signature:**  
   `` `${authorName}_${reviewText.trim()}_${reviewDate.substring(0, 10)}` ``
3. **Author Name Sanitization**: CSV parsing excludes `Reviewer Language` from matching author names. `isValidAuthorName()` checks and converts 2-5 letter language codes (`en`, `es`, `fr`, `hi`, `de`, `pt-BR`) to `'Google Play User'`.

---

## AI Generation, System Prompt & Push Guardrails

### 1. System Prompt Customization & Dynamic Variables
- Customizable in Settings UI or via `GEMINI_SYSTEM_PROMPT` in `.env.local`.
- 12 Dynamic Placeholders: `{{authorName}}`, `{{rating}}`, `{{reviewText}}`, `{{replyTone}}`, `{{deviceName}}`, `{{deviceLanguage}}`, `{{appVersionName}}`, `{{appVersionCode}}`, `{{latestAppVersionName}}`, `{{latestAppVersionCode}}`, `{{androidVersion}}`, `{{activePatchNotesText}}`.
- Interactive **Click-to-Insert** grid in Settings tab inserts tags at the textarea cursor position.

### 2. Targeted Per-Review Custom Instructions ("Instruct AI")
- Expandable **Instruct AI** prompt panel on each review card (`ReviewCard.tsx`).
- Allows developer to specify custom directions per review + 4 one-click quick preset chips (`Ask for crash log & email support`, `Mention fix coming in next build`, `Apologize & offer promo code`, `Ask user to re-rate if issue resolved`).
- Forwarded to `/api/generate-reply` as `additionalInstructions`.

### 3. Outdated App Version Bug/Lag Auto-Update Logic
- Detects performance/bug keywords (`buggy`, `laggy`, `bug`, `lag`, `crash`, `freeze`, `slow`, `glitch`) on outdated app versions and instructs the AI / fallback engine to advise updating from Google Play.

### 4. Google Play 350-Character Response Limit Guardrails
- Prompt instruction limits replies to $< 320$ chars.
- Server-side auto-trimming under 340 chars.
- `/api/push-reply` validates length $\le 350$ chars before calling Google Play API.
- Live character counter pill (`X / 350 characters`) in `ReviewCard.tsx` with red warning badge and disabled push button if $> 350$ chars.

### 5. Dynamic Model Resolution & Fallback Engine
- `/api/generate-reply` resolves target model dynamically: Request payload (`config.geminiModel`) $\rightarrow$ `process.env.GEMINI_MODEL` $\rightarrow$ Live Google AI Studio API model discovery (`ai.models.list()`) $\rightarrow$ fallback. No hardcoded model strings.
- When Gemini encounters errors (e.g. Quota/Rate Limits 429, 503 High Demand, invalid key), it extracts the error detail into `fallbackReason` and triggers the local Smart Rule Engine.
- If the reviewer's author name is `'Google Play User'`, empty, or generic, greetings are generalized (`Hi,`, `Hello,`) and `'Google Play User'` is never emitted in reply text. Post-generation regex strips accidental greetings.

### 6. Zero-Cost Multi-Tier Translation Service (`translateService.ts`)
- Client-side and server-side zero-cost translation fallback chain:
  1. Google Translate Dictionary/Extension client endpoint (`client=dict-chrome-ex`).
  2. Free web endpoint (`client=gtx`).
  3. Free app client endpoint (`client=at`).
  4. Sanitized MyMemory API fallback.
- Detects non-English review text and non-English developer responses, translating them without third-party API keys.

### 7. Persistent Toast Notifications & Live Quota Countdown (`QuotaToast.tsx`)
- Toast notifications do not auto-dismiss; they remain visible until the developer clicks the `✕` close button.
- When a Gemini quota limit (429 / Resource Exhausted) occurs, the toast renders an active, second-by-second countdown timer (`🕒 Retry in Xh Ym Zs`) that pulses and ticks down in real time.
- Direct links to Gemini rate limits documentation and usage monitoring dashboards are provided.

---

## UI Component Map

| Component | Responsibility |
|-----------|----------------|
| `page.tsx` | Main application layout container, state coordination, and tab rendering |
| `QuotaToast.tsx` | Toast notification renderer with live second-by-second rate-limit countdown and docs links |
| `NavigationHeader.tsx` | Top application header bar, title badge, and tab navigation controls |
| `ReviewFilterBar.tsx` | Filter bar: search input, rating/status/version dropdowns, sort controls, and dedupe action |
| `ReviewsHeaderControls.tsx` | Action buttons bar: CSV upload, GCS Cloud Sync, live fetch, and batch generation |
| `ReviewFeed.tsx` | Review list container, empty state renderer, and pagination/card grid |
| `ReviewCard.tsx` | Review item container, star rating, translation banner, character counter, direct push |
| `InstructAiPanel.tsx` | Expandable targeted per-review developer directions panel + preset chips |
| `PushedReplyBox.tsx` | Live published developer reply box with explicit UTC timezone timestamp |
| `MetadataCard.tsx` | Device model, app version, Android OS, language, and RAM badges |
| `PatchNotesManager.tsx` | Track release notes editor, live track fetch, and version stubs |
| `SettingsTab.tsx` | Credentials form, package name detector, GCS URI, and Gemini model selector |
| `SystemPromptSettingsCard.tsx` | Custom AI system prompt editor & interactive click-to-insert placeholder tags |
| `usePlayStoreActions.ts` | Custom hook managing Play Store API integration, CSV parsing, GCS sync, & batch actions |
| `reviewDedupe.ts` | Dual-key review deduplication & author name language code sanitization helpers |
| `translateService.ts` | Multi-tier free translation engine for reviews and generated replies |
| `ThemeToggle` / `theme-provider` | Light / Dark / System mode switcher |

---

## Code Health, React Doctor & Diagnostics

- **Tooling**: React Doctor (`bunx react-doctor@latest`) configured via `doctor.config.json`.
- **Skills Directory**: [`.agents/skills/react-doctor/`](file:///Users/parasshenmare/Developer/other_projects/play-store-ai-review/.agents/skills/react-doctor) with `bunx` workflow recipes and rules reference (`references/explain.md`).
- **Config Overrides**: `doctor.config.json` ignores `react-doctor/only-export-components` for shadcn UI components exporting variant helpers (`badgeVariants`, `buttonVariants`).
- **Hydration & Architecture**:
  - `useSyncExternalStore` handles SSR/client hydration mounting checks in `src/app/page.tsx` with zero initial flicker.
  - Async operations and background ticker timers in `usePlayStoreActions.ts` are bound to `useEffect` with guaranteed cleanup on unmount.
  - Form controls throughout modal dialogues (e.g. `PatchNotesManager.tsx`) enforce explicit `htmlFor` / `id` bindings.
