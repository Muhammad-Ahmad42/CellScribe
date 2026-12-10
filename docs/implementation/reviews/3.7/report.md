# Batch 3.7 report · email templates

**Approved by the user on 27 Nov 2026** ("Approve all"), with ADR 0024 and P250 to P255 as recommended.

Built on 27 Nov 2026, on the user's "go" and "continue", in fast mode (`brief.md`). A session restart stopped four builders partway; they resumed from their files. It covers the ten emails M1 to M10 in `packages/emails`, on 05c's frame. The decisions are [ADR 0024](../../adr/0024-batch-3-7-emails.md) (accepted) and 02c §18. The builders' points are in `notes.md`. Nothing is committed.

## 1. What was done

- **The package:** `packages/emails` with React Email 6.11.16 and its preview, installed with the user's approval. pnpm stopped on esbuild's build script, so `pnpm-workspace.yaml` now declines it, as it declines two others.
- **The redesign checked first:** ADR 0023 changes Midnight only. Emails are light only and use Daylight's values, unchanged, with the shared type scale.
- **The frame (W75):** a Tailwind config from the email tokens; the nine shared parts of 05c §5; `messages/en.json`; `renderEmail` returning subject, preheader, HTML and text; a test kit every email uses in one line.
- **The ten emails, five builders:**
  - M1 Invitation (W75);
  - M2 Verify email and M3 Password reset (W76);
  - M4 Scheduled report (W77);
  - M5 KPI alert and M10 Service alert (W78);
  - M6 Agent reply and M7 Clarifying question, in the thread form (W79);
  - M8 Approval request and M9 Quarantine notice (W80).
- **The lead's fixes to the shared parts:**
  - A non-member's stop line takes the preferences line's place in the footer (M4, M5).
  - The text part writes "Notification preferences: https://…", as the specs give it.
  - The facts table has a "more rows" line (M10).
  - Stacked fact values start-align under 480, a flaw found in the design look.
- **A flaky web test fixed:** J21's data-health test from 3.6 failed from time to time. The cause was a chart hook calling a `matchMedia` that the tests leave defined but not callable, not load. The hook now checks that it is a function.
- **The design look:** in React Email's preview (`.claude/launch.json` gains an "emails" entry, port 3900).
- **Documents:** ADR 0024, P250 to P255, backlog B86 and B87, a "Built in batch 3.7" note on each email spec, the traceability section, this report. The README now also lists ADR 0023, which was missing.

## 2. Evidence

The final round (`apps/web/.next-agents/lead-pw/final37.sh`, logs `s-*.log` in that folder):

| Check | Result |
| --- | --- |
| Emails: typecheck | Pass |
| Emails: tests | 10 files, 510 tests, all pass |
| Tokens: tests | 12 pass |
| Web: typecheck, lint | Pass |
| Web: unit tests | 2893 of 2894 passed; the one failure fixed and rechecked (below) |
| Rule checks, whole repository | 6253 files, 0 problems |

- **The one failure:** J21's "shows the data-health trend". Fixed in `components/data-viz/use-drawn-width.ts`. The admin tests then passed four runs in a row (179 each), and the chart tests pass (44).
- **Per email:** each fixture variant gets snapshots of both parts, the 90 KB limit, the link rule, `cid:`-only images, axe in jsdom, and the text-part check. The exact plain text is tested for M1, M2, M3, M4 (daily), M5 (up to the footer), M7 and M10 (`report_late`). M6's tests check escaping of `<script>`, `<b>` and `<img>` in both parts.
- **The design look:**
  - M4, M5, M6 and M9 at desktop width, and M5 at the preview's phone width (375), follow 05c.
  - React Email's compatibility check rates M5 "Great compatibility" for Gmail, Apple Mail, Outlook and Yahoo Mail.
  - Its linter flags only the example links and the `cid:` logo, as expected for example data.

**Tool directives:** none.

