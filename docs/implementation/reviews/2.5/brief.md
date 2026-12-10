# Batch 2.5 · the brief for the data layer builders

Batch 2.5 builds the data layer before the frame (P144, 02c §7). Its sample feature is the frame's own data: the session with `/v1/me`, the approvals count and the unread notifications count, with live events. Batch 2.4 then builds the frame on these stores.

## Read first

- `CLAUDE.md` (code rules 1 to 12, the data path) and `docs/implementation/06-frontend-architecture.md` §2, §5 to §9, §13 to §16.
- `docs/implementation/06d-frontend-lint-rules.md` (L1 to L16), `.claude/skills/mock-api/SKILL.md`.
- `docs/implementation/screens/C1-app-frame.md` §6 (data and fixtures), §8 (states), §12 (names, live region); `screens/O14-session-ending.md` for the session clock.
- ADR 0004 (data path), 0005 (session), 0009 (`/v1/me`, C12, C13), 0010 (R3 to R6, R11).

## Libraries (approved 21 Nov 2026, pinned)

zustand 5.1.0, axios 1.21.1, zod 4.6.7 in `apps/web`; openapi-typescript 7.13.0 in `packages/contracts`. Checked against current documentation: zustand's `createStore` with a React context and `useStore(store, selector)` (no module-level stores, L6); axios `create`, interceptors, `isAxiosError`, a custom `adapter` for tests; zod 4 `z.object`, `z.enum`, `z.iso.datetime()`, `safeParse`, `z.infer`; openapi-typescript `--output`, `--enum-values` (enum value arrays), `--check`.

## Shared files already written

Change them only by telling the main thread first.

- `apps/web/src/lib/errors/app-error.ts`: `AppError`, `AppErrorKind`, `APP_ERROR_KINDS`, `isAppError`. It lives in `lib/errors`, not `lib/http`, because only `*.http.ts` may import `lib/http` (L2) and stores need the type.
- `apps/web/src/lib/store/resource.ts`: `LoadStatus`, `Resource<T>`, `StaleMark`, `PartialMark`, `idleResource()`.
- `apps/web/src/lib/mock/controls.ts`: `Scenario`, `SCENARIOS`, `Release`, `MockControls`, `getMockControls`, `setMockControls`, `subscribeMockControls`, `scenarioFor(source)`, `variantFor(source)`. The toolbar writes them; mock services read them.

## Who owns what

| Worker | Owns | Starts |
| --- | --- | --- |
| W1 · contract | `packages/contracts/**` | now |
| W2 · core | `lib/http/**`, `lib/store/**` (not `resource.ts`), `lib/mock/**` (not `controls.ts`), `lib/errors/**` (not `app-error.ts`), `config/data-source.ts`, the data-source mechanism, the build checks, `instrumentation.ts` | now |
| W3 · session | `lib/session/**`, `lib/permissions/**`, `lib/realtime/**`, `config/capabilities.ts`, `config/flags.ts` | after W1 |
| W4 · sample features | `features/approvals/**` and `features/account/**` (the two counts only) | after W2 and W3 |
| W5 · toolbar and wiring | `dev/**`, the Demo data badge, the toast store and toaster, `SectionBoundary`, `app/global-error.tsx`, the root layout's providers and loader, `app/(dev)/data/page.tsx`, its e2e tests | after W3 and W4 |

Paths are under `apps/web/src/` unless they start with `packages/` or `scripts/`.

## Interfaces between workers

Use these names; a worker may add, but not rename.

- **W1, the contract:**
  - Paths: `GET /v1/me`; `GET /v1/workspaces/{ws}/approvals/count` and `GET /v1/workspaces/{ws}/notifications/unread-count`, both answering `{ count }` (inferred, C1 §6); `GET /v1/workspaces/{ws}/events` as `text/event-stream`.
  - Schemas: `Me` (`user`, `organisations[]`, `workspaces[]`, ADR 0009), `Capability` and `FlagName` enums (the 07b §4 registry and the 06b flags), `Count`, `LiveEvent` (`type`, `resource_type`, `resource_id`, `version`), `Problem` (problem+json with `trace_id`, `errors[]`, `required_roles`).
  - Generated with `--enum-values`, so `capabilityValues` and `flagNameValues` exist at run time. Import as `import type { components } from "@cellscribe/contracts"`.
