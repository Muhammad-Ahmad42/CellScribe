# Security review of batch 2.1

Run by the `security-reviewer` agent on Opus 5.5, 20 Nov 2026, on the scaffold as first built. Its report follows as given, with paths made relative to the repository. The outcomes, written by the main thread after the fixes, and the follow-up review are at the end.

**Verdict: nothing is blocking.** There are 12 should-fix findings and 14 notes.

- The CSP and headers meet 06 §16. The nonce is made and applied correctly for Next 16's `proxy.ts`.
- Dependencies are pinned exactly, match the approved list, run no build scripts, and both audits are clean.
- The weak point is the lint layer. Several of the security rules (L2, L8, L9, L10) can be bypassed with one-line changes. One half of L9 is not built, although ADR 0011 says it is.

I fixed nothing and wrote no files. I tested the lint rules by piping sample code into ESLint (`eslint --stdin --stdin-filename <path>`), which writes nothing. I did not run typecheck, the unit tests, the build or a server, because they write caches or build output. I read the existing build manifests instead.

## Blocking
None.

## Should fix (most serious first)

**S1. `.js` and `.jsx` files skip every lint rule, and Next serves them as routes.**
- Where: `apps/web/lint/restrictions.mjs:80` and `apps/web/lint/boundaries.mjs:64` only cover `src/**/*.{ts,tsx}`. `apps/web/next.config.ts:16-22` does not limit `pageExtensions`.
- Probe: a `src/app/x/page.jsx` using `fetch`, `localStorage` and `dangerouslySetInnerHTML` produced no findings.
- Abuse: one file extension turns off L1 to L11 and TypeScript checking.
- Fix: set `pageExtensions: ["tsx", "ts"]`, widen both `files` globs to `src/**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}`, and have the rule checks reject JavaScript files under `apps/web/src`.

**S2. The L8 and L9 bans miss member access.**
- Where: `apps/web/lint/restrictions.mjs:21-32`. `no-restricted-globals` only catches the bare names.
- Probe: `window.localStorage`, `globalThis.sessionStorage`, `self.indexedDB`, `window.fetch`, `globalThis.fetch` and `new window.EventSource` all passed in a component.
- Abuse: workspace data written to browser storage, which breaks the tenancy rule.
- Fix: add `storage` and `network` entries to `SYNTAX_BANS` with `MemberExpression[property.name=/^(localStorage|sessionStorage|indexedDB)$/]` and the computed form (`property.value`). Using the same keys means `except()` lifts them in the same exception groups.
- Proposed, beyond 06d's text: also ban `XMLHttpRequest`, `WebSocket` and `navigator.sendBeacon` outside their owners. `connect-src 'self'` already limits these to the same origin at runtime.

**S3. The storage and mock exception group is wider than P35 and L3 allow.**
- Where: `apps/web/lint/restrictions.mjs:97-100`.
- The drafts store may use `localStorage` and `indexedDB`, but 06 §5 and P35 allow tab-scoped session storage only. The probe passed.
- `src/lib/theme/**` and `src/lib/drafts/**` may import mock code (`@/lib/mock/*`, `*.mock`). The probe passed. This looks like a side effect of keeping `dev/`'s mock exception.
- Abuse: drafts that persist across sessions and users; fixtures shipped in the live bundle.
- Fix: split the group. Theme gets `localStorage` only, drafts `sessionStorage` only, `dev/` `sessionStorage` plus mock (06 §13). Split the storage key per global so each group lifts only what it needs.

**S4. The L9 ban on an `Authorization` header in browser code is missing.**
- Where: nothing in `apps/web/lint/restrictions.mjs:37-50` covers it. ADR 0011 decision 4 says L9 is done.
- Probe: `http.get(url, { headers: { Authorization: ... } })` in a `.http.ts` file passed.
- Abuse: a key or token handled in the browser, against ADR 0005 §2.
- Fix: an `authorization` syntax ban covering `Property[key.name=/^authorization$/i]`, `Property[key.value=/^authorization$/i]` and `CallExpression[callee.property.name=/^(set|append)$/] > Literal[value=/^authorization$/i]`. Lift it only in `src/app/api/**` (the forwarder), together with `network`.

**S5. L10 is easy to get around.**
- Where: `apps/web/lint/restrictions.mjs:38-41` (`srcDoc` only) and `:83` (`react/no-danger` only sees the JSX attribute).
- Probe: all of these passed:
  - `<div {...p} />` where `p` holds `dangerouslySetInnerHTML`
  - `createElement("div", { dangerouslySetInnerHTML })`
  - the lowercase JSX attribute `srcdoc={h}`
  - `ref.current.srcdoc = h`, `insertAdjacentHTML`, `document.body.innerHTML =` and `document.write`
