---
name: react-doctor
description: Use when finishing a feature, fixing a bug, before committing React code, or when the user types `/doctor`, asks to scan, triage, or clean up React diagnostics. Covers lint, accessibility, bundle size, architecture. Includes a regression check and a full local-triage workflow that fetches the canonical playbook.
version: "1.2.0"
---

# React Doctor

This repository adapts [upstream React Doctor](https://github.com/millionco/react-doctor/tree/main/skills/react-doctor) skill 1.2.0 for Bun. CLI options were checked with react-doctor 0.9.23. Run commands from the repository root.

## Review a change

1. Review the diff and the [ownership map](../../PROJECT_CONTEXT.md). Check which routes, features, storage keys and integrations are affected.
2. Use the same scope and base before and after changes. Include untracked files during moves. Use full scope if the comparison branch is unavailable or the change crosses features.

```bash
bunx react-doctor@latest --verbose --scope changed --base origin/main --include-untracked --no-score
bunx react-doctor@latest --verbose --scope full --no-score
```

3. Confirm each finding in the source. Start with correctness and accessibility. For storage diagnostics, inspect the client mount boundary and the package migration tests. For form state, verify that edits survive unrelated rerenders. For list performance, test with a large inbox.
4. Fix relevant issues and rerun the same scan. Record unresolved findings with their impact. Use [rule guidance](references/explain.md) when a diagnostic needs explanation. Avoid suppressing rules to improve a score.
5. Run `bun run check` and `bun run build`. Check both themes and mobile navigation for UI changes. Intercept external integrations and never publish a real reply during verification.

## Scores and scope

`--no-score` skips the score API. Omit it for a scored run or use `bun run doctor --score`. If the service cannot be reached, report local diagnostics and mark the score unavailable. A changed-file scan may omit existing warnings. Include the scope and the number of files scanned in audit notes.

Use `bunx react-doctor@latest design --verbose` for an optional design pass. Use `bunx react-doctor@latest --help` to confirm options when upgrading.

## /doctor — full local triage workflow

When the user types `/doctor`, says "run react doctor", or asks for a full triage / cleanup pass (not just a regression check), fetch the canonical local-triage playbook and follow every step in it:

```bash
curl --fail --silent --show-error \
  --header 'Cache-Control: no-cache' \
  https://www.react.doctor/prompts/react-doctor-agent.md
```

The playbook is the single source of truth — a scan → filter → triage → fix → validate loop that edits the working tree directly (never commits, never opens PRs). Updating the prompt at its source updates every agent on its next fetch — no skill reinstall needed.

Pair it with the matching per-rule prompts at `https://www.react.doctor/prompts/rules/<plugin>/<rule>.md` (fetched on demand inside the playbook) so each fix uses the canonical, reviewer-tested recipe.

## Configuring or explaining rules

When the user wants to understand a rule, disagrees with one, or wants to disable / tune which rules run (not fix code), read [references/explain.md](references/explain.md) and follow it. Start with `bunx react-doctor@latest rules explain <rule>`, then apply the narrowest control via `bunx react-doctor@latest rules disable|set|category|ignore-tag …`, which edits your `doctor.config.*` (or `package.json#reactDoctor`).

## Command

```bash
bunx react-doctor@latest --verbose --scope changed --base origin/main --include-untracked --no-score
```

| Flag              | Purpose                                                          |
| ----------------- | ---------------------------------------------------------------- |
| `.`               | Scan current directory                                           |
| `--verbose`       | Show affected files and line numbers per rule                    |
| `--scope changed` | Only report issues introduced vs the base branch (default: full) |
| `--scope lines`   | Only report issues on the changed lines                          |
| `--score`         | Output only the numeric score                                    |
| `design`          | Run only the focused UI design diagnostics                       |
