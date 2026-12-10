# Batch 2.4 report · the app frame

22–23 Nov 2026. Phase 2, frontend foundation. Built on batch 2.5's data layer, by your decision P144. The record of decisions is [ADR 0015](../../adr/0015-batch-2-4-app-frame.md), accepted on 23 Nov 2026. Nothing is committed.

## Approval (23 Nov 2026)

You approved the batch, ADR 0015 and P150 to P154 as recommended. All five are applied:

- **P150:** F6's access row, a care agent state and AC11 say a care agent sees the replies of their assigned complaints only, without the kind chips, with "Email run" disabled. No code changed: the mock grants already followed 07b.
- **P151:** `?person=` replaces `?engineer=` in K13's spec and 06b, and K13's navigation entry now lists it. K13's inferred API filter takes the same name (`GET /visits?person=`), so the web never sends a role name.
- **P152:** `--dur-fade` (200 ms) is in the token source and the reduced-motion block leaves it alone. The page change's CSS fallback, the reduced page and dialog presets, and the reduced fade of sheets and toasts all use it. 05 §8 and 05b have the row.
- **P153:** on phones, More takes the current pill and label colour when the current area lives in its sheet, through `data-current`, not `aria-current`; the sheet's link carries `aria-current`. Captures: `frame/settings-390-midnight.png`, `frame/settings-390-daylight.png`.
- **P154:** C1 §4.1 now gives the landing order workspace, account, organisation; the menu keeps 4.4's order.

Evidence after the changes:

- **Rule checks:** 1980 files, 0 problems.
- **Unit tests:** 1033 web (one new for More's pill; the overlay test now checks the fade token), 24 contracts, 12 tokens.
- **Browser tests:** 339 pass. Two are new: the first page change after a cold load fades under reduced motion, which failed before P152; and More's current pill. One older test, "C1 updates the rail when a membership changes", failed once because it read the rail before the rail had loaded. It now waits for the rail and passed 10 of 10 repeats.
- **Shell:** 10 of 10 within 0.1 %. **Gallery:** 20 of 20. **Frame captures:** 100, retaken.
- **Live build:** 485 modules, 0 problems. **Budget:** 11 routes pass; the largest is 286.9 KB on `/account`.
- The stop gate once reported a unit test timing out while the build ran beside it. The same test passed alone and in the full run.

Changed in this step: the specs C1, F6 and K13; 05, 05b, 06b, 12c, 12d, 02c §9, ADR 0015, 00-README, PROGRESS; `packages/tokens/src/tokens.json` and `generated/`; `apps/web/src/styles/globals.css` and `motion.ts`; `components/overlays/overlay-motion.ts` and its test; `components/layout/bottom-item.tsx` and its test; `components/layout/frame/frame-bottom-bar.tsx`; `config/nav/team-pages.ts`; `e2e/frame-layout.spec.ts`, `frame-motion.spec.ts`, `frame-counts.spec.ts`; the frame captures.

## 1. What was done

- **Routes from one list.** `config/navigation.ts` holds 74 entries, one per routed screen of 06b, with:
  - capabilities, flags, crumbs, help keys and query names;
  - plain functions in `lib/navigation` for links, the current area, landing, the menus and access.

  There are 81 `page.tsx` files: the 74 entries, the bare addresses that redirect, and the catch-alls. Each answers with its stub, A8 or A9. `/` opens the last workspace's `start_route`.
- **The frame (C1).** The parts are the full rail (1280 and up), the icon rail with tooltips (1024–1279), the sheet from the start (768–1023), and the bottom bar with the sheet from the foot (below 768). Around them:
  - the top bar, which turns to glass once content scrolls under it;
  - the counts, a live region and the paused pill;
  - the loading and error forms, and the skip link;
  - 44-high targets on touch screens;
  - page transitions with Motion, plus a CSS fallback before Motion loads.
- **The settings menu** (P71): a column on the panel from 1024, and a disclosure below that.
- **Overlays:**
  - O1, the workspace switcher, with search from eight workspaces;
  - O2, the user menu;
  - O3, notifications, with three inferred endpoints in the contract;
  - O4, help, with the support links from the public deployment settings;
  - O14, the session-ending dialog over every signed-in page.
- **A8 and A9:** inside the frame, and A9 at the root in the card layout with A1's footer.
- **Kit changes (B43):**
  - IconButton's rail and account forms, its 24 size and its disabled look;
  - NavItem's pill slot and Rail's `renderItem`;
  - the TopBar's scrolled glass, the Sheet's name and the Divider's glass tone;
  - the Pill's `ground` option and ErrorState's second action;
  - two glyphs and three tokens.
- **Toolbar and mocks:** the session shapes `oneWorkspace`, `manyWorkspaces`, `noMembership`, `designedShell` and `noSupport`; seven O3 lists; public settings; and a mock `start_route` worked out as the API will.
- **Tests and evidence:**
  - C1's 29 criteria at the five widths;
  - every route as four roles at two releases;
  - axe in both themes;
  - content-security checks with a control test;
  - the shell diff against the reference, and contrast over the image ground.
- **Reviews:** a security review, an Opus code review and a design review. Each was re-run until no finding was open; the fixes are in ADR 0015, decisions 17 to 23.

## 2. Evidence

All of this was run on the final code (23 Nov 2026).

**Unit tests:**
- `apps/web`: 1032 passed in 204 files.
- `packages/contracts`: 24 passed.
- `packages/tokens`: 12 passed. One of them is new: it refuses a token name used for both spacing and container.

**Browser tests** (production mock build, this machine's Chrome, not the pinned image): **337 passed, 0 failed, 0 skipped.**

| File | Tests |
| --- | --- |
| `routes.spec.ts` | 152 |
| `frame-access.spec.ts` | 20 |
| `frame-layout.spec.ts` | 17 |
| `frame-a11y.spec.ts` | 14 |
| `frame-surfaces.spec.ts` | 13 |
| `frame-counts.spec.ts` | 13 |
| `frame-csp.spec.ts` | 12 |
| `frame-sheet.spec.ts` | 10 |
| `frame-cards.spec.ts` | 8 |
| `frame-overlay-edges.spec.ts` | 6 |
| `frame-touch.spec.ts` | 5 |
| `frame-states.spec.ts` | 5 |
| `frame-motion.spec.ts` | 5 |
| `frame.spec.ts` | 3 |
| Batches 2.1 to 2.5 | 54 |

**C1's 29 criteria:**
- **Tested in the browser:** 28 criteria each have a browser test. AC1 is the shell diff.
- **Tested over stubs only:** AC8 to AC10, AC22 and AC29. Their re-test over real page bodies is backlog B56.
- **AC8:** a count change cannot be made while a page is open. It is proven through the bell instead.
- **AC23:** the mock `/v1/me` doesn't change, so the test shows only that the refetch keeps the frame.

**Shell diff** (`reviews/2.4/shell/`, `results.json`):
- 10 of 10 pass within 0.1 %.

  | Screen | Midnight | Daylight |
  | --- | --- | --- |
  | D1 | 0.000 % | 0.002 % |
  | E6 | 0.000 % | 0.001 % |
  | D4 | 0.011 % | 0.001 % |
  | E7 | 0.000 % | 0.002 % |
  | F5 | 0.000 % | 0.001 % |

- Two differences are masked, each naming its decision: the account button (the 2.3 quirk), and the Midnight ground within one level (P136).

**Gallery** (`reviews/2.4/gallery/`): 20 of 20 boards within 0.1 %. The largest is Type at 0.089 %.

**Frame captures** (`reviews/2.4/frame/`): 100 images.
- D1 at the five widths, both sheets, O1 to O4 at 1440 and 390, the icon-rail tooltip, the settings layout, A8 and A9, all in both themes.
- Loading, error, a failed count, counts at none and many, the scrolled top bar, O1's search, no match and empty forms, O2 with no membership, O3's empty, all-read, error and long lists, O14, the paused pill, focus rings, and the settings menu of an organisation admin with no membership.

**Contrast over the image ground** (`reviews/2.4/contrast.md`): every frame part passes. The lowest are the workspace chevron at 4.57:1 and the settings column at 7.24:1.

**JavaScript budget** (P147, live build): all 11 static routes pass. The heaviest is `/account` at 286.9 KB of 300; `/` is 272.9 KB and `/_not-found` 263.2 KB.

**Live build check:** 485 modules, 0 problems. Every mock has its live twin, and the mock build holds none.

**Rule checks:** 1976 files, 0 problems. The rule checks' self-test passes 34 of 34, and the hook proofs pass 54 of 54. Typecheck and lint are clean.

**Accessibility:** axe finds no serious violation:
- at the five widths in both themes, with the sheet open at 768 and 390 (`frame-a11y.spec.ts`);
- with each overlay open.

**Reviews:**
- **Security:** 0 blocker, 0 major, 4 minor and 4 notes. All are closed on re-review, the last by my fix to O14's Sign out.
- **Opus code review:** 2 major, 4 minor and 3 nits, all closed on re-review.
- **Design review:**
  - first round: 6 failures;
  - second round: those six closed, 2 new failures and 4 captures to retake;
  - third round: those two closed and the retaken states matching their specs, with 1 new failure (an organisation admin with no membership saw no Organisation group on account pages), which I fixed;
  - final check: **pass**, no open failure.

  Two minor points stay open as notes:
  - O2's role line wraps in the 232-wide menu (folded into backlog B58).
  - In Midnight the pill's solid ground is the panel colour, which is glass at 70 %, so the image shows faintly through it. Its contrast still passes: 6.8:1 at 390 and 7.2:1 at 1440.

## 3. Decisions needed

| Decision | Options | Recommendation |
| --- | --- | --- |
| **Batch 2.4 and ADR 0015** | (a) Approve as built.<br>(b) Ask for changes | (a) |
| **P150 · A care agent on F6.** 07b gives `replies.read` to a care agent for their own complaints. F6's spec says A8 | (a) 07b stands: F6 opens with their complaints' replies, and F6's row and AC11 are corrected.<br>(b) F6 stands: 07b and the mock grants drop the care agent | (a) |
| **P151 · K13's `?engineer=`.** Rule L7 refuses any string that is exactly a role name | (a) Rename it `?person=`, as H2 has.<br>(b) Lift L7 for query lists | (a) |
| **P152 · CSS fades under reduced motion.** 05 §8 keeps the page fade, but its token rule sets durations to 0 s. The CSS fallback before Motion loads shows the page at once | (a) A `--dur-fade` token, 200 ms, that reduced motion leaves alone.<br>(b) Leave it | (a) |
| **P153 · The phone's bottom bar for pages in More.** It marks nothing on Analyses, Settings and the rest | (a) More takes the current pill; the sheet marks the area.<br>(b) Leave it unmarked | (a) |
| **P154 · Where Settings lands.** C1 §4.1 says "in the order of 4.4". After P76, that lands a care agent on J4, but AC5 says J1 | (a) Workspace, then account, then organisation, as built; C1 §4.1 is corrected.<br>(b) 4.4's order; AC5 changes to J4 | (a) |

The full text is in [02c §9](../../02c-decisions-step-1c-emails.md).

Settled as inferred and recorded in ADR 0015. Each stands unless you object:
- **Last-workspace cookie:** lasts a year, survives sign-out, and is `Secure` on HTTPS.
- **Tooltips:** each keeps its own provider, for the budget.
- **Demo data badge:** while a foot sheet is open, it moves over the scrim.
- **Settings column:** it sits on the cards' panel recipe.
- **Settings disclosure:** it gets a chevron.
- **Mock start route:** Home, else Field visits.
- **`safe-path.ts`:** it imports the session schema directly.

## 4. Problems found in the sources or the reference

- **05 §8 contradicts itself under reduced motion:** the table keeps fades, the token rule zeroes them (P152).
- **F6 against 07b** on the care agent's `replies.read` (P150).
- **K13 against rule L7:** K13 and 06b name the query `?engineer=` (P151).
- **C1 §4.1 against AC5** once P76 opens J4 to everyone (P154).
- **C1 has no rule** for the bottom bar's mark on a page in More (P153).
- **C1 §4.4 is silent** on the settings column's surface; 05 §7 decides it.
- **O4 §6 and 06 Q24 against the build:** they put the support and status links in the public deployment settings. The first build read them from build-time variables, and the design review caught it; it is fixed.
- **Token collision:** `--spacing-sign-in-card` and `--container-sign-in-card` shared a name, so every sign-in card was 65 wide. It has existed since batch 2.2, and no capture had shown an AuthCard until A8 and A9. It is fixed, and a test now guards it.

## 5. Proposed next step

**Batch 3.1, the six designed screens: A1, D1, E6, D4, E7 and F5** (10 §4). Each must match its reference at 1440 in both themes within 0.1 %, with side-by-side captures and diff images. It is 2 to 3 days.

Before it:
- **Backlog B3:** the reference set retaken without the release tags, with the corrections of P58, P69 and P100. This needs the export's prototype run by the reference scripts.
- **P147's budget review:** due at 3.1. The frame leaves about 13 KB on the heaviest route.

Not started.

## 6. Files created or changed

Paths are under `apps/web/` unless given in full.

- **Routes and navigation:**
  - `src/config/navigation.ts`, `src/config/nav/*`, `src/lib/navigation/**` (with `safe-path`, `target`, `full-load` and `start`);
  - 81 `page.tsx` files, the catch-alls, `not-found.tsx`;
  - the `(app)`, `(auth)` and `(setup)` layouts, with `template.tsx`, `error.tsx` and `_frame/`.
- **The frame:**
  - `src/components/layout/app-shell.tsx`, `src/components/layout/frame/**` and `src/components/layout/motion/**`;
  - `settings-menu`, `settings-layout`, `route-stub`, `route-gate`, `start-redirect`, `home-*`, `area-*`, `session-gate`, `page-transition` and `auth-footer`;
  - `src/lib/frame/**`, `src/lib/motion/motion-gate.ts`.
- **Overlays and states:**
  - `src/features/workspaces/**`, `src/features/account/**` (O2, O3, the counts);
  - `src/components/overlays/` (help menu, session ending, deferred tooltip, foot-sheet mark);
  - `src/components/feedback/` (A8, A9, the not-found page, `use-retry-wait`).
- **The kit (B43 and the reviews):** IconButton, NavItem, Rail, TopBar, Sheet, Divider, Breadcrumbs, AmbientBackground, AuthShell, Menu, Popover, Pill, ErrorState, NoPermission, the Demo data badge, and the glyphs.
- **Session and mocks:**
  - `src/lib/session/` (public settings, `mock-start-route`, the grants, `build-me`);
  - `src/lib/realtime/events-provider.tsx`;
  - the toolbar's `variant-catalog.ts`.
- **Words:** `messages/en/shell.json`, `states.json`, `workspaces.json`, `account.json`, `common.json`, `dev.json` and the new `auth.json`.
- **Tests:** the `e2e/frame-*.spec.ts` files, `routes.spec.ts`, and unit tests beside each part.
- **Other app files:** `env.example`, `src/app/layout.tsx` and `src/styles/globals.css` (the page-rise keyframes).
- **Packages:**
  - `packages/contracts/openapi/**` (the notification paths, the example's `roles.read`), with `generated/`;
  - `packages/tokens/src/tokens.json` and `outputs.ts` (`--container-menu-account`, `--opacity-disabled`, `--spacing-sign-in-card-gap`, the overlay collision padding), with `generated/` and the new collision test.
- **Scripts:** `scripts/reference/capture-shell.mjs`, `shell-masks.json`.
- **Docs:**
  - `docs/implementation/adr/0015-batch-2-4-app-frame.md`, `00-README.md`, `PROGRESS.md`, `backlog.md` (B43 done, B48 narrowed, B56 to B59 new), `02c` §9 (P150 to P154);
  - `05-design-system.md`, `05b-component-tokens.md`, `12-traceability.md` §3.6, `12c`;
  - the specs `C1` (AC1's test), `A1` to `A5`, `A7` and `B1` (the token's new name);
  - `reviews/2.4/` (brief, shell, gallery, frame, fixes, `contrast.md`, this report).
- **Repository:** `.gitignore` (`.vitest/`).

## Models used

| Work | Model | Reviewed by |
| --- | --- | --- |
| Planning, the brief, integration, triage, the doc updates, the small fixes (bell size, O14's sign-out, link names, Pill ground, error card, A8 buttons, mock start route) | Opus 5.5 (main thread) | the three reviewers |
| W7 routes, W8 frame, W9 overlays, W11 code and security fixes, W13 design fixes (`frontend-builder`) | Opus 5.5 | Opus code review, security and design reviewers |
| W1 contract additions (`api-contract-keeper`) | Opus 5.5 | security reviewer |
| W10a C1 criteria e2e, W10b shell diff and contrast, W12 content-security tests (`qa-engineer`) | Sonnet 5.5 | main thread |
| Security review and re-review (`security-reviewer`) | Opus 5.5 | — |
| Code review and re-review (general-purpose) | Opus 5.5 | — |
| Design review, re-review and final check (`design-reviewer`) | Opus 5.5 | — |

The architect (Fable 5.2) was not consulted in this batch.

## Tool directives used

| File | Line | Directive | Why there was no clean fix |
| --- | --- | --- | --- |
| `apps/web/src/lib/store/lint-rules.test.ts` | 1 | `// @vitest-environment node` | From batch 2.5, unchanged: the ESLint rule tests need Node, not jsdom. Batch 2.4 added none |

## Notes

- **Rule broken:** W13 ran `curl` once, against the standing rule, as a readiness check on its own localhost server. It fetched nothing from outside the machine.
- **Other servers on this machine:**
  - a test server left on port 3600 by an earlier run, which I left alone;
  - a `next dev` on port 3000, running for a day, which may be yours.

  I stopped only a stale server of my own on port 3670.
- **Definition of done:**
  - Every screen of this batch matches its spec. The shell matches its five reference screens in both themes.
  - Every state can be reached from the toolbar, and the five widths behave as specified.
  - Typecheck, lint, unit, flow and accessibility checks pass, and the comment, size and token rules pass on every file.
  - The specs, PROGRESS and the matrix are updated.
  - The security reviewer has no open failure.
  - The design reviewer passed the batch on its fourth look, with no open failure. One minor point and one note stay, both in §2.

  Every line of the definition of done holds. The pixel match of the six designed screens' bodies belongs to batch 3.1, since this batch draws their frame only.