- Abuse: unsanitised email HTML rendered outside `SafeEmailBody`, which is stored XSS from inbound mail.
- Fix: add bans on:
  - `Property[key.name='dangerouslySetInnerHTML']`
  - `JSXAttribute[name.name=/^srcdoc$/i]`
  - `AssignmentExpression > MemberExpression.left[property.name=/^(innerHTML|outerHTML|srcdoc)$/]`
  - `CallExpression[callee.property.name=/^(insertAdjacentHTML|write|writeln|createContextualFragment)$/]`

**S6. The `SafeEmailBody` exception is too wide.**
- Where: `apps/web/lint/restrictions.mjs:105-108`.
- The glob `src/components/**/safe-email-body.tsx` matches any file with that name at any depth. The probe passed with `src/components/ui/deep/safe-email-body.tsx` using `dangerouslySetInnerHTML`.
- It also turns `react/no-danger` off, which a sandboxed `srcdoc` frame does not need (06 §16).
- Fix: name one exact path, lift `srcDoc` only, and keep `react/no-danger` on. Consider a ban on a `sandbox` value containing `allow-scripts` or `allow-same-origin`.

**S7. L2 ("lib/http only in `*.http.ts`") is not enforced inside `src/lib`, and dynamic imports get past the axios ban.**
- Where:
  - `apps/web/lint/boundaries.mjs:49-52` lets any `lib` file import `lib-http`.
  - `apps/web/lint/restrictions.mjs:7` only matches the `@/lib/http` alias. The probe passed with `../http` from `src/lib/session`.
  - `restrictions.mjs:2-5`: `await import("axios")` passed. `no-restricted-imports` does not check dynamic imports.
- Fix: split the policy so only `file: { categories: "http" }` in `lib` reaches `lib-http`. Add `ImportExpression > Literal[value=/^axios(\/|$)/]` to the axios ban.

**S8. Two security choices that were due at step 2.1 are not recorded.**
- The OIDC client library: `docs/implementation/adr/0005-session-through-the-web-tier.md:35` and `docs/implementation/06-frontend-architecture.md:156`.
- The email HTML sanitiser for `SafeEmailBody`: `docs/implementation/06-frontend-architecture.md:364`.
- ADR 0011 records the other 2.1 choices but not these two.
- Fix: record both in ADR 0011, or put an explicit deferral in the report for the user to approve.

**S9. The production CSP has never been tested in a browser.**
- Where: `apps/web/playwright.config.ts:19` starts `next dev`, so the test only ever sees the development policy (`'unsafe-eval'`, inline styles).
- `apps/web/e2e/scaffold.spec.ts:3-18` does not listen for policy violations. ADR 0011 says the test has not yet run (no Docker access).
- Risk: a production policy that breaks hydration gets found late and loosened in a hurry.
- Fix: add a project that runs against `next build && next start`. Fail on any `securitypolicyviolation` event or a console CSP error. Assert that every `<script>` has the nonce and that no `'unsafe-eval'` or `'unsafe-inline'` is present.

**S10. The CI workflow needs hardening before a remote exists.**
- Where: `.github/workflows/ci.yml`.
  - Lines 11-13 and 31-32 pin actions by tag. Tags can be moved, as in the tj-actions incident.
  - Line 28 pins the container image by tag.
  - The file has no `permissions:` block.
  - `actions/checkout` leaves the token in `.git/config`, where every dependency that runs later in the job can read it.
- Fix:
  - Pin each action to its full commit SHA, with the SHA-to-version map in ADR 0011. A trailing version comment would break the comment rule.
  - Pin the image by `@sha256:` digest.
  - Add `permissions: { contents: read }` at the top.
  - Set `persist-credentials: false` on both checkouts.

**S11. Cross-Origin-Opener-Policy is missing.**
- Where: `apps/web/next.config.ts:3-14`.
- Abuse: a page that opens CellScribe, or that CellScribe opens, keeps a window handle. That allows tab-nabbing and cross-site leaks.
- Fix: add `Cross-Origin-Opener-Policy: same-origin`. The redirect-based OIDC flow is not affected.

