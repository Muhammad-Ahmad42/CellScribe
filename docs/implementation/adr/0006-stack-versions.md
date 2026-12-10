# ADR 0006 · Stack versions on 19 Nov 2026

- **Status:** a record, not a pin. Versions are checked again, and pinned, when each package is first installed (step 2.1 for the web, Phase 4 for the API).
- **How it was checked:** `node scripts/versions/check-versions.mjs`, which reads the latest published version and licence from the npm and PyPI registries. Nothing was installed.

## Web and tooling (npm)

| Package | Latest | Licence | Note |
| --- | --- | --- | --- |
| next | 16.4.6 | MIT | Node 20.9 or later |
| react, react-dom | 19.3.1 | MIT | |
| typescript | 7.0.2 | Apache-2.0 | |
| tailwindcss | 4.3.5 | MIT | |
| zustand | 5.1.0 | MIT | |
| axios | 1.21.1 | MIT | |
| zod | 4.6.7 | MIT | |
| react-hook-form | 7.92.0 | MIT | |
| nuqs | 2.10.3 | MIT | |
| dompurify | 3.4.18 | MPL-2.0 or Apache-2.0; Apache-2.0 taken | Added at batch 3.1 (P131), after the security review found the row missing |
| next-themes | 0.4.6 | MIT | |
| next-intl | 4.15.1 | MIT | |
| lucide-react | 1.75.0 | ISC | |
| motion | 14.14.0 | MIT | |
| radix-ui | 1.8.1 | MIT | The single package that holds every primitive |
| @tanstack/react-table | 9.3.1 | MIT | Node 20 or later |
| @tanstack/react-virtual | 3.14.26 | MIT | |
| d3-scale, d3-shape | 4.0.3, 3.2.1 | ISC | |
| maplibre-gl | 6.19.0 | BSD-3-Clause | V1 |
| openapi-typescript | 7.13.0 | MIT | |
| @faker-js/faker | 10.6.0 | MIT | |
| vitest | 5.1.1 | MIT | Node 22.12 or later |
| @testing-library/react | 16.3.3 | MIT | |
| @playwright/test | 1.65.1 | Apache-2.0 | `scripts/reference` uses 1.64.1 to match the cached browser |
| @axe-core/playwright | 4.14.0 | MPL-2.0 | Test tool only; not shipped |
| eslint | 10.15.0 | MIT | |
| prettier | 3.10.1 | MIT | |
| react-email | 6.11.16 | MIT | |
| sharp | 0.35.5 | Apache-2.0 | Media scripts only |
| expo, react-native | 58.0.26, 0.88.1 | MIT | Field app, V1 |

## API and workers (PyPI)

| Package | Latest | Licence | Note |
| --- | --- | --- | --- |
| fastapi | 0.165.0 | MIT | Python 3.11 or later |
| pydantic | 2.14.3 | MIT | |
| sqlalchemy | 2.1.9 | MIT | Python 3.11 or later |
| alembic | 1.20.1 | MIT | |
| psycopg | 3.3.9 | LGPL-3.0-only | See the licence note below |
| uvicorn | 0.54.0 | BSD-3-Clause | |
| ruff | 0.17.5 | MIT | |
| mypy, pyright | 2.4.1, 1.1.414 | MIT | One of the two is chosen in Phase 4 |
| pytest | 9.2.0 | MIT | |
| testcontainers | 4.15.0 | Apache-2.0 | |
| procrastinate | 3.12.0 | not stated in the registry | A candidate only (decision P21) |
| langgraph | 1.2.23 | MIT | |
| polars | 2.1.0 | to confirm | The registry shows a copyright line, not a licence name |
| schemathesis | 4.33.4 | MIT | |
| uv | 0.13.9 | MIT or Apache-2.0 | Not installed on this machine yet |

## Field app (npm), added 20 Nov 2026

Read from the npm registry for group K, with the APIs checked in the Expo SDK 58 documentation: PKCE sign-in through `expo-auth-session`, `Stack.Protected` in `expo-router`, SQLCipher through `expo-sqlite`'s `useSQLCipher`, and local Kotlin modules through the Expo Modules API. The plan is [06c](../06c-field-app.md). The Expo packages are pinned to the SDK by `npx expo install` in Phase 7.

| Package | Latest | Licence | Note |
| --- | --- | --- | --- |
| expo, react-native | 58.0.26, 0.88.1 | MIT | As above |
| expo-router | 58.0.32 | MIT | |
| expo-auth-session, expo-web-browser | 58.0.19, 58.1.0 | MIT | Sign-in needs a development build, not Expo Go |
| expo-secure-store | 58.0.3 | MIT | |
| expo-sqlite | 58.0.18 | MIT | SQLCipher needs a native build |
| expo-crypto | 58.0.8 | MIT | |
| expo-location, expo-task-manager | 58.0.22, 58.0.14 | MIT | |
| expo-notifications | 58.1.9 | MIT | |
| expo-network, expo-device, expo-battery, expo-localization | 58.0.5, 58.0.5, 58.0.4, 58.0.5 | MIT | |
| expo-dev-client | 58.0.21 | MIT | |
| @maplibre/maplibre-react-native | 11.5.1 | MIT | |
| react-native-svg, lucide-react-native | 15.16.1, 1.77.0 | MIT, ISC | |
| nativewind | 4.2.7 stable (Tailwind 3); 5.0.0-rc.0 with react-native-css 3.1.0-rc.0 (Tailwind 4) | MIT | FA-16: version 5 if stable at Phase 7 |
| expo-application | follows SDK 58 | MIT | The app's version for enrolment |
| jest-expo, @testing-library/react-native | 58.0.15, 14.1.0 | MIT | |
| eas-cli | 27.11.0 | MIT | Not installed |

