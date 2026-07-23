<!-- BEGIN:nextjs-agent-rules -->
# Play Store AI Review & Response Manager - Agent Guidelines

## Tech Stack & Architecture
- **Framework**: Next.js 14+ (App Router, Server Actions, API Routes)
- **Runtime & Package Manager**: `bun` (Use `bun add`, `bun run dev`, `bun run build`)
- **Google Play Developer API**: Official `googleapis` (`androidpublisher_v3`) for live review fetching, live release notes fetching, app package discovery, and official developer reply pushes.
- **UI Components**: `shadcn/ui` with `@base-ui/react` primitives (`Card`, `Badge`, `Button`, `Dialog`, `Select`, `Textarea`, `Input`)
- **Styling**: Tailwind CSS v4 with HSL / OKLCH design tokens in `globals.css`
- **Typography**: Google Fonts via `next/font/google` (`Inter`, `Plus_Jakarta_Sans`, `JetBrains_Mono`)
- **Theming**: `next-themes` (`ThemeProvider` with `defaultTheme="system"`, `ThemeToggle`)
- **AI Engine**: Google Gemini API (`@google/genai`) with dynamic model discovery via `/api/list-models` (`gemini-2.0-flash`, `gemini-1.5-flash`, `gemini-1.5-pro`, etc.) and smart fallback generator

## Component & API Rules

1. **Live Review & Patch Notes Pure State**:
   - The reviews and patch notes state strictly operate on live data fetched via `/api/fetch-reviews` and `/api/fetch-patchnotes`. No mock/simulated reviews or hardcoded fake release notes are auto-loaded.

2. **Google Play Developer API Credentials & App Discovery**:
   - `fetch-reviews`, `fetch-patchnotes`, `list-apps`, and `push-reply` API routes require Google Cloud Service Account Credentials (JSON format) and Application Package Name.
   - Credentials can be configured in Settings tab or loaded via `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` env variable.
   - The `list-apps` route allows auto-detecting authorized Play Console applications.

3. **Dynamic Gemini Model Discovery & Model Badge**:
   - `list-models` API route queries live available Gemini models from Google AI Studio.
   - The UI displays an exact model badge (e.g. `gemini-2.0-flash`) on each AI response card.

4. **Zero-Cost Review Translation**:
   - Uses Google Play Console native free auto-translations (`userComment.originalText` vs `userComment.text`) and free Google Translate endpoint fallback for zero AI token cost.
   - Displays human-readable language names (e.g. Spanish, Hindi, French, German) using `languageUtils.ts`.

5. **Date Formatting**:
   - Always specify explicit locale (e.g. `'en-US'`) in `toLocaleDateString` or `toLocaleString` to prevent SSR/client hydration mismatches.

6. **Base UI & Shadcn Triggers**:
   - Use `render={<Component />}` prop on primitive triggers (such as `DropdownMenuTrigger` or `SelectTrigger`), rather than `asChild` to match `@base-ui/react` component signatures.

7. **Hydration Warnings**:
   - HTML `<body>` in `layout.tsx` must keep `suppressHydrationWarning` to account for client-side browser extension attribute injections.

8. **Contextual AI Prompts & Omission Constraints**:
   - All AI reply generation in `src/app/api/generate-reply/route.ts` passes user rating, user name, and active release patch notes.
   - Explicit instruction enforced: Do NOT include app version numbers, build numbers, device model names, or Android OS versions in the generated response text.

9. **Cloud Storage URI Sync & CSV Historical Import**:
   - `/api/fetch-bucket-reviews` connects via `@google-cloud/storage` to user's `gs://pubsite_prod_rev_.../reviews/` URI using Service Account JSON.
   - Parses all historical monthly CSV review reports without arbitrary limits and auto-translates foreign reviews at zero cost.
   - Enforces package name filtering (`config.packageName`) on both bucket file paths and CSV rows to isolate reviews to the target app.

10. **Dual-Key Review Deduplication**:
    - All review merging strictly deduplicates by **Review ID** and **Content Signature** (`authorName_reviewText_reviewDate`) to prevent duplicates when re-fetching or re-syncing.
    - Includes a one-click **Deduplicate Storage** action in the filter bar and auto-deduplicates on mount.

11. **Modern Filter Bar & Card Layout**:
    - The filter bar uses a glassmorphism container (`bg-card/70 backdrop-blur-md`) with icons on all controls, status badges, and rounded count pills (`Showing X of Y reviews`).
    - Developer reply cards are positioned above the AI generator in `ReviewCard.tsx` with formatted timestamp and live reply text safely extracted.
<!-- END:nextjs-agent-rules -->
