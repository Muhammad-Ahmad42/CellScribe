# Batch 3.2 · the brief: sign-in and setup

Started on 25 Nov 2026, on the user's "go". The plan's row is 10 §4. It builds:

- the first fixes: the unsaved-changes guard and the drafts (B57, B61, P162), the lazy-part boundaries (B64), the drawn contrast and text on the image's dots (P161, P174), running text's width (P171), D4's edit limit (B65) and the menus' axe findings (B66);
- A2 to A7, with A8 and A9 checked against their specs (built in 2.4);
- B1 to B7, with O12, moved here from 3.6 (P176, the user, 25 Nov 2026).

It is done when every acceptance criterion of those specs passes, every state is reachable through the scenario switcher, the six widths behave as each §10 says, and the setup checklist runs end to end on fixtures.

## Read first

- `CLAUDE.md`; the skills `build-screen`, `mock-api`, `ui-kit`, `motion-and-effects`, `reference-design`.
- Your specs in full. Then `reviews/3.1/brief.md` ("Rules that matter most here", "What you may not do", "Checks before you report" hold here too), ADR 0014 to 0017.
- A1 as built is the model for the sign-in pages: `features/account/components/sign-in-*.tsx`, `hooks/use-sign-in*.ts`, `store/sign-in-store.ts`, `lib/session` (the mock sign-in), `lib/forms` (the Zod resolver), `messages/en/auth.json`, `e2e/a1-*.spec.ts`.
- E7 as built is the model for B5 and B6: `features/approvals`.
- The contract, as the contract keeper leaves it. Use the generated types; never edit generated files.

## Who owns what

Paths are under `apps/web/src/` unless they say otherwise.

| Worker | Model | Owns |
| --- | --- | --- |
| Lead | Opus | The first fixes; `lib/drafts`, `lib/unsaved`; `config/data-source.ts`; the kit, tokens and corrected references; integration, reviews, documents |
| W22 · contract | Opus | `packages/contracts/**` |
| W23 · sign-in pages | Sonnet | A2 to A7: their route pages under `app/(auth)`; their parts in `features/account` (not A1's files); their keys in `messages/en/auth.json` (append); `e2e/a2-*` to `a7-*` |
| W24 · first-time setup | Sonnet | B1 to B4: their route pages under `app/(setup)`; their parts in `features/workspaces` (not O1's files); `messages/en/setup.json`; `e2e/b1-*` to `b4-*` |
| W25 · the checklist | Opus | B5 and B7: their route pages; `features/workspaces` setup parts (`setup-*`, `workspace-mailbox-card`, `running-*`, `first-report-card`, the setup store and service); `messages/en/setup-checklist.json`; `e2e/b5-*`, `b7-*` |
| W26 · inviting | Sonnet | B6 and O12: B6's route page; `features/admin`; O12 as `features/admin` parts with its data there; `messages/en/invitations.json`; `e2e/b6-*`, `o12-*` |

W23 and W24 run first, then W25 and W26. At most two builders at a time, and `--maxWorkers=2` for tests: the machine is a laptop.

## Interfaces

- **Data sources.** `workspaces` (B2, B3, B5, B7) and `admin` (B6, O12) exist in `config/data-source.ts`, with `mocks/variants.ts` in each feature for the scenario switcher. A2 to A5 and A7 use `account`. A6 and B1 and B4 read the session store only.
- **Drafts.** `useDraft(form, scope)` from `@/lib/drafts` keeps what the person typed, keyed by user, scope and form; it is cleared on save and send. Never passwords, tokens or mailbox credentials (06 Q25). B2, B3 and O12 use it; A2 and A5 do not.
- **The guard.** `useUnsaved(dirty)` from `@/lib/unsaved` tells the app a form holds input. Links, unload, sign-out and workspace switch then ask first. `useConfirmLeave()` gives a promise for your own "Back", "Cancel" and "Sign out" buttons. B2, B3 and O12 use it.
- **Sign-out.** B1 to B4's "Sign out" uses the session store's `signOut`, as `features/account/hooks/use-sign-out.ts` does, moved to `lib/session` by the lead.
- **Password rules.** The kit's `PasswordRules` is built. The common-password list is a mock fixture (`commonPasswords`), never shipped in a live build.
- **O12 opens from B6** through `features/admin`'s own `InvitePeople` component; J3 (3.6) will import the same.

## Rules added since 3.1

- 1920 is a test width. Pages in the frame follow C1's wide rules (`wide:max-w-…` on a side column; `wide:not-only:` when it can stand alone).
- A route with data joins `scripts/checks/data-routes.json` (P175): B5, B6 and B7 (the lead does it).
- Use `lib/chunks` for lazily loaded parts, never `next/dynamic` alone (B64).
- A text that can be cut takes the kit's cut-name tooltip (`useCutText`, `describes={false}` when it repeats the name).
- Every disabled action says why, with `required_roles` from the API, never a role name compared.
- Nothing here sends a real email or touches a real account: every service is mock. Links in emails are fixtures (`inv-new`, `verify-valid`, `reset-valid` and the others in the specs).

## Report, under 400 words

As 3.1's brief: files, kit changes, test counts, criteria with no test and why, decisions needed, unclear sources.
