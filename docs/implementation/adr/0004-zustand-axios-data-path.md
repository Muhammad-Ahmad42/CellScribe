# ADR 0004 · Zustand and Axios on one data path

- **Status:** accepted (the user's instruction of 19 Nov 2026, master prompt section 4, "State and data flow").
- **Replaces:** TanStack Query, openapi-fetch and Mock Service Worker, which the first version of the master prompt named.

## Decision

Data reaches a screen by one path only, in two stages:

| Stage | Path |
| --- | --- |
| While the frontend is built (Phases 2 and 3) | fixtures → mock service file → Zustand store → component |
| Once the backend exists (Phase 6) | FastAPI → Axios → service file → Zustand store → component |

## Rules

| Part | Lives in | Rule |
| --- | --- | --- |
| Axios instance | `apps/web/src/lib/` | Set up once: base address, credentials, time-outs, interceptors. Interceptors turn every problem+json error into one typed error and handle a lost session (401), a stale edit (412) and a rate limit (429). Only service files import Axios |
| Service files | `features/<feature>/services/` | One per resource, two files with the same signatures: `.mock.ts` returns fixtures and obeys the scenario switcher; `.http.ts` calls the API. A flag per feature picks one. Inputs and outputs are the generated contract types; responses are parsed with Zod |
| Stores | `features/<feature>/store/` | One per feature, plus a few app-wide stores (session, theme, flags, development toolbar). A store holds data, status and actions. Actions call services, never Axios. Read in client components only |
| Store helper | `apps/web/src/lib/` | Inferred: the shared states cannot work without it. One status shape for every store (idle, loading, ready, empty, error, with stale and partial marks), no duplicate request while one is running, refresh on a live event |
| Components | `features/*/components/`, `components/` | Read stores through selector hooks, call store actions, never import a service, Axios or a fixture |
| Types | `packages/contracts` | Generated with openapi-typescript from the OpenAPI contract; never edited by hand |

Not in a store: filters stay in the URL (nuqs); form input stays in React Hook Form.

## Tenancy and live updates

- A store that holds workspace data is never written to browser storage, and switching workspace reloads the page, so nothing carries from one operator to another (Screen Inventory · Workspaces and MSP).
- Server-Sent Events arrive through the realtime adapter (EventSource), which calls store actions. Axios is not used for streams.

## Consequences

- Moving a feature to the live API changes only which service file it uses. Stores, components and their tests stay as they are.
- Caching, request de-duplication and refresh, which a query library would give, are written once in the store helper and tested there.
- Every state in section 7 of the master prompt is reachable in Phase 3 through the mock services' scenarios, with no network.