## 3. Definition of done

- **Done:** 05c §6's render, size, link and accessibility tests pass for every variant. React Email's preview shows each email. The copy check passes on `messages/en.json`. The specs, `PROGRESS.md` and the traceability matrix are updated.
- **Not done:**
  - The Mailpit preview waits for 4.1.
  - The hand check in Gmail, Outlook and Apple Mail, light and dark, waits for B30; only React Email's compatibility check ran.
  - Keycloak's theme for M2 and M3 waits for Phase 4 (B22).
  - The mail headers (Auto-Submitted, In-Reply-To) belong to the API.
- **Not tested:** M2's and M3's link lifetimes matching A3 to A5, which needs the web app's values. axe ran with colour contrast off, since jsdom has no layout; contrast rests on the tokens.
- **No design reviewer run,** by fast mode; the lead's short look stands in.

## 4. Decisions for you

All six are in 02c §18. Each has option (a) recommended:

| ID | Decision | Recommended |
| --- | --- | --- |
| P250 | A notice always writes its word ("Warning: Partial data. …"), as 05c says, where M4's and M5's specs drop it | Keep the word; correct the two specs |
| P251 | Fixtures are `fixtures/<email>.ts`; M9's digest is a variant in `quarantine-notice.tsx` | As built; correct the specs |
| P252 | Copy the builders wrote where the specs give none (M4's preheaders and counts, M8's reminder copy, M6's example values) | Keep it |
| P253 | A small hand-written type file stands in for `@types/jsdom` | Keep it; no install |
| P254 | CellScribe's own logo in M1 to M3 and M10's licence alert is `cid:cellscribe-logo`, with no PNG yet | The API attaches a 30 px PNG in Phase 4 (B86) |
| P255 | esbuild's build script stays declined | Keep it declined |

Also ADR 0024, proposed.

## 5. Problems found

- **M4's and M5's specs** show the partial notice without its word, against 05c §3 (P250).
- **M9:** my brief said to show the held email's masked subject, but M9-Q1 and P113 say it is never shown. The builder followed the spec.
- **The example workspace IDs differ across the emails' fixtures** (B87). They feed only the link checks.
- **Shared parts the builders worked around:**
  - `ReplyBlocks` has no ordered list or line break.
  - `DigestList` has no grey detail line.
  - `EmailIssueList` cannot colour the severity word; it shows as a word.
- **React Email's `Hr`** writes a fixed grey that overrides the tokens; the emails draw hairlines as token borders instead.

## 6. Next step

Phase 3's MVP batches (3.1 to 3.7) are all built. Two choices for what comes next:
- **New Midnight baselines for the six designed screens (B83),** about half a day, which the redesign left open.
- **Batch 3.8, the V1 screens behind flags (10 §4),** 3 to 4 days.

My recommendation is B83 first, so the designed screens are checked against the new look before more screens are built on it.

## 7. Files

- **The emails package** (`packages/emails`):
  - `package.json`, `tsconfig.json`, `vitest.config.ts`;
  - `components/` (the Tailwind config and nine parts);
  - `emails/` (ten templates);
  - `fixtures/` (eleven files);
  - `messages/en.json`;
  - `src/` (index, render, messages, formats, plain-text rules, copy and type helpers);
  - `test/` (the kit, ten test files, snapshots).
- **The workspace:** `pnpm-workspace.yaml` (esbuild declined), `pnpm-lock.yaml` (the install), `.claude/launch.json` (the "emails" preview).
- **The web app:** `src/components/data-viz/use-drawn-width.ts` (the `matchMedia` guard).
- **Docs:**
  - `reviews/3.7/` (`brief.md`, `notes.md`, `report.md`);
  - `adr/0024-batch-3-7-emails.md`;
  - `02c` §18, `00-README.md`, `backlog.md` (B86, B87), `PROGRESS.md`, `12-traceability.md`, and the ten email specs.
