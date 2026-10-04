<!-- BEGIN:nextjs-agent-rules -->
# Play Store AI Review & Response Manager — Agent Guidelines

Use this file as the source of truth for coding conventions and product constraints in this repo.

## Tech Stack & Architecture

- **Framework**: Next.js 16 (App Router). Main UI is a client page (`src/app/page.tsx`); server work lives in API routes under `src/app/api/*/route.ts`.
- **Runtime & package manager**: Bun only (`bun add`, `bun dev`, `bun run build`, `bun run lint`).
- **React**: 19.x.
- **Google Play Developer API**: `googleapis` → `androidpublisher` v3 for live reviews, track release notes, app discovery, and `reviews.reply` pushes.
- **Historical reviews**: `@google-cloud/storage` (`/api/fetch-bucket-reviews`) + client/server CSV parsing (`src/lib/csvParser.ts`).
- **AI**: `@google/genai` with dynamic model discovery via `/api/list-models` and live `ai.models.list()` fallback resolution. Smart rule-based fallback when no key / Gemini fails.
- **UI**: shadcn/ui (`base-nova` style) on `@base-ui/react` primitives — `Card`, `Badge`, `Button`, `Dialog`, `Select`, `Textarea`, `Input`, `DropdownMenu`.
- **Styling**: Tailwind CSS v4; design tokens in `src/app/globals.css`.
- **Typography**: `next/font/google` — Inter, Plus Jakarta Sans, JetBrains Mono.
- **Theming**: `next-themes` (`ThemeProvider` `defaultTheme="system"`, `ThemeToggle`).
- **Icons**: `lucide-react`.

## Product Rules (do not regress)

1. **Live-only default state**
   - Reviews and patch notes start empty (`src/data/mockData.ts` is empty arrays only).
   - Never auto-load fake/mock reviews.

2. **Credentials & package name**
   - Routes needing Play access: `fetch-reviews`, `fetch-patchnotes`, `list-apps`, `push-reply`, `fetch-bucket-reviews`.
   - Accept service account JSON from request body **or** `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`.
   - Single package name env variable: `NEXT_PUBLIC_DEFAULT_PACKAGE_NAME`.
   - Optional storage URI: UI config or `GOOGLE_PLAY_STORAGE_URI`.
   - Gemini: UI key or `GEMINI_API_KEY`.

3. **Three review ingestion paths**
   - **Live** (`/api/fetch-reviews`): merge into existing list with dual-key dedupe.
   - **CSV upload** (`parsePlayConsoleCsv` on client): merge + dedupe; filter by `config.packageName` when possible.
   - **GCS sync** (`/api/fetch-bucket-reviews`): download all matching CSVs; **replaces** the full local review list (by id map). Filter files/rows by package name when present.

4. **Dual-key deduplication & author name sanitization**
   - Always merge by **Review ID** and **content signature**  
     `authorName_reviewText.trim()_reviewDate.substring(0, 10)`.
   - Sanitize author names via `isValidAuthorName()` in `csvParser.ts` — filter 2-5 letter language codes (`en`, `es`, `fr`, `hi`, `de`, `pt-BR`) and fallback to `'Google Play User'`.
   - Preserve existing `aiReply` / `pushedReply` when merging.
   - Auto-dedupe on mount from `localStorage`; expose **Deduplicate Storage** in the filter bar.

5. **Zero-cost translation**
   - Prefer Play native free translation (`originalText` + English `text`).
   - Else free Translate `client=gtx` for non-English language codes or non-ASCII review text.
   - Display language names via `getReadableLanguageName` in `languageUtils.ts` — do not invent a paid translation path.

