# Security review of batch 2.2

Run by the `security-reviewer` agent on Opus 5.5, 20 Nov 2026, read-only, with lint probes run in memory. Nothing was blocking: 5 findings to fix and 6 notes. The outcomes below were written by the main thread after the fixes.

## Findings and outcomes

| # | Finding | Outcome |
| --- | --- | --- |
| S1 | The `workspace` element (`**/packages/*`) was not anchored. A `packages` folder inside a feature or the kit counted as a workspace package and bypassed the feature-entry rule. Other `@cellscribe/*` packages were importable from the kit | Fixed: every element is anchored at the repository root (`partialMatch: false`). The workspace element is `packages/tokens/generated` alone, and any other `@cellscribe/*` import is refused. A probe confirms a feature's `packages/` folder is blocked |
| S2 | P134 relies on rule 5, which the rule check missed in spread props and `createElement` | Fixed: an ESLint ban on inline `style` in JSX, spread props and `createElement`, outside `components/data-viz` |
| S3 | After `router.refresh()`, the providers took the proxy's new nonce, which the document's policy refuses | Fixed: both providers keep the first nonce. A unit test proves next-themes' style keeps it after a render with a new one |
| S4 | Any component could import `next-themes` and write local storage through it | Fixed: `next-themes` is banned outside `lib/theme` |
| S5 | sharp and libvips (LGPL-3.0) now run for each optimised image | Already decided: P129 (a), approved with batch 2.1, puts libvips on B12's list. P135 may also take the ground out of the optimiser |
| N1 | No injection from a stored value. But next-themes' pre-paint script writes the raw stored name (`dark-solid`), not the mapped words, so solid users saw Daylight before hydration | Fixed: `data-theme` holds the stored name and CSS reads `|=` and `$=`. The browser test checks the solid theme before hydration |
| N2 | The two relaxations do only what P133 and P134 intend. The `srcdoc` frame inherits them | Recorded in ADR 0012: P131's sanitiser drops `data:` images and style attributes (3.1) |
| N3 | The image optimiser accepted any local path | Fixed: `images.localPatterns` allows only `/_next/static/media/**` |
| N4 | next-themes has had no release for about 20 months | Recorded in ADR 0012, with a provider of our own as the proposed fallback |
| N5 | The three font families are OFL-1.1 | Added to B12's notice list |
| N6 | Security lint now runs only at the stop-gate | For the user: P137 |

**Checks that passed:**

- Exact pins with sha512 integrity.
- No install scripts, and `allowBuilds` empty.
- `pnpm audit` clean.
- No network access at build or run time.
- MPL-2.0 only in development.
- `transpilePackages` safe: the token package exports data only.
- The image optimiser's defaults are safe.
- No secrets.
