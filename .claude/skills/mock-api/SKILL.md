---
name: mock-api
description: Contract-first endpoints, the service and store pattern (mock service first, Axios service later), and seeded telecom fixtures for CellScribe. Use when a screen needs data, when an endpoint is added, or when a feature moves from mock services to the live API.
---

# Data for a screen

Data reaches a screen by one path only:

- while the frontend is built: fixtures → mock service file → Zustand store → component;
- once the backend exists: FastAPI → Axios → service file → Zustand store → component.

## Steps

1. **Contract first.** Add the endpoint to the OpenAPI 3.1 contract in `packages/contracts`, following the conventions in the Database and Interface Design: `/v1/workspaces/{ws}/…`, cursor pagination, `Idempotency-Key` on creating or sending POSTs, `ETag` and `If-Match` where asked, `202` with a job link for long work, problem+json errors.
2. **Generate the types** with openapi-typescript. Never edit generated files.
3. **Service files** in `features/<feature>/services/`, one per resource, two files with the same signatures:
   - `<resource>-service.mock.ts` returns fixtures and obeys the scenario switcher;
   - `<resource>-service.http.ts` calls the API through the shared Axios instance in `lib/`.
   A flag per feature chooses which one runs. Only service files import Axios. Parse responses with Zod at this edge.
4. **Store** in `features/<feature>/store/`. It holds the data, its status and its actions. Actions call the service, never Axios. Use the shared store helper in `lib/` so every store has the same status shape (idle, loading, ready, empty, error, with stale and partial marks), drops a repeated request that is still running, and can be refreshed by a live event.
5. **Selector hooks** in `features/<feature>/hooks/`. Components read the store only through them.
6. **Fixtures** in `features/<feature>/mocks/`: typed with the generated types, hard-coded for the six designed screens, generated with @faker-js/faker on a fixed seed for long lists.

## Fixture content

Use the export's own values so the designed screens match their screenshots:

- **Cells:** names like `NR_0412_2` (site 0412, sector 2), band n78, 956 cells in the workspace "North region".
- **KPIs:** availability, accessibility (RRC setup success), retainability (call drop rate), mobility (handover success, PSCell change success, SgNB addition success) and throughput (downlink, Mbps).
- **Series:** 14 days per cell and KPI, with the cell's normal band and any episode marked.
- **The reference day:** 17 Nov 2026, loaded at 06:12, analysed at 06:38, data health 92 of 100, 4 files, 31 issues (4 critical, 11 major, 16 minor).
- **The reference issue:** `NR_0412_2`, PSCell change success 51.5% against a normal of 74.5%, likely cause Transport, "High · 82%", part of episode R-12.
- Missing values are missing, never zero. Every figure carries its unit.

## Scenarios

Every mock service honours the scenario chosen in the development toolbar:

| Scenario | The mock service |
| --- | --- |
| default | returns the fixtures |
| empty | returns an empty result |
| error | fails with a problem+json error |
| partial | returns data with parts marked missing |
| slow | answers after a delay, so loading states show |
| no permission | fails with 403 |
| stale | returns data with the stale mark, so the stale state shows (06 §7) |

A "Demo data" badge shows whenever mock services are in use.

## Rules

- Workspace data never goes into browser storage, and switching workspace reloads the page.
- Live updates arrive through the realtime adapter (EventSource), which calls store actions. Axios is not used for streams.
- Filters stay in the URL; form input stays in React Hook Form.
- A mock that returns a shape the contract does not allow is a defect.
