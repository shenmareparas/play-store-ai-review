# Review Desk performance audit

## Inbox responsiveness

Production Chromium runs with the same synthetic dataset of 5,000 reviews, a 1,440 × 1,000 viewport and mocked API calls. The baseline was commit 854d8d2 at `/`. The updated console lives at `/console`. Each run appended 25 characters to a single draft, one per animation frame, after a reload and a 500 ms settling period.

| Metric | Before | After |
| --- | ---: | ---: |
| Median input to next frame and timer | 78.6 ms | 17.1 ms |
| 95th percentile in the same run | 176.1 ms | 63.1 ms |
| Browser storage writes during typing and 600 ms after | 75 | 1 |
| Characters passed to storage | 35,347,975 | 1,413,927 |
| Decoded script bytes | 830,304 | 741,486 |
| Script requests | 7 | 13 |

These are local samples, sensitive to browser scheduling and CPU contention. The input measurement includes waiting for an animation frame and the next timer. It is not a field measurement of Interaction to Next Paint.

## Changes and tradeoffs

- Review snapshots are saved 300 ms after the last change. Hiding the document, leaving the page or switching packages flushes pending work. Release notes and sync timestamps have separate persistence cycles.
- The active queue is memoized, search skips unnecessary string processing and expensive filter updates can wait while typing.
- Settings, release management and analytics are separate chunks. This reduces startup bytes but increases the number of script requests.
- The product page uses static HTML, self-hosted Inter, an SVG logo and CSS motion. The console is loaded on demand.

## Remaining limits

A saved change still serializes the full review list. Browser quotas can be reached for longer reviews or multiple apps. Consider IndexedDB with per-review records if larger deployments hit that limit. Verify real-world load and interaction latency on representative phones after deployment.

## Landing page

One local Chromium run on the clean production build recorded 760 ms Largest Contentful Paint, zero Cumulative Layout Shift and 485,082 decoded JavaScript bytes. This was a local server without simulated mobile network latency. Widths of 320, 390, 768, 1024 and 1440 pixels were checked along with reduced motion and console navigation.