6. **AI reply guardrails & System Prompt customization** (`generate-reply`)
   - Configurable AI System Prompt via Settings UI or `GEMINI_SYSTEM_PROMPT` in `.env.local`.
   - Supports 12 dynamic variables: `{{authorName}}`, `{{rating}}`, `{{reviewText}}`, `{{replyTone}}`, `{{deviceName}}`, `{{deviceLanguage}}`, `{{appVersionName}}`, `{{appVersionCode}}`, `{{latestAppVersionName}}`, `{{latestAppVersionCode}}`, `{{androidVersion}}`, `{{activePatchNotesText}}`.
   - Interactive Click-to-Insert Placeholders in Settings tab inserts variables at cursor position.
   - Omit specific device models, OS versions, or build numbers in the generated reply body text.
   - **Generic Author Name Handling**: If `{{authorName}}` is `'Google Play User'`, empty, or generic, greet generally (e.g. `Hi,`, `Hello,`, or `Thank you for your feedback,`) and **never** address or output the literal string `'Google Play User'` in replies. Post-processing cleans accidental LLM greetings.
   - **Outdated App Version Bug/Lag Auto-Update Logic**: If a reviewer reports bugs/lags/performance issues on an outdated app version, explicitly instruct them to update their app on Google Play.

7. **Targeted Per-Review Custom Instructions ("Instruct AI")**
   - Expandable **Instruct AI** panel on `ReviewCard.tsx` allows custom developer directions per review (e.g., "Ask for crash log via email", "Offer promo code").
   - Includes 4 one-click quick preset chips.
   - Forwarded as `additionalInstructions` to `/api/generate-reply`.

8. **Google Play 350-Character Response Limit Guardrails**
   - Strict length prompt instruction ($< 320$ chars).
   - Server-side auto-trimming under 340 chars before returning generated reply.
   - `/api/push-reply` validates reply text length $\le 350$ chars before calling Google Play API.
   - Live character counter pill (`X / 350 characters`) in `ReviewCard.tsx` with red warning pill and disabled push button if $> 350$ chars.

9. **Dynamic Gemini Model Discovery & Resolution & Fallback Engine**
   - Dynamic model discovery via `/api/list-models` (`ai.models.list()`).
   - Priority order: request body (`config.geminiModel`) $\rightarrow$ `process.env.GEMINI_MODEL` $\rightarrow$ live API model discovery $\rightarrow$ fallback. No hardcoded model strings.
   - When Gemini fails (e.g. quota limit, unavailable, missing key), returns fallback reason and invokes local Smart Rule Engine.

10. **Toast Notifications & Live Quota Countdown (`QuotaToast.tsx`)**
    - Notification toasts are persistent and **only dismiss when the user clicks the `✕` close button** (no automatic dismiss timer).
    - Quota/rate-limit errors (429 / Resource Exhausted) display a structured card with live second-by-second countdown timer (`Retry in Xh Ym Zs`), rate-limit docs links, and fallback engine status.

11. **Push to Play**
    - Only via `/api/push-reply` → `androidpublisher.reviews.reply`.
    - Requires real Play **Review ID**; never claim success without API success.
    - On success, set `status: 'REPLIED'` and populate `pushedReply`.

12. **Patch notes**
    - Live fetch from production/beta/alpha/internal tracks + optional review-derived historical stubs.
    - Persist with reviews/config in `localStorage`.
    - AI generation must receive the current `patchNotes` array.

13. **localStorage keys** (versioned via `PLAYSTORE_STORAGE_KEYS` in `playstore.ts`)
    - `playstore_ai_config_v1`
    - `playstore_ai_reviews_v1`
    - `playstore_ai_patchnotes_v1`

14. **UI / framework conventions**
    - Date formatting: always pass explicit locale and timezone (e.g. `'en-US'` with `timeZone: 'UTC'`) to avoid SSR/client hydration mismatches.
    - Base UI triggers: use `render={<Component />}` (not `asChild`) on `DialogTrigger`, `SelectTrigger`, `DropdownMenuTrigger`, etc.
    - Keep `suppressHydrationWarning` on `<html>` and `<body>` in `layout.tsx`.
    - Filter bar glass style: `bg-card/70 backdrop-blur-md`; show “Showing X of Y reviews”.
    - In `ReviewCard`, **live developer reply** block sits **above** the AI generator.