- **W2, a mock call:** `runMock<T>(source, produce, shapes?)` in `lib/mock` returns a `Promise<T>` and honours `scenarioFor(source)`:
  - `default` produces; `empty` uses `shapes.empty`; `partial` and `stale` use `shapes.partial` or `shapes.stale` when given, else produce;
  - `slow` waits, then produces;
  - `error` rejects with an `unavailable` `AppError` from a problem fixture;
  - `no_permission` rejects with a `permission` `AppError` (403) carrying `requiredRoles`.
- **W2, the HTTP side:** `lib/http` exports `http` (the only Axios instance, base `/api`, same origin, cookies, a time-out) and `toAppError(error)`. A test helper gives `*.http.ts` tests a fake adapter.
- **W2, stores:** `createResourceStore<T>(fetch, options?)` returns a zustand `StoreApi<ResourceState<T>>`.
  - `fetch` resolves `{ data, version?, stale?, partial? }`.
  - `ResourceState<T>` is `{ resource: Resource<T>; load(); refresh(); reset() }` with 06 §6.4's rules: drop a repeated request, `empty` by `options.isEmpty`, keep data on a failed refresh.
  - `write(intent, call)` with an idempotency key per intent and `If-Match`.
  - A store registry provider keyed by a scope ID, with `useScopedStore(key, factory)` that gets or creates.
- **W2, data source:** `config/data-source.ts` keeps `DATA_SOURCE` and `DEV_PAGES_OPEN`, and adds `sourceOf(key)` returning `"mock"` or `"http"` for `session`, `events`, `approvals` and `account`. Each `services/index.ts` re-exports the one service `sourceOf` names, and a live build carries no mock module (proven by the build check).
- **W3, session:**
  - `SessionProvider` at the root, with `status` (`loading`, `ready`, `error`, `expired`), `me`, `expiresAt`, `limitAt`, `reason`, `error`.
  - Hooks: `useMe`, `useWorkspace(id)`, `useCan(capability, scope?)`, `useFlag(name, scope?)`, `useSessionStatus`.
  - Actions: `load`, `retry`, `markActive`, `expire(reason)`.
  - The mock session builds `/v1/me` from `getMockControls()`: role preset, workspace, release, and `sessionEndsInSeconds` for O14 and A6.
  - Role presets and `meFixtures` live in `lib/session/mocks/`.
- **W3, realtime:**
  - `EventsProvider` per workspace scope, with `useLiveEvent(types, onEvent, resourceId?)` and `useLiveStatus()` returning `{ connected, paused }`; `paused` turns on after 30 s without a connection (P54).
  - The mock event source plays `eventsFixtures` (`approvalRequested`, `membershipChanged`, `streamDropped`) when the toolbar asks: `emitMockEvent(name)` in `lib/realtime/mocks`.
- **W4, features:** each count is a service pair, a Zod schema, fixtures (`approvalsFixtures.waitingCount` 3, `.waitingCountNone` 0, `.waitingCountMany` 120; `notificationsFixtures.unreadCount` 2, `.unreadNone` 0), a store under the registry, selector hooks and one component, as C1 §6 and §8 give them. Each refreshes on its live events.

## Rules that matter most here

- Data path only: fixtures → mock service → store → component. Components read stores through hooks. No component imports a service, a store, a mock or Axios (L1 to L3).
- No module-level Zustand store outside `dev/` (L6); `localStorage` and `sessionStorage` only in `dev/` and the theme setup (L8); `fetch` and `EventSource` only in `lib/realtime` and `lib/errors` (L9).
- Every fixture parses with its Zod schema in a unit test; a fixture the contract does not allow is a defect.
- One component per file, under 150 lines (200 at most, 250 for tests and fixtures), functions under 40, one closing comment line, no other comments, no `any`, no console output.
- Copy as message keys (namespaces `shell`, `states`, `dev`); none in markup.

## Checks before you report

From `apps/web`: `node node_modules/eslint/bin/eslint.js --max-warnings=0 <files>`, `pnpm run --silent typecheck`, `pnpm exec vitest run <folder>`, `pnpm exec prettier --check <files>`. From the root: `node scripts/checks/run-checks.mjs <files>`. In `packages/contracts`: `pnpm run generate`, `pnpm run typecheck`, `pnpm run test`.

Never run `npx`, `curl`, `wget`, `pnpm add`, `pnpm dlx`, or a command with `-g`. Install nothing, commit nothing, and edit no file another worker owns.

Report in under 400 words:
- the files you wrote;
- the test counts;
- each decision you need, with options and a recommendation;
- each place a source is unclear or contradicts another.
