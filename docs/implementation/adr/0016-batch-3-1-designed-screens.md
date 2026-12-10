# ADR 0016 · The six designed screens (batch 3.1)

- **Status:** accepted by the user on 24 Nov 2026, with the batch 3.1 report and P156 to P170 as recommended (02c §10; `reviews/3.1/report.md`).
- **Scope:** A1, D1, E6, D4, E7 and F5, with O7, matched to backlog B3's corrected references [10 §4]. The user said "go" on 23 Nov 2026.

## Approved while it was built

| Decision | What |
| --- | --- |
| Installs | `react-hook-form` 7.92.0, `nuqs` 2.10.3 and `dompurify` 3.4.18 (ADR 0006's and P131's versions), approved 23 Nov 2026. DOMPurify is taken under Apache-2.0 |
| P155 | Per-card reads on D1 and E6; ADR 0010 R3 is narrowed; every card read carries a server-set `checked_at` |
| P158 | The Midnight ground is a fixed CSS background with the same file, preloaded; amends ADR 0012 §7 |
| P159 | D1's "Upload files" is disabled for the Manager; the reference is corrected |

## Decisions

1. **The corrected references (backlog B3).** `scripts/reference/capture-corrected.mjs` renders the clean boards with corrections kept as data in `lib/corrections.mjs`, each naming its decision, into `reference/screenshots-corrected/`. A `--plain` run proves the pipeline against the originals (26 compared, 24 identical, the two others the board's own differences). F5 keeps its own reply reasons, as O7 §6.2 has it.
2. **The harness.** `scripts/reference/capture-screens.mjs` takes the 26 captures and fails above 0.1 % of any pixel difference. It leaves out only the Demo data badge, the avatar's 1 px export quirk and the rail and top bar's one-level ground, as batch 2.4 recorded them. It loads each page at its reference height, as the reference script does. No page-wide tolerance exists; one was added while building, hid a defect, and was removed.
3. **The data path (P155).** One store per feature card, reads refetched on each visit (`lib/reads`), each with its own loading, error and stale state. The run read alone gates E6. Routes compose features and await nothing together.
4. **Decisions bind what the person saw.** Approve, reject and retry send the approval ID and content hash bound when the person pressed; a changed hash shows the "changed" banner; the Idempotency-Key is kept only for the same intent, version and body. Editors pin the version they opened (`createVersionPin`); after a 412, D4 shows the latest text beside the person's own, and F5 keeps the person's text on Cancel so they can look.
5. **External replies are held.** Until O6 (batch 3.4), `lib/external-sends` refuses to approve an external reply unless both the approvals and the email agent's sources are mock. The rule is checked in the buttons, the handlers and the store actions (backlog B62).
6. **The email body is untrusted.** `SafeEmailBody` sanitises with DOMPurify in an allow-list of text tags with no attributes, links become text, images are dropped, and HTML shows in a sandboxed frame with no same origin, its own `default-src 'none'`, `form-action` and `base-uri` policy, and no nonce. A text body is never parsed.
7. **Forms.** React Hook Form over `lib/forms`' Zod resolver, with no extra resolver package. A1 posts (never GET) and its submit stays disabled until the page is hydrated.
8. **Reject reasons (O7-Q5 (a)).** The API serves the catalogue per subject type; `lib/approvals` caches it per workspace. Drafts live in memory until `lib/drafts` exists (B61).
9. **The frame's entries stay light.** `features/approvals` and `features/account` load their route-only parts in their own chunks, since the frame imports their entries on every page (P147). `lib/chunks` gives each of the parts that use it (E7's screen, F5's page and D1's waiting card) a skeleton in the same shape and its own error; the other lazily loaded parts still use `next/dynamic` (B64).
10. **Kit changes, all additive.** Tabs' list is positioned and keeps its selected tab in view; Select's list never outgrows its space; Button keeps the glass fill when disabled on the image ground; dialogs fit short viewports; touch targets grow to 44 on coarse pointers; inset focus rings in tables; a disabled action's reason is always described; the trend chart's phone form; shared `SeverityPill` and `PartError`; React's `stroke-dasharray` warning fixed.
11. **Tests.** Titles state what their bodies assert; the first review found many that did not, and every one was rewritten or renamed. The waiting limits are longer, so a loaded machine does not fail them (`asyncUtilTimeout` 8 s, test timeout 20 s). D1's "in rank order" criterion was held by an expected-failure test until P163; it is an ordinary test now.
12. **Screens in the frame.** The route test checks each stub's exact heading and each built page's own title.

## Approved with the report, 24 Nov 2026

| Decision | What | Where it stands |
| --- | --- | --- |
| P156, P157 | A wide breakpoint from 1600; a slow CSS pulse on the ground's dots | Approved; built after 3.1 and before 3.2 |
| P160 | F5's Midnight approved-and-sent capture is a recorded exception at 0.109 % | Recorded; the harness still reports it as a failure, so it cannot grow unseen |
| P161 | Contrast the reference draws below 4.5:1 is corrected in the references and the kit | Batch 3.2 |
| P162 | The unsaved-changes guard (B57) | First in batch 3.2 |
| P163 | D1's top issues in rank order, one row per episode | Applied: the correction `d1-rank-order`, the fixtures derived from the run, `one_per_episode` on `GET /issues` (inferred), D1 §2, §6 and AC9 |
| P164 | D4's withheld cause Reject stays as drawn until O8 | Confirmed |
| P165 | External replies stay held on live data until O6 | Confirmed (B62) |
| P166, P168, P170 | The contract changes, the `analyses` home of Key KPIs and Network health, and the small items without a source | Confirmed |
| P167 | D4 sends the content hash with a decision | Applied to D4 §6, §7 and AC8 |
| P169 | 300 KB without data, 360 KB signed in with data, measured live in Phase 4 | Applied to the rules; the gate stays the signed-out 300 KB floor (B63) |

## Consequences

- Every later screen registers its scenario variants in its own feature's `mocks/variants.ts`, adds its title to `e2e/routes.spec.ts`, and uses `lib/reads`, `lib/chunks` and the pinned-version writes.
- The JavaScript budget is a floor measured signed out; the data screens pass it only because the gate cannot see their data (B63, P147).
- Deferred: B58 and B60 to B65; O5, O6, O8, O9 and the drawer over J11 with their batches; the unsaved-changes guard (B57) and D4's and F5's drafts.