15. **Filters & batch actions**
    - Search: author, review text, device name.
    - Sort: `NEWEST` | `OLDEST` | `RATING_LOW` | `RATING_HIGH`.
    - Filters: rating, status (`PENDING` / `REPLIED`), dynamic app version list.
    - Batch Reply: generate for reviews with no `aiReply` and status ≠ `REPLIED`.

16. **Types** (`src/types/playstore.ts`)
    - Prefer extending existing `Review`, `DeviceMetadata`, `ReleasePatchNote`, `PlayStoreConfig` rather than inventing parallel shapes.
    - Review status: `'PENDING' | 'APPROVED' | 'REPLIED' | 'DISMISSED'`.
    - `replyTone`: `'Professional' | 'Empathetic & Friendly' | 'Concise & Direct' | 'Technical Support'`.

17. **Code Health, Accessibility & React Doctor**
    - Local agent skill lives in [`.agents/skills/react-doctor/`](file:///Users/parasshenmare/Developer/other_projects/play-store-ai-review/.agents/skills/react-doctor).
    - Run `bunx react-doctor@latest . --verbose` or check score with `bunx react-doctor@latest . --score`.
    - Always ensure `useEffect` subscriptions or timers include cleanup functions (e.g. `return () => clearInterval(id)`).
    - Always pair `<label>` elements with input controls via `htmlFor` / matching `id`.
    - Avoid `transition-all` on repeatedly rendered elements; specify concrete animated properties (`transition-colors`, `transition-transform`).
    - Use `useSyncExternalStore` for client-only / hydration-sensitive mount flags instead of setting state in mount-only `useEffect`.

## File ownership map

| Area | Primary files |
|------|----------------|
| Dashboard UI & Routing | `src/app/page.tsx`, `src/components/NavigationHeader.tsx`, `src/components/QuotaToast.tsx` |
| Review feed & Filter controls | `src/components/ReviewFeed.tsx`, `src/components/ReviewFilterBar.tsx`, `src/components/ReviewsHeaderControls.tsx` |
| Review UI & subcomponents | `src/components/ReviewCard.tsx`, `src/components/InstructAiPanel.tsx`, `src/components/PushedReplyBox.tsx` |
| Settings UI & subcomponents | `src/components/SettingsTab.tsx`, `src/components/SystemPromptSettingsCard.tsx` |
| Play Store API custom hook & dedupe | `src/hooks/usePlayStoreActions.ts`, `src/lib/reviewDedupe.ts` |
| Patch notes UI | `src/components/PatchNotesManager.tsx` |
| Metadata chips | `src/components/MetadataCard.tsx` |
| CSV parsing & author sanitization | `src/lib/csvParser.ts` |
| Language labels & Free translation | `src/lib/languageUtils.ts`, `src/lib/translateService.ts` |
| Shared types & Storage keys | `src/types/playstore.ts` |
| API surface | `src/app/api/*/route.ts` |

## What not to do

- Do not add OpenAI/Anthropic as the default AI path; Gemini + fallback is the product.
- Do not hardcode fake reviews or release notes into initial state.
- Do not remove dual-key dedupe when changing merge logic.
- Do not use `asChild` on Base UI trigger components.
- Do not omit package-name filtering for multi-app GCS buckets / multi-app CSVs.
- Do not document or implement paid Translate as required for non-English reviews.

## When changing behavior

1. Update types in `playstore.ts` first if the data shape changes.
2. Keep API error responses consistent: `{ success: false, error, isCredentialError? | isBucketError? | isKeyMissing? }`.
3. After feature work, update `README.md` and `.agents/PROJECT_CONTEXT.md` if architecture or user-facing flows changed.
<!-- END:nextjs-agent-rules -->
