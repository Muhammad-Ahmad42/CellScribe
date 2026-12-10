# Batch 2.1 report · the scaffold

20 Nov 2026. Phase 2, frontend foundation. The record of decisions is [ADR 0011](../../adr/0011-batch-2-1-scaffold.md) (proposed). Nothing is committed.

## 1. What was done

- The pnpm 12.18.0 workspace: `apps/web` and `packages/*`, exact versions, no hoisting to the root.
- The web app on Next.js 16.4.6, React 19.3.1 and TypeScript 6.0.3, strict, with the `@/` alias and an empty home route.
- ESLint 10.15.0 with Next's rules, the import boundaries of 06 §2.3, and the 06d bans L2, L3 and L7 to L12. Each exception lifts only its own bans, and a file in several groups gets all their lifts.
- Prettier 3.10.1, Vitest 5.1.1 with jsdom and Testing Library, and Playwright 1.65.1 against the production build.
- The 06 §16 headers: a content security policy with a 16-byte nonce per request, set by `proxy.ts`; HSTS, `nosniff`, referrer, opener and permissions policies; no `x-powered-by`.
- The CI workflow: audit, rule checks, typecheck, lint, unit tests and build, then browser tests in the pinned image, with actions and image pinned by digest. `pnpm run ci:local` runs the same stages here, except the audit.
- Two security reviews:
  - The first found nothing blocking: 12 to fix, 14 notes.
  - The follow-up found the first fixes partial in seven places, plus eight more gaps.
  - All are fixed, except S12 (now P129) and the notes given later batches (`reviews/2.1/security.md`).
- The two libraries due at step 2.1 are proposed and not installed: the OIDC client (P130) and the email sanitiser (P131).

## 2. Evidence

- **Rule checks:** `node scripts/checks/run-checks.mjs --all --directives`: 540 files checked, 0 problems, no tool directives. `self-test.mjs`: 30 of 30.
- **Typecheck and lint:** `tsc --noEmit` and `eslint --max-warnings=0` pass. ESLint gives the same result from `apps/web` and from the repository root.
- **Lint cases:** 94 of 94 as expected:
  - 82 through ESLint's API on in-memory files: the first review's cases and the follow-up's bypass probes;
  - 12 boundary cases on a copy of the config with real target files.
  - The scripts are in the session's scratch folder, not the repository.
- **Unit tests:** 4 passed, 0 failed, 0 skipped (`content-security-policy.test.ts`).
- **Browser tests:** `e2e/scaffold.spec.ts`, 4 passed and 0 failed, on the production build:
  - the headers;
  - every script carries the request's nonce;
  - no policy violation on load;
  - the violation listener does catch a script without the nonce.
  - They ran on this machine's Chrome through a scratch configuration, **not in the pinned image** (see §3, Docker).
- **Build:** `next build` passes. `/` renders per request, and the proxy runs.
- **Production headers,** read from `next start`:
  - the policy carries `'strict-dynamic'`, `frame-src`, `worker-src`, `frame-ancestors 'none'` and a 24-character nonce (16 bytes);
  - no `unsafe-eval` or `unsafe-inline`;
  - COOP `same-origin`, HSTS and `nosniff`;
  - `/api/x` stays outside the proxy.
- **Audit:** `pnpm audit --audit-level high`: no known vulnerabilities.
- **Screens, pixel diffs, accessibility:** none in this batch.

## 3. Decisions needed

| Decision | Options | Recommendation |
| --- | --- | --- |
| **P129 · sharp and libvips.** `next` brings `sharp` 0.35.5, which brings libvips under LGPL-3.0 | (a) Keep it as its own installed package, and put libvips on B12's list for the lawyer.<br>(b) Leave it out; responsive images then need another image service | (a) |
| **P130 · The OIDC client of the web tier** (ADR 0005) | (a) `openid-client` 6.9.1: certified, server-only, PKCE; the web tier keeps its own cookie and clocks.<br>(b) Auth.js: stable line 4.24.15, with its own session model, which overlaps ADR 0010's clocks | (a), installed when the session is wired to Keycloak (10b) |
| **P131 · The sanitiser of `SafeEmailBody`** (06 §16) | (a) DOMPurify 3.4.18 with an allow-list.<br>(b) `sanitize-html`, built for Node, larger in the browser | (a), installed with F5 at 3.1 |
| **P132 · Where `SafeEmailBody` lives** | (a) The kit, `components/ui/safe-email-body.tsx`, with the sanitiser in `lib/email-html/`; F5 §5 amended.<br>(b) The `email-agent` feature, as F5 §5 says; then O6 cannot show the body | (a) |
| **The after-edit hook and ESLint crashes.** `.claude/hooks/after-edit.mjs:48` reports ESLint's findings only on exit 1, so a crash (exit 2) passes as clean. The stop-gate's `pnpm run lint` still fails at the end of a turn | (a) Report any non-zero exit with its output, so a crash blocks at once.<br>(b) Leave it; the stop-gate catches it later | (a): one line in the hook, with `prove-hooks.mjs` re-run |
| **Docker access** (a step for you, not a decision). The pinned browser image needs `/var/run/docker.sock`, and this account is not in the `docker` group | Run `sudo usermod -aG docker $USER`, then sign out and in again. Until then the browser tests run on the local Chrome; the pixel diffs of 2.3 need the image | Do it before batch 2.3 |
| **The batch itself** | Approve batch 2.1 and ADR 0011, then the local commit (`chore(web): scaffold the workspace, lint rules, tests, headers and CI`) | Approve |