**S12. An LGPL binary is in the production dependency tree. This needs your decision.**
- What: `sharp@0.35.5` comes in as an optional dependency of `next` and brings `@img/sharp-libvips-linux-x64@1.3.4`, licensed LGPL-3.0-or-later.
- Conflicts:
  - `docs/implementation/adr/0006-stack-versions.md:37` says sharp is "Media scripts only, Apache-2.0".
  - `docs/sources/markdown/system-architecture.md:365` says everything self-hosted is permissively licensed or runs unmodified as a separate service.
- Options:
  - (a) Record it and add libvips to backlog B12's list for the lawyer, as was done for psycopg. Recommended.
  - (b) Drop sharp from the web app (pnpm `ignoredOptionalDependencies: ["sharp"]` with unoptimised images or a custom loader).

## Notes

- **N1. Fallback directives** (`apps/web/src/lib/security/content-security-policy.ts:16-27`). You asked about these:
  - `form-action 'self'` is set.
  - `manifest-src` and `media-src` fall back to `default-src 'self'`, which is fine.
  - `frame-src` and `child-src` fall back to `'self'`.
  - `worker-src` falls back to `script-src` (with `'strict-dynamic'`).
  - Suggestion: state them explicitly (`frame-src 'self'`, `worker-src 'self'`). Add `blob:` to `worker-src` when MapLibre arrives. Try `frame-src 'none'` with the `srcdoc` frame in `SafeEmailBody`.
  - Optional: `default-src 'none'` and `base-uri 'none'`.
- **N2. Inline style attributes in production.** `style-src 'self' 'nonce-…'` (`content-security-policy.ts:12-14`) blocks server-rendered `style="…"` attributes. That includes the chart geometry CLAUDE.md rule 5 allows, and next/image's styles. Decide before charts land, in an ADR: either `style-src-attr 'unsafe-inline'` alone, or styles set from client code only. Never loosen `style-src-elem`.
- **N3. Proxy matcher** (`apps/web/src/proxy.ts:27-31`):
  - The `purpose: prefetch` exemption means a browser prefetch of a page gets no CSP. Whether a browser later shows that copy depends on the browser.
  - `(?!api` skips any path that merely starts with "api" (no planned route does), and the `.` in `favicon.ico` is not escaped.
  - Fix: keep only `next-router-prefetch`, and use `(?!api/|api$|_next/static|_next/image|favicon\.ico$)`.
- **N4. No CSP on `/api/**`.** The forwarder's responses carry none. Add `default-src 'none'; frame-ancestors 'none'; sandbox` for `/api/:path*` in Phase 6. `X-Frame-Options: DENY` and `Cross-Origin-Resource-Policy: same-origin` are optional extras.
- **N5. Nonce entropy.** `btoa(crypto.randomUUID())` (`content-security-policy.ts:32-34`) carries 122 random bits, under the CSP spec's recommended 128. Use 16 bytes from `crypto.getRandomValues`, base64-encoded.
- **N6. Phase 6 sign-in.** `form-action 'self'` will block a form post that redirects to Keycloak on another origin. Add the issuer origin from config then.
- **N7. Static error page.** `/_global-error` is pre-rendered as static HTML (`.next/prerender-manifest.json`), so its scripts carry no nonce and are blocked. Make `global-error.tsx` work without JavaScript (batch 2.4).
- **N8. Reporting and Trusted Types.** The policy has no `report-to`, so violations go nowhere; route them to the error tunnel. `require-trusted-types-for 'script'` would catch at runtime the DOM sinks that lint misses.
- **N9. Unknown files.** eslint-plugin-boundaries skips files outside every element (`node_modules/eslint-plugin-boundaries/dist/Rules/Support/DependencyRule.js:29-31`). That means `src/proxy.ts` and any later `src/instrumentation.ts`, which could reach `./dev/...` by a relative import. Add a root element with its own rules, or enable `boundaries/no-unknown-files`.
- **N10. Exceptions do not combine** (`restrictions.mjs:58-108`). The last matching group replaces all three rules. For example, `src/lib/http/*.test.ts` cannot import axios (probe: flagged). This will push someone to widen a group; build each file's exceptions from all groups it matches.
- **N11. L7 gaps.** `switch (role) { case "manager" }` and `["org_admin"].includes(role)` pass. Ban role literals outside fixtures and `dev/`. The eight roles in the list match the sources.
- **N12. Server Actions.** A `"use server"` function is a web-tier endpoint that skips the API's checks. Proposed: ban the directive outside approved files.
- **N13. CI and pnpm extras:**
  - set `NEXT_TELEMETRY_DISABLED=1`;
  - add a `pnpm audit --prod` stage;
  - add `trustPolicy: no-downgrade` to `pnpm-workspace.yaml`;
  - optionally deny more features in Permissions-Policy (`usb`, `serial`, `hid`, `bluetooth`, `display-capture`, `browsing-topics`).