`expo-local-authentication` and `use-intl` are named in 06c and checked when the app is created.

## Pinned in batch 2.1 (20 Nov 2026)

Installed with the user's approval, exact versions, in `apps/web` (ADR 0011):

| Package | Pinned | Note |
| --- | --- | --- |
| next, react, react-dom | 16.4.6, 19.3.1, 19.3.1 | |
| typescript | 6.0.3 | Not 7.0.2: `typescript-eslint` supports TypeScript below 6.1 |
| eslint, eslint-config-next, typescript-eslint, eslint-plugin-boundaries | 10.15.0, 16.4.6, 8.73.0, 7.4.4 | |
| prettier | 3.10.1 | |
| vitest, vite, @vitejs/plugin-react, jsdom | 5.1.1, 8.3.8, 6.3.0, 31.0.1 | |
| @testing-library/react, dom, jest-dom, user-event | 16.3.3, 10.4.2, 8.0.0, 14.6.13 | |
| @types/react, @types/react-dom, @types/node | 19.3.0, 19.3.0, 22.20.5 | `@types/node` follows Node 22 |
| @playwright/test | 1.65.1 | Image `mcr.microsoft.com/playwright:v1.65.1-noble` |

## Pinned in batch 2.2 (20 Nov 2026)

Installed with the user's approval, exact versions, each published more than a day earlier (ADR 0012):

| Package | Pinned | Where | Note |
| --- | --- | --- | --- |
| tailwindcss, @tailwindcss/postcss, postcss | 4.3.5, 4.3.5, 8.5.33 | `apps/web`, dev | |
| tailwind-variants, tailwind-merge | 4.0.2, 3.7.0 | `apps/web` | Not tailwind-merge 3.7.1, under a day old when installed |
| eslint-plugin-better-tailwindcss | 4.11.0 | `apps/web`, dev | Rule L16 |
| next-themes | 0.4.6 | `apps/web` | Last release March 2025 |
| lucide-react | 1.76.0 | `apps/web` | Not 1.77.0, under a day old when installed |
| motion | 14.14.0 | `apps/web` | Brings framer-motion 14.14.0 |
| @fontsource-variable/inter, /jetbrains-mono, /noto-sans-arabic | 5.3.0 | `apps/web` | SIL Open Font License 1.1 (P15) |
| vitest, typescript, @types/node | 5.1.1, 6.0.3, 22.20.5 | `packages/tokens`, dev | The same versions as `apps/web` |

## Pinned in batch 2.3 (21 Nov 2026)

Installed with the user's approval, exact versions, in `apps/web` (ADR 0013):

| Package | Pinned | Where | Note |
| --- | --- | --- | --- |
| radix-ui | 1.8.1 | runtime | Every primitive in one package |
| next-intl | 4.15.3 | runtime | Brings `@swc/core` and `@parcel/watcher` for its optional message extractor; their build scripts stay blocked, and the extractor is not used |
| d3-scale, d3-shape | 4.0.3, 3.2.1 | runtime | |
| @types/d3-scale, @types/d3-shape | 4.0.9, 3.2.0 | dev | |
| @axe-core/playwright | 4.14.0 | dev | MPL-2.0, a test tool, never shipped |

## Pinned in batch 2.5 (21 Nov 2026)

Installed with the user's approval, exact versions (ADR 0014):

| Package | Pinned | Where | Note |
| --- | --- | --- | --- |
| zustand | 5.1.0 | `apps/web`, runtime | MIT; stores made by factories with `createStore` and read through context |
| axios | 1.21.1 | `apps/web`, runtime | MIT; the one HTTP client, imported only by `lib/http` |
| zod | 4.6.7 | `apps/web`, runtime | MIT; response and fixture schemas |
| openapi-typescript | 7.13.0 | `packages/contracts`, dev | MIT; generates the contract types. It declares a TypeScript 5 peer; the workspace's 6.0.3 is used, with generation checked |

`pnpm-workspace.yaml` now lists `@parcel/watcher` and `@swc/core` under `allowBuilds` as declined. pnpm 12 failed every install on their unreviewed build scripts (`ERR_PNPM_IGNORED_BUILDS`) since batch 2.3; declining them keeps them blocked and lets installs and CI pass.

## What follows from it

- **Node.** 22.13 or later satisfies every package above; this machine has 22.23.4.
- **Python.** 3.12, as the master prompt asks, satisfies every package above.
- **Major versions.** Next.js 16, React 19, TypeScript 7, Tailwind CSS 4, Zod 4, TanStack Table 9, Vitest 5, ESLint 10 and Motion 14 are all current major versions. Their configuration formats and APIs are checked with the documentation tools before any config or code is written, as rule 7 of the master prompt requires. This ADR records versions only.
- **Licence note.** psycopg is LGPL, and it is not on the System Architecture's list of permissively licensed components for the self-hosted package (Architecture · Third-party components and licences). The Architecture already asks for a lawyer's review of the final list before the first complete-purchase contract; psycopg, the polars licence text and the procrastinate licence belong on that list, with `@img/sharp-libvips-*` (LGPL-3.0-or-later), which `sharp` brings into the web app's production dependencies (P129; security review 2.3).

## Not checked yet

PostgreSQL, pgvector, Keycloak, Mailpit, Caddy, ClamAV and the other container images are checked in Phase 4, when `infra/` is written. The System Architecture asks for PostgreSQL 18 or later.

- Batch 4.1 (8 Dec 2026) checked and pinned PostgreSQL 18 with pgvector, Keycloak, Mailpit, Caddy and the first API packages: [ADR 0027](0027-batch-4-1-api-scaffold-and-infra.md). ClamAV and the rest are still to check.
