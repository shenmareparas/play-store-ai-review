# Working on Review Desk

Read the [project context](PROJECT_CONTEXT.md) and [architecture audit](../docs/architecture.md) before changing ownership, persistence or API contracts.

## Development

Use Bun 1.5 with the committed lockfile and Node 24. Install with `bun install --frozen-lockfile` and run `bun dev`. Keep the Next.js 16 App Router entry points small. Use TypeScript, kebab-case filenames, PascalCase components, camelCase functions and `use-*.ts` for hooks. Extend the domain types in `src/types/play-store.ts`.

Keep feature components next to their queries and actions. Put shared controls in `src/components`. Keep Google credentials and SDK initialization in server modules. Use the typed API client for browser requests. Keep parsers and queries independent of React.

## Product safeguards

- Start with empty data. Keep package ownership intact across sync, reload, switching and migration. Preserve drafts, dismissals and published replies. Never silently overwrite another package.
- Drafting and publication are separate actions. Require confirmation for a single real review ID, enforce the 350-character limit and record success only after Play accepts the reply.
- Keep Settings credentials optional. Never log secrets or commit real credentials or customer reviews. Use synthetic fixtures and intercept external requests in browser tests.
- Preserve the prompt placeholders, per-review instructions, release exclusions, dynamic model discovery and fallback messages. Keep the existing free translation path.
- Use the theme tokens in `src/app/globals.css`, Base UI render triggers and Lucide icons. Pair labels with fields. Check keyboard focus, mobile layout, both themes and reduced motion. Animate specific properties and clean up timers and listeners. Use explicit locale and time zone for rendered dates.

## Verification

Run `bun fmt`, `bun run check` and `bun run build`. Add regression cases under `tests/` for changes to pure logic, persistence and request validation. Follow the [React Doctor skill](skills/react-doctor/SKILL.md) for React changes. Exercise affected flows against a production build with mocked providers. Report diagnostics and any untested integration paths.

Update the README for setup changes and project context for storage, feature ownership or behavior changes.