- **N14. NOTICE file.** `caniuse-lite` (CC-BY-4.0) is in next's production dependencies; give it a NOTICE entry. The MPL-2.0 packages (lightningcss, axe-core) are dev-only.

## Checks that passed

- **CSP against 06 §16:**
  - `script-src 'self' 'nonce-…' 'strict-dynamic'`, with no `unsafe-inline` or `unsafe-eval` in production;
  - `connect-src 'self'`, `frame-ancestors 'none'`, `img-src 'self' blob:`, `font-src 'self'`;
  - `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`;
  - `upgrade-insecure-requests` in production.
  - The development additions apply only when `NODE_ENV === "development"` exactly, so any other value gets the strict policy.
- **Nonce:**
  - made per request in `proxy.ts`;
  - the proxy overwrites any `x-nonce` and CSP request header the client sends;
  - Next 16.4.6 reads the nonce from that request header (`next/dist/server/app-render/get-script-nonce-from-header.js`);
  - the root layout is `force-dynamic`, and `/` is not pre-rendered.
- **Static headers:** HSTS (2 years, includeSubDomains), `nosniff`, a referrer policy, a permissions policy, and no `x-powered-by`, on every path.
- **Dependencies:**
  - all 21 direct packages are pinned exactly and match ADR 0006's batch 2.1 table;
  - pnpm is pinned to 12.18.0;
  - every lockfile entry comes from the registry with sha512 integrity, and none is deprecated.
- **Build scripts:** no installed package has a preinstall, install or postinstall script. `allowBuilds` is empty, `dangerouslyAllowAllBuilds` is false, and `minimumReleaseAge` is 1440.
- **Audits** (20 Nov 2026): `pnpm audit --prod` and `pnpm audit` both reported "No known vulnerabilities found".
- **Secrets:**
  - no `.env` file is in the tree;
  - `.gitignore` ignores `.env` and `.env.*` and keeps `.env.example`;
  - the scoped files read only `NODE_ENV` and `CI`, and none holds a string that looks like a secret;
  - `.mcp.json` holds no credentials;
  - `.next/`, which holds the preview signing keys, is ignored.
- **CI:** no `pull_request_target`, no secrets, `--frozen-lockfile`, actions pinned to version tags.
- **Lint rules that work as intended:**
  - the static axios import and re-export, and the `@/lib/http` alias, are caught;
  - mock imports in components are caught;
  - bare storage globals and bare `fetch` are caught;
  - a direct `dangerouslySetInnerHTML` and `srcDoc` are caught;
  - `===` against a role is caught;
  - `require()` is banned by typescript-eslint.
- **ESLint** passes on the batch (`eslint --max-warnings=0 .`, exit 0).

## Count
- Blocking: 0
- Should fix: 12 (S1 to S12; S12 needs your decision)
- Notes: 14
## Outcomes

Written by the main thread on 20 Nov 2026, after both rounds of fixes. Evidence: 94 lint cases (94 as expected), 4 browser tests on the production build, the production headers read from `next start`. "Fixed" means the follow-up review's gaps for that finding are closed too.

