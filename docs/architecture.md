# Review Desk architecture audit

## Findings and changes

| Finding | Change | How to verify |
| --- | --- | --- |
| The console mixed routing, data loading and section selection. Numeric tab IDs coupled navigation to display order. | A thin console route delegates to the workspace. Named sections and deferred panels isolate navigation. | Open Overview queues, then switch between analytics, releases and settings. |
| Inbox rendering owned filters, reply operations and reusable queries. Analytics depended on inbox code. | Both screens consume pure review queries. The editor, filters and async reply actions have separate modules. | Run the query tests and compare the filtered inbox with its CSV export. |
| Browser persistence and migration rules were intertwined with component state. | Storage helpers resolve ownership and handle malformed records. The persistence hook batches writes and flushes on page lifecycle changes. | Run storage tests, edit a draft, reload and switch packages. |
| Five handlers repeated service account handling. The settings reset prompt differed from the generation default. | Google helpers share credential resolution. Settings and the generation route import one default prompt. | Test missing credentials and compare reset text with the default prompt. |
| Large settings and release components mixed form state with provider setup and lists. | Separate forms own editing, setup help and release details. Release text initializes once per form mount. | Edit an existing release, cancel, reopen and save. |

## Where changes belong

- `src/app` owns routes, page metadata and HTTP request validation.
- `src/features/workspace` coordinates section navigation, package state, persistence and sync.
- `src/features/reviews` owns CSV parsing, reconciliation, queries, drafting and publishing controls.
- `src/features/analytics`, `releases` and `settings` own their respective screens and supporting logic.
- `src/server/google` owns server-side Google client setup. Browser code calls API routes through `src/lib/api-client.ts`.
- `src/types/play-store.ts` contains shared domain types and legacy key definitions. Shared visual controls live in `src/components`.

Keep modules used by both browser and server free of browser globals and server credentials. Import pure queries directly so that analytics does not load inbox UI. Use kebab-case filenames and name hooks after their responsibility.

## Remaining risks

- Browser storage still serializes whole collections. The 300 ms delay reduces write frequency. It cannot prevent quota exhaustion or guarantee recovery after an abrupt crash. Measure larger histories before moving to IndexedDB.
- Some API handlers still map provider responses inline. Extract adapters as provider formats evolve and add fixture tests for each mapping.
- Settings keeps editable copies of saved values so users can discard changes. External configuration updates while the form is open could leave stale fields. The reply editor and console still contain several conditional paths. Cover these paths before splitting them further.
- Simulated provider calls verify UI behavior only. Deployment access controls, real permissions, quotas and provider responses require separate verification.

## Verification snapshot

React Doctor 0.9.23 reported the same four warnings across the full scan (64 files) and the comparison with origin/main (62 files). Two concern control flow in the console and reply editor. Two concern editable settings initialized from props. Neither scan reported errors. The score service was unavailable, so these counts come from local diagnostics.
