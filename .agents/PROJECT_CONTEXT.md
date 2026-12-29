# Review Desk project context

The public landing page is at `/`. The client workspace at `/console` uses browser storage. The [README](../README.md) covers credentials, deployment and API endpoints. The [architecture audit](../docs/architecture.md) maps feature ownership.

## Data lifecycle

1. The workspace loads browser-wide settings from `playstore_ai_config:v1`. The default package comes from `NEXT_PUBLIC_DEFAULT_PACKAGE_NAME`. See `PLAYSTORE_STORAGE_KEYS` for the v1 and unversioned legacy keys.
2. In `workspace-storage.ts`, the `reviews:owner` marker limits legacy imports to the original package. Package records use `reviews:v2:<packageName>` with `:notes` and `:sync` suffixes for release notes and sync metadata. Existing package data wins. Copying unassigned data requires confirmation.
3. Live Play reviews, uploaded CSVs and Cloud Storage history merge into the active package. Keep package filters and CSV author sanitization. Prefer Play translations and preserve originals. Use the free translation fallback when needed.
4. Match IDs first. Match author, trimmed text and day when reconciling a synthetic `rev-` ID with another record. Keep distinct official IDs separate. Preserve local edits and prefer an official ID for publishing.
5. The inbox and analytics share review queries. Status values are PENDING, APPROVED, REPLIED and DISMISSED. Test filtering alongside selection, regeneration, undo and retries.

## Reply lifecycle

- Settings and the generation route share `default-reply-prompt.ts`. Preserve all 12 insertable placeholders and `additionalInstructions`. Custom prompts can also come from `GEMINI_SYSTEM_PROMPT`.
- Resolve the selected model, then `GEMINI_MODEL`, then discovery. Missing credentials or provider errors can trigger rule-based drafts. Keep the fallback reason visible.
- Use enabled release notes for context. Live notes can come from production, beta, alpha and internal tracks. Historical versions can have incomplete notes.
- Greet generic authors naturally. Omit exact device, OS and build details. For performance issues on outdated versions, suggest updating.
- Batch generation works in groups of four and skips existing drafts and posted replies. Publishing goes through `/api/push-reply`. Only successful publication sets REPLIED and updates `pushedReply`.

## Trust boundary

Request credentials can override server defaults. Browser settings are stored in plaintext. Keep the workspace and APIs private when server credentials are configured. No built-in sign-in protects them. Never rely on robots directives for authorization.