## 4. Problems found in the sources or the reference

- F5 §5 puts `SafeEmailBody` and its sanitiser in the `email-agent` feature. But O6 shows it from `components/overlays` (ADR 0010, rule 1), and the kit never imports a feature (06 §2.3). This is P132.
- 06 §2.1 names no home for the theme setup or the drafts store, which 06d L8 lets use storage. ADR 0011 assumes `lib/theme` and `lib/drafts` (inferred).
- 05 §12's blur placeholders are `data:` images, which 06 §16's `img-src` does not allow. This is settled with the media work of 2.2.
- Next pre-renders `/_global-error` as static HTML, whose scripts carry no nonce. So `global-error.tsx` must work without scripts (batch 2.4, review N7).
- Three plugins in `eslint-config-next` declare ESLint up to 9 as their peer. They work under ESLint 10 (ADR 0011, decision 3).

## 5. Proposed next step

Batch 2.2, on "go" (not started). Opus, with a design review; ½ to 1 day (10 §3). Scope:

- `packages/tokens`, generating the Tailwind theme, the email literals and the phone theme.
- Tailwind with `tailwind-variants`, `tailwind-merge` and `eslint-plugin-better-tailwindcss` (L16), installed with approval.
- The font download (P15), asked for first.
- Icons; both themes without a flash, with the nonce on next-themes' script.
- The ground provider and `AmbientBackground`; motion presets; reduced motion and transparency; solid surfaces (P43).
- Settling the blur placeholders against `img-src`.

## 6. Files created or changed

- **Root:** `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml` (generated), `.gitignore`, `.github/workflows/ci.yml`.
- **`apps/web`:** `package.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `lint/bans.mjs`, `lint/syntax-bans.mjs`, `lint/boundaries.mjs`, `lint/restrictions.mjs`, `vitest.config.mts`, `vitest.setup.ts`, `playwright.config.ts`, `e2e/scaffold.spec.ts`.
- **`apps/web/src`:** `proxy.ts`, `app/layout.tsx`, `app/page.tsx`, and `lib/security/content-security-policy.ts` with its test. Removed: `lib/.gitkeep`.
- **`docs/implementation`:**
  - `adr/0011-batch-2-1-scaffold.md` (new) and `adr/0006-stack-versions.md` (pinned in 2.1);
  - `00-README.md` and `PROGRESS.md`;
  - `02c-decisions-step-1c-emails.md` (§4, P129 to P132);
  - `backlog.md` (B12, B41);
  - `12b-traceability-plan-and-architecture.md` (ARCH-S07);
  - `reviews/2.1/security.md` and this report.

## Models used

| Work | Model | Reviewed by |
| --- | --- | --- |
| Scaffold, lint rules, headers, CI, both rounds of fixes, ADR 0011, this report | Opus 5.5 (main thread) | `security-reviewer` (Opus 5.5), twice |
| Security review and follow-up | Opus 5.5 (`security-reviewer`) | Main thread, by the 94 lint cases and the browser tests |

## Tool directives used

None.

## Definition of done

- Screens, states and breakpoints: not applicable, since this batch has none.
- Typecheck, lint and unit tests pass. Browser tests pass on the local Chrome, **not yet in the pinned image**. Accessibility: not applicable.
- Comment, size and token rules: pass on every file.
- Specs: unchanged, because P132 waits for you. `PROGRESS.md` and the traceability matrix are updated.
- Security review:
  - No blocking finding. Every should-fix item from both rounds is closed, except S12 (P129).
  - The second round's fixes are verified by the 94 cases. They have **not had a third review**.