| Finding | Outcome |
| --- | --- |
| S1 | Fixed: lint covers every script extension in `src/`, `.cjs` without the React rules, so it no longer crashes; Next accepts only `.ts` and `.tsx` pages |
| S2 | Fixed: storage and the network by name, member and computed member; `sendBeacon` on any object; the globals never aliased, destructured or passed as arguments |
| S3 | Fixed: `lib/theme` local storage only, `lib/drafts` session storage only, `dev/` session storage and mocks |
| S4 | Fixed: the word `Authorization` as a string, template, key or member, so assignments, `Headers` arrays and constants are caught; lifted only in `app/api`'s `route.ts` files |
| S5 | Fixed: HTML sinks and `srcdoc` as JSX attributes, object keys (spread or computed), assignments (plain or computed) and `setAttribute` names; `insertAdjacentHTML`, `createContextualFragment`, `setHTMLUnsafe`, `parseHTMLUnsafe`, `document.write` and `window.document.write`; a `sandbox` allowing scripts or the same origin |
| S6 | Fixed: one exact path lifts `srcdoc` only, and `react/no-danger` stays on; the path waits on P132 |
| S7 | Fixed: `lib` and features reach `lib/http` only from `*.http.ts` files (boundary cases on real files); `import("axios")` banned as a string or a template |
| S8 | Recorded as P130 (`openid-client`) and P131 (DOMPurify), for the user; neither is installed |
| S9 | Fixed: Playwright runs on the production build and checks the headers, every script's nonce, no violation on load, and that the listener catches one. Run on this machine's Chrome, not yet in the pinned image (Docker access) |
| S10 | Fixed: actions and the image pinned by digest (ADR 0011), read-only token, no persisted credentials, telemetry off, an audit stage |
| S11 | Fixed: `Cross-Origin-Opener-Policy: same-origin` |
| S12 | For the user: P129 |
| N1 | Made: `frame-src 'self'` and `worker-src 'self'`; `blob:` for workers with MapLibre, and `frame-src 'none'` tried with `SafeEmailBody` at 3.1 |
| N2 | Later: decided in an ADR before the charts (2.3) |
| N3 | Made: the matcher and the prefetch exemption |
| N4 | Later: Phase 6, with the forwarder |
| N5 | Made: 16 random bytes |
| N6 | Later: Phase 6, the issuer origin in `form-action` |
| N7 | Later: batch 2.4, `global-error.tsx` working without scripts |
| N8 | Later: `report-to` with the error tunnel (2.5); Trusted Types tried with `SafeEmailBody` (3.1) |
| N9 | Made: `src/` root files are their own element, reaching only `config` and `lib`; relative `dev/` imports are banned; importing a project file outside every element is refused (`boundaries/no-unknown-dependencies`) |
| N10 | Made: a file in several groups gets the union of their lifts (a lift for every pair and triple of groups) |
| N11 | Made: any role name as a string or template is banned outside mocks, fixtures, tests and `dev/` (06 §2.1 keeps no role list) |
| N12 | Later: a `"use server"` ban at 2.5 (ADR 0003) |
| N13 | Made: telemetry off, the audit stage and the wider permissions policy. Later: `trustPolicy: no-downgrade`, which needs a fresh install, asked first |
| N14 | Later: a notice entry for `caniuse-lite` with backlog B12 |

## Follow-up review

The `security-reviewer` agent (Opus 5.5) checked the first fixes on 20 Nov 2026, read-only, with about 110 lint probes. It found nothing blocking, but S1, S2, S4, S5, S7, N10 and N11 only partly fixed, and eight more gaps. All are now closed:

| Follow-up finding | Outcome |
| --- | --- |
| `.cjs` files crashed ESLint (no React plugin) | Fixed: the React rules skip `.cjs` |
| `Authorization` set by assignment, in `Headers` arrays, in constants and templates | Fixed (S4 above) |
| `app/api` lifted for every file there | Fixed: only `route.ts`; any other file there is refused; `app/api` is its own element that nothing imports |
| Files outside `src/` unchecked | Fixed: importing a project file outside every element is refused |
| Network and storage through computed members, aliases, destructuring, `Reflect.get` | Fixed (S2 above) |
| HTML through `setAttribute`, `createElement` props, computed keys, `Object.assign`, `window.document`, `setHTMLUnsafe` | Fixed (S5 above) |
| The resolver's relative tsconfig path, so no `@/` import resolved from the repository root | Fixed: an absolute path from the config's folder; checked from the root; Next's own lint root set the same way |
| Mocks through relative `lib/mock`, `*.fixtures`, `*.mock.js`, and `app/mocks` | Fixed: the import patterns cover them; the mock group no longer includes `src/app` |
| Roles through `includes`, `Set`, `indexOf`, templates; role presets in `dev/` and mocks flagged | Fixed (N11 above); lifted in `dev/`, mocks and tests |
| Note: L11 through `pathname`, concatenation, `router.push` | Fixed: also `replace`, `prefetch` and `redirect` |
| Note: `dev/` files could not import `dev/`; the root layout lifted for `dev/` | Fixed: `dev/` may import itself; only the development loader is lifted |
| Note: `lib/theme` and `lib/drafts` not in 06 §2.1 | Marked inferred in ADR 0011 |
| Note: next-themes' inline script needs the nonce | Batch 2.2 (ADR 0011) |
| Note: a `sandbox` allowing scripts and the same origin passed | Fixed: banned |
| ADR 0011 and these outcomes overstated S2, S4, S5 and N10 | Corrected here and in ADR 0011 |
| The after-edit hook treats an ESLint crash (exit 2) as a pass | For the user: it is a hook change |

