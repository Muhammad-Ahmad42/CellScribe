# ADR 0003 · Next.js as a thin UI layer

- **Status:** accepted (settled in the master prompt, section 2, conflict 2).
- **Supersedes:** decision 11 of the System Architecture ("React single-page app built with Vite").

## Context

The System Architecture chose a single-page app because a signed-in tool needs no search indexing, a static bundle can be hosted at the edge, and the same bundle runs self-hosted (Architecture · Key decisions). The user has since chosen Next.js for this build. The three goals behind the earlier choice still apply.

## Decision

The web app is Next.js with the App Router, TypeScript in strict mode, built with `output: "standalone"` and shipped as one container image.

Next.js is a UI layer only:

- no business rules and no database access;
- server components for layout and static content; every data view is a client component that reads a Zustand store;
- route handlers exist only to hold the session and to forward calls to the API (ADR 0005).

## How the earlier goals are kept

| Goal | How |
| --- | --- |
| No business logic in the web tier | Rule 6.3, the separation checks in review, and no data access library in `apps/web` |
| One build for SaaS and self-hosted | The same standalone image runs in both. The self-hosted bundle gains one `web` container; the edge proxy forwards to it instead of serving files |
| Works without internet | Fonts through `next/font/local`, all media local, map tiles self-hosted, no telemetry call, no asset loaded from a CDN |

## Consequences

- The web tier needs a Node process at run time. Static hosting at the edge no longer applies; in SaaS the web container runs beside the API.
- The self-hosted bundle is one image larger, and its install checks include the web container.
- Search indexing stays irrelevant: every page is behind sign-in, and the public pages wait for decisions I2 and I3.
- Next.js, React and their licences (MIT) fit the list of permissive components the Architecture allows in the self-hosted package (Architecture · Third-party components and licences).
- Any feature that would put rules in a route handler or a server action is an architectural change and needs a new ADR.
