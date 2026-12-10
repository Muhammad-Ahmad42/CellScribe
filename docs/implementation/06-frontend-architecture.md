# Frontend architecture

Step 1B · 19 Nov 2026 · how `apps/web` is built. It lays out what ADR 0003, 0004, 0005, 0007, 0008, 0009 and 0010 decided and adds no decision of its own; what they leave open is in section 18. ADR 0010, accepted on 20 Nov 2026, was applied in the Phase 2 approval pass. Every screen's route is in [06b-route-map.md](06b-route-map.md). Colour, type, spacing, glass and motion values are in `05-design-system.md`.

Sources in brackets: [ADR nnnn]; [F1] to [F6] and [B1] to [B10] for the items of ADR 0007; [0009 · Cn] for those of ADR 0009; [0010 · Rn] for rule n of ADR 0010 and [0010 · ID] for its memos' answer to a question ID; [MP n] for a master prompt section or rule; [INV · X] for a Screen Inventory row; [02 · ID] for a recorded decision; [patterns] and [components] for `docs/design/`; [board X] for a screen or foundation board of the export; [01 · n] and [03 §n] for the digest and the system design; [DID · heading] for the Database and Interface Design; skills by name. **Inferred** and **proposed** mean what they mean in 02.

## 1. Purpose and principles

- Next.js is a thin UI layer: no business rule, no database access, no decision on who may do what [ADR 0003; ADR 0007 · Consequences].
- Server components lay out pages and static content; every data view is a client component that reads a store [ADR 0003].
- Data takes one path: fixtures → mock service → store → component in Phase 3; FastAPI → forwarder → Axios → service → store → component from Phase 6 [ADR 0004; ADR 0005].
- The API decides and the interface mirrors: capabilities, per-item `allowed_actions`, release flags, the start route and the role's display text come from the API, which enforces them too [F3; F4; 0009 · Consequences].
- No token in the browser, no workspace data in browser storage, and a workspace switch reloads the page [ADR 0004; ADR 0005].
- Every shared state can be reached on mock data through the scenarios [MP 7; MP 12].
- One source per concern: routes in `config/navigation.ts`, copy in message files, formatting in `lib/format`, values in the token theme, styling in Tailwind classes [MP 5; ADR 0008].

## 2. Folder structure and import boundaries

### 2.1 What goes where

```
apps/web/messages/en/  next-intl copy: one namespace file per feature, plus common, shell, states, auth, setup
apps/web/e2e/          Playwright flows, captures and accessibility checks
apps/web/src/
  app/                 routes only (section 3)
  features/<feature>/  components/ hooks/ store/ services/ mocks/ schemas/ lib/, and index.ts (public entry)
  components/          the kit: ui, data-viz, layout, overlays, feedback, media (05)
  config/              navigation.ts, data-source.ts, the capability and flag name lists
  lib/                 http (Axios, interceptors, AppError) · store (helper, registry) · session · realtime
                       permissions · navigation (hrefFor, guards) · format · errors · mock · styling
                       drafts · unsaved (the guard) · sign-out · chunks · forms
                       email-html (the sanitiser of SafeEmailBody, P132)
                       reference (shared read-only lists) · approvals (the store of O6 and O7)
  styles/              Tailwind entry, token theme, @utility recipes, motion presets
  dev/                 the development toolbar
```

- `messages/` and `e2e/` sit beside `src/`, where next-intl and Playwright look for them; the `src/` tree is the one in [MP 5].
- No stylesheet sits beside a component. Plain CSS exists only in `styles/`: the Tailwind entry, the tokens as theme variables for both themes and the on-image ground (generated from `packages/tokens` if the user approves P31), and `@utility` recipes for what Tailwind cannot express directly [ADR 0008; F6].
- `config/` holds no role list, since navigation reads capabilities; this replaces "roles and permissions" in [MP 5] [F3]. The skeleton folder is `app/(app)/w/[workspaceId]` [F1].
- kebab-case files, PascalCase components, camelCase functions, one component per file; screen IDs only in spec names and test titles [MP 6.2; MP 6.7]. Names by role: `<resource>-service.ts` with `.mock.ts` and `.http.ts`, `<resource>-store.ts`, `use-<thing>.ts`, `<resource>.fixtures.ts`, and tests as `<file>.test.ts(x)` beside the file [ADR 0004].
- A component's look lives in its Tailwind classes. Variants are composed with a variant helper and conflicting classes settled by a merge helper; both are chosen at step 2.1 and wrapped in `lib/styling` [ADR 0008].
- Files under 150 lines where possible and 200 at most (250 for tests and fixtures); functions under 40 lines, React components exempt [MP 6.2; 02 · P17].

### 2.2 Features

The fifteen folders of [MP 5]; each screen sits with the data it owns (inferred):

- `account` A1 to A7, J1, J2, O2, O3 · `home` D1's header · `analyses` E1 to E6, O11 · `worklist` D2 to D4, D7, O5, O8, O15, O16, global search · `network` D5, D6, D8, J9
- `approvals` E7, O6, O7 · `email-agent` F1 to F8, J10 · `reports` G1 to G3, J11, J12, O9, O10 · `changes` D9, D10, D13, D14 · `ask` D11 · `knowledge` D12 · `manager` H1 to H3
- `field` J16, K13, K14 · `workspaces` B1 to B5, B7, I1, I2, O1 · `admin` B6, J3 to J8, J13 to J15, J17 to J21, O12
- O4, O13, O14, A8 and A9 are kit compositions in `components/`, driven by `config/` and `lib/session`; the guards and `not-found.tsx` render A8 and A9 [components · Feedback] (inferred, 1C). A presentational component used by two features moves to `components/` [MP 6.4]. Features never import each other: code two features use moves to `components/` (interface) or `lib/` (logic) (P39).
- **Overlays** [0010 · R1; 06 Q20]. An overlay with one owner lives in that feature and is mounted by the opener's route from the feature's one public entry, `index.ts`; a route may mount another feature's entry, since route files compose (P39). An overlay that acts on several modules' subjects lives in `components/overlays`, with its store in `lib/{domain}`. So O5, O8, O15 and O16 stay in `worklist`; O11 in `analyses`, hosted by the workspace layout; O10 in `reports`, mounted by D2's and D3's routes; O6 and O7 in `components/overlays`, with their store in `lib/approvals`. O5's store moves to `lib/facts` if a third opener outside `worklist` appears.
- **Shared reference lists** [0010 · R2; 02b §1]. Causes, groups, KPIs and bands, which several features read, have one read-only reader in `lib/reference`; the action library comes whole up to 500, with a `truncated` mark. Writes stay with the owner (J13 for actions), which invalidates the reader. A `lib/` reader keeps a feature's shape: a service pair, a store and hooks, with components reading it through hooks only (inferred, §6).

### 2.3 Import boundaries

| Code in | May import | Never imports |
| --- | --- | --- |
| `app/` | feature public entries, `components/`, `config/`, providers and navigation from `lib/` | services, stores, mocks, `lib/http` |
| `features/<f>/components` | its own hooks, schemas and lib; `components/`; `config/`; `lib/` except `http` | services, stores, mocks, `lib/http`, `axios` |
| `features/<f>/hooks` | its own store; `lib/store`, `lib/permissions`, `lib/session` | services, mocks |
| `features/<f>/store` | its own `services/index.ts` and interface; `lib/store`, `lib/realtime` | `lib/http`, `axios`, mocks, components |
| `*.http.ts` | `lib/http`, its own schemas, contract types | stores, components, mocks |
| `*.mock.ts` | its own mocks and schemas, `lib/mock`, contract types | `lib/http`, `axios` |
| `components/` | `components/`, `lib/` except `http`, `config/` | `features/`, services, stores |
| `lib/` | `lib/`, `config/`, contract types; only `lib/http` imports `axios` | `features/`, `components/` |
| `config/` | contract types | everything else |
| `dev/` | the mock side of any feature | nothing; only the root layout's development loader imports `dev/` |

## 3. Routing

### 3.1 Route groups, layouts and route files

```
app/layout.tsx            html, fonts, root providers, Demo data badge, toolbar loader (development only)
app/page.tsx              "/": the last or first workspace [F1]
app/not-found.tsx         A9; app/global-error.tsx is the last resort
app/(auth)/layout.tsx     sign-in layout on the ambient ground: A1 to A7
app/(setup)/layout.tsx    the same layout: B1 to B4
app/(app)/layout.tsx      needs a session; image ground
  w/[workspaceId]/layout.tsx          membership check, store registry, event stream, AppShell; template.tsx beside it
  org/[organisationId]/layout.tsx     organisation check, store registry, AppShell
  account/layout.tsx                  AppShell
app/api/v1/[...path]/route.ts                         the forwarder, Phase 6 [ADR 0005]
app/api/v1/workspaces/[workspaceId]/events/route.ts   the event stream forwarder, Node runtime [B7]
app/api/session/…/route.ts                            sign-in, callback, sign-out, status; Phase 6
app/api/errors/route.ts                               the browser error tunnel; it only forwards [0009 · C16]
```

- Route handlers exist only for the session, the forwarder and the error tunnel, whose path is inferred [ADR 0003; ADR 0005; 0009 · C16]. In Phase 3 the mock session service stands in for the session handlers [ADR 0005 · Open points]. Which group each screen uses is in 06b.
- A route file is a server component. It reads only its params and arranges a page from `components/layout` and feature components; it holds no state, data access or logic [MP 5; MP 6.3; ADR 0003].
- A page that shows several features places their parts side by side: Home sets the load, approvals, report and top-issues cards of four features under its own header [patterns · D1; 02 · P1].
- `generateMetadata` gives the static title from the navigation entry; data labels stay on the client, where data loads [F2]. No `loading.tsx` for data: each part shows its own skeleton (section 9) [MP 7].

### 3.2 The navigation config

`config/navigation.ts` is the one list of routes. The rail, menu sheet, bottom bar, settings menu, breadcrumbs, titles, O4's help, route guards and `hrefFor` all read it [MP 5; F3; F4].

```ts
type Capability = components["schemas"]["Capability"]; // generated enum [F3]
type FlagName = components["schemas"]["FlagName"];     // proposed: published like capabilities (Q10)

export interface NavEntry {
  id: NavId;                    // "analyses.results"; never a screen ID [MP 6.7]
  path: RoutePattern;           // "/w/[workspaceId]/analyses/[runId]"
  scope: "public" | "setup" | "account" | "organisation" | "workspace";
  title: MessageKey;            // rail label, last crumb, document title
  area: AreaId;                 // the rail item shown as current
  crumbs?: readonly NavId[];    // ancestors before the page, in order
  capability?: Capability | { anyOf: readonly Capability[] }; // read in the entry's scope
  flag?: FlagName;              // off: hidden everywhere, A9 at the route [F4]
  rail?: { group: RailGroup; order: number; icon: IconName; count?: CountSlot };
  bottomBar?: number;           // position below 768
  settings?: { group: "workspace" | "organisation" | "account"; order: number };
  help?: MessageKey;            // O4 content for the page
  query?: readonly QueryKey[];  // URL state the page owns: tab, figure, filters
}
```

- Every `page.tsx` has one entry and every entry one `page.tsx`; a unit test checks both ways. Links come from `hrefFor(id, params)`, never typed by hand (inferred). An area opens its first entry the person may open: someone who may open only complaints lands on F8 [INV · Roles].
- Crumbs come from `crumbs`, not from the URL: F5 shows Email agent › Approvals › the thread, though E7 is its own area [board F5]. Data labels such as "Daily load · 17 Nov" are passed in by the feature's page header [board D4]. Rail order, groups and the MVP rail are in 06b.

### 3.3 Redirects, Access denied and Page not found

- `/` opens the last workspace (a cookie) if it is still a membership, else the first membership, at that workspace's `start_route` [F1; 0009 · C13]. The root page is a small client component that replaces the URL once `/v1/me` is in the session store [F2]. The workspace layout writes the cookie on mount: path `/`, SameSite=Lax, the ID only [F1].
- `/` with no membership opens first-time setup (B1) for an organisation admin; anyone else sees Access denied (A8), naming their admin (Q2; P30; 0009 · C4). A8 names a workspace's admins through C5 only to a current member of that workspace; anyone else reads "your admin" [0010 · 06 Q21].
- The start page is the workspace's `start_route` from `/v1/me`. The API computes it from the registry, with Home as the fallback, which meets N7's start page per role; the web never works it out [0009 · C13]. `/w/[workspaceId]` with no part of Home allowed opens it, or shows A8 when it is Home itself (inferred). `/w/[workspaceId]/settings`, `/org/[organisationId]` and `/account` open their first section the person may open (inferred).
- A signed-in page with no session goes to sign-in and comes back; how `returnTo` works is in 06b, A1 [INV · A6].
- A9 shows for an address no route matches, a workspace that is not a membership (the API answers 404 too), an organisation absent from `/v1/me`, and a route whose flag is off, whose navigation item is hidden as well [INV · A9; F1; F4]. An organisation admin who is not a member sees that workspace on I1 and I2 only, and `workspaces[]` lists memberships only [0009 · C4].
- A8 shows for a route the capabilities do not allow, and for a 403 on the page's main data [INV · States]. A guard that blocks a route still requests the page's main data once, so A8 reads `required_roles` from the 403 [0010 · 06 Q22]. A8 and A9 render in place, inside the frame when there is a session, so the address stays visible; they have no route of their own [INV · A8, A9].

### 3.4 Links from emails

- Each email names its workspace and links straight to its page [INV · Emails]; the workspace ID in the path opens the right workspace [F1; MP 5]. Signed out: sign-in, then back. Not a member: A9. Missing capability: A8. O3's items and, from V1, chat cards that open the app at a draft use the same routes [INV · O3; DID · Other flows].
- 06b gives each email's target; the API builds the links from the same patterns (Q11). Keycloak sends M2 and M3, with its own links [0009 · C15].

## 4. The app shell (C1)

- The frame wraps every signed-in page: rail, top bar with the workspace button (O1), help (O4), notifications (O3) and avatar (O2). Breadcrumbs sit in the page header, as the designed screens draw them [INV · C1; patterns · shell].
- `AppShell`, `Rail`, `TopBar`, `BottomBar` and the menu sheet are kit components in `components/layout`. The layout route fills their slots with feature parts: the switcher (`workspaces`), the user menu and notifications (`account`), the approvals count (`approvals`) [MP 5; MP 6.3]. Organisation and account pages use the same frame, with the last workspace's rail and Settings current (P53).

| Width | Navigation | Top bar | Source |
| --- | --- | --- | --- |
| 1280 and up | full rail, 240 wide | 64 high: workspace button at the start; help, notifications, avatar at the end | [02 · P6; 02 · S13; patterns] |
| 1024 to 1279 | icon rail, 64 wide, labels as tooltips | the same | [02 · P6; components · Rail] |
| 768 to 1023 | menu sheet from the inline start | the same, plus a menu button | [02 · P6] |
| under 768 | bottom bar: Home, Approvals, Reports, More (opens the sheet) | compact, 48 high, as the boards' phone sketches | [02 · P6; Navigation board] |

- Content is centred, up to 1180 wide [patterns], 1520 from 1600 (P156). Test widths: 1920, 1440, 1280, 1024, 768 and 390 [MP 12].
- O14 is mounted at the root over any signed-in page; O11 sits in the workspace frame and stays open across pages [INV · O11, O14]. Page change: `template.tsx` under the workspace layout, and under the organisation and account layouts with P53 (inferred), plays the fade with an 8 px rise; the frame itself never moves; the rail's active pill slides between items [MP 8.1].

## 5. Session and identity

**Phase 3: a mock session service** stands in for Keycloak [ADR 0005 · Open points; 03 §4]. `lib/session/session-service.mock.ts` returns a `/v1/me` built from the toolbar's role preset (a capability set, a start route and the role's display text), workspace and release [0009 · /v1/me; MP 7]. A1 to A7 run on it, and a wrong password gives A1's error state [patterns · A1]. It reports an expiry, and the toolbar can end the session, so O14 and A6 can be reached [MP 12].

**Phase 6: the session in the web tier** [ADR 0005].
- OIDC authorisation code flow with Next.js as a confidential client; the library is chosen at step 2.1. An encrypted cookie holds the tokens: httpOnly, Secure, SameSite=Lax [ADR 0005 §1, §2].
- `/api/v1/**` forwards each call with the access token as a bearer and renews it near expiry. It passes `Idempotency-Key`, `If-Match`, `ETag`, `Retry-After` and problem+json bodies unchanged, checks the origin of state-changing calls, and passes the caller's address in a trusted header [ADR 0005 §3, §6, Consequences].
- The event stream has its own handler on the Node runtime: no buffering, a heartbeat, `Last-Event-ID` passed through [B7; ADR 0005 §4]. When the forwarder itself fails, it answers in problem+json too, so the browser maps every error one way (inferred).

**`/v1/me`.** The session store at the root holds `{ status, me, expiresAt, limitAt, reason }` [F2]; `limitAt` is the session's longest life and `reason` is A6's: `idle`, `limit` or `lost` [0010 · O14-Q3]. `me` has ADR 0009's shape: each of `organisations[]` carries `flags`; each of `workspaces[]` carries a `start_route`, and its `role` as display text [0009 · /v1/me, C12, C13].
- Hooks: `useMe`, `useWorkspace(id)`, `useCan(capability, scope?)`, `useFlag(name, scope?)`, `useAllowed(item, action)` (section 8). Flags are read from `me.workspaces[].flags`, and on organisation pages from `me.organisations[].flags`, so the flags store of [MP 4] becomes selectors on the session store [F4; 0009 · C12].
- The role is display text: shown in O2, never compared [0009 · C13]. `/v1/me` is refreshed on a membership-changed event and after any 403 [F3].

**O14 and A6.**
- **Two clocks**, both owned by the web tier's session record, which is their authority [0010 · R5]: the idle clock, 30 minutes with O14's warning 2 minutes before and one clock across tabs (approved, P98), and the longest life, 12 hours from sign-in whatever the activity (P121) [0010 · O14-Q3]. Keycloak's maximum session is set to match, and at either end the web tier signs out at Keycloak too [0010 · O14-Q2].
- **Activity** is a pointer, key, touch or scroll event in a visible tab. As built (ADR 0014): a trusted pointer press, key, wheel turn, touch or real pointer movement; `scroll` events themselves are left out, since code and live refetches fire them too. The browser sends an "active" mark to the session handler at most once a minute, and only that mark moves the idle clock. Refreshing a token never extends a session, and the event stream and background refetches never count. Tabs share the times by broadcast, never workspace data [0010 · R5; O14-Q2].
- The session is renewed silently while the person is active, and the O14 warning stays: the store opens O14 shortly before `expiresAt`, and "Stay signed in" sends the active mark through the session handler [0009 · C14; INV · O14; ADR 0005 §8]. Nothing moves `limitAt`: near it, O14 takes its limit form [0010 · O14-Q3].
- At expiry, at the longest life (reason `limit`), on a 401, or when the event stream closes and a session check fails, the store moves to `expired` and the app shows A6 with `returnTo` [ADR 0005 §8; INV · A6; 0010 · O14-Q3].
- Open forms keep their values in a drafts store under the workspace layout [MP 7]. Unsent drafts are kept in tab-scoped session storage, under the conditions in ADR 0009, C14 (P35). A draft holds only what the user typed, keyed by user, scope (a workspace, an organisation, or none) and form, with a size cap and a short lifetime; it is cleared on sign-out, switch, save and send, and discarded when another user signs in [0009 · C14; 0010 · 06 Q25]. As built in 3.2 (`lib/drafts`, `useDraft`): 12 hours and 64 K characters for a tab's drafts together, the oldest dropped first (proposed, ADR 0018); a form reads its draft through its own schema, so a shape it no longer knows is dropped. Typed addresses may stay in a draft; passwords, tokens and mailbox credentials never enter one [0010 · 06 Q25]. How the browser learns `expiresAt` is Q7.

## 6. The data layer

### 6.1 The service pair

One interface per resource, two files that implement it, and an index that picks one at build time [ADR 0004; F5].

```ts
// features/approvals/services/approvals-service.ts
import type { components } from "@cellscribe/contracts"; // generated, never edited [MP 6.6]
type Approval = components["schemas"]["Approval"];
type Decision = components["schemas"]["ApprovalDecision"];

export interface WriteOptions { idempotencyKey?: string; ifMatch?: string }
export interface Page<T> { data: T[]; next_cursor: string | null } // [DID · Conventions]

export interface ApprovalsService {
  list(workspaceId: string, query: ApprovalQuery): Promise<Page<Approval>>;
  decide(workspaceId: string, id: string, decision: Decision, options: WriteOptions): Promise<Approval>;
}
// .mock.ts and .http.ts each export `approvalsService: ApprovalsService`; index.ts re-exports the one data-source.ts names
```

- Inputs and outputs are generated contract types; `.http.ts` parses every response with its Zod schema [ADR 0004]. Both files return the same shapes and fail with the same `AppError`, so stores and components cannot tell them apart [ADR 0004 · Consequences].
- A store gets its service as a parameter, so a test passes a fake (inferred). Moving a feature to the API changes one line in `config/data-source.ts` [MP 4; ADR 0004].

### 6.2 The Axios instance, errors and states

`lib/http` creates the only instance: base address `/api` on the same origin, cookies sent, a default time-out [ADR 0004; ADR 0005 §3]. Browser code sets no `Authorization` header [ADR 0005 §2]. Every problem+json body (`type`, `title`, `status`, `detail`, `trace_id`, `errors[]`) becomes one typed `AppError` [DID · Conventions; ADR 0004].

| Answer | Interceptor | `AppError.kind` | On a page's main data | On an action or one part |
| --- | --- | --- | --- | --- |
| 401 | moves the session store to `expired` | `session` | A6 | A6 [ADR 0005 §8] |
| 403 | refreshes `/v1/me` | `permission` | A8, with `required_roles` from the body; only inside the caller's own workspace [0010 · R6] | disabled with its reason [F3] |
| 404 | — | `not_found` | A9, for anything the caller may not know exists: another workspace, another tenant's resource, a guessed ID; also a release that is off [F4; 0010 · R6] | "no longer exists" in place |
| 409 | — | `conflict` | — | the problem type decides: an approval already decided gives a toast and a reload (E7) [07 §11] |
| 412 | — | `conflict` | — | a banner: changed since you opened it; input kept. Every write and decision sends the version or hash it saw [B8; MP 7; 0010 · R11] |
| 428 | reports it | `defect` | the error state | the error state: a write left without `If-Match` [B8] |
| 429 | reads `Retry-After` | `rate_limited` | the error state with the wait | a toast with the wait [ADR 0004] |
| 400, 422 with `errors[]` | maps them to field paths | `validation` | — | messages under the fields; input kept [INV · States] |
| time-out, network, 5xx | — | `unavailable` | the error state: what failed, whether anything was lost, retry, trace ID | the same in that part; the rest of the page works [INV · States] |

### 6.3 Stores under F2

- Feature stores are made by factories with `createStore` and reach components through context; none lives at module level [F2].
- The workspace layout provides a store registry keyed by `workspaceId`. A feature's provider gets or creates its store there on first use, so data survives moves between pages and store code loads only with the routes that use it [F2; MP 6.12]. This is how this document applies F2 within the JavaScript budget. Under the organisation and account layouts, stores follow the same pattern: created per mount under each layout that owns data, keyed by its ID, with no module-level stores [F2].
- The session store and the toast store are context stores at the root [F2]. The toolbar store holds no session or tenant data and lives in `dev/` [MP 4].
- Data loads in client effects through store actions; server prefetch is a later optimisation [F2].

### 6.4 The store helper and selector hooks

`lib/store` gives every store one status shape [ADR 0004].

```ts
export type LoadStatus = "idle" | "loading" | "ready" | "empty" | "error";

export interface Resource<T> {
  status: LoadStatus;
  data: T | null;              // kept while refreshing and after a failed refresh
  error: AppError | null;
  stale: StaleMark | null;     // the API says the data is older than expected [02 · N17]
  partial: PartialMark | null; // the API says inputs are missing for the period
  refreshing: boolean;         // a refetch runs while the data stays on screen
  version: string | null;      // ETag of what is held, for If-Match and events [B8]
  loadedAt: number | null;
}

export interface AppError {
  kind: "session" | "permission" | "not_found" | "conflict" | "validation" | "rate_limited" | "unavailable" | "defect";
  type: string | null;              // the problem's type, which tells two conflicts apart (3.2)
  status: number | null; title: string; detail: string | null;
  traceId: string | null;           // shown for support [DID · States]
  fields: Record<string, string[]>; // from errors[], on 422 and 409
  codes: Record<string, string[]>;  // each error's code, for the forms that word it themselves (3.2)
  retryAfter: number | null; safeToRetry: boolean; // seconds; "nothing was lost"
}
```

- `load(key, fetch)` drops a request that repeats one still running, sets `empty` when the feature's `isEmpty` says so, and keeps old data on a failed refresh [ADR 0004]. `refresh()` reloads in the background, `reset()` returns to `idle`, and paged lists add `loadMore()` with the cursor [DID · Conventions].
- `write(intent, call)` sends an `Idempotency-Key` made once per user action and reused on its retries, which makes the write safe to retry, and `If-Match` with the version held; it applies the answer and turns 412 into `conflict` [DID · Conventions; B8].
- The stale and partial marks come from response fields the contract defines; the 26-hour limit is the API's [02 · N17; ADR 0003]. `refreshing` and `loadedAt` are inferred: they hold the screen steady while a live event refetches.
- Components read stores only through hooks in `hooks/`, each returning a narrow slice compared shallowly [MP 6.3]. One kit component, `ResourceView`, turns a `Resource` into the loading, empty and error states; the feature passes its skeleton and copy [MP 7].

### 6.5 Live updates

- The realtime adapter is a pair too: `event-source.http.ts` opens an `EventSource` on `/api/v1/workspaces/<id>/events`; `event-source.mock.ts` plays scripted events and those that mock writes raise [ADR 0004; F2].
- One connection per workspace layout feeds the events store [F2]. An event carries a type, a resource reference and a version, never content [B7]. Each feature store registers the event types it follows, optionally for one resource ID. The events store asks matching mounted stores to refresh, skips a store that already holds that version, and folds a burst into one refetch per store [F2; B7].
- `reset` (the last event ID is older than the replay window) refreshes every mounted store; a membership-changed event refreshes `/v1/me` [B7; F3].
- The browser reconnects by itself with `Last-Event-ID`, and views keep their data meanwhile; after 30 seconds without it, the frame shows "Live updates paused" (C1; P54). A stream that closes for good triggers a session check (inferred). E5 shows the run's real steps from these events, never a fake spinner [MP 8.1].

### 6.6 Composed reads, rule text and stable links (ADR 0010)

- **Composed reads.** Where one part of a screen mixes several modules' data (H1, J21), the screen gets one composed read from the API (amended by P155; a screen whose parts each have one owning module, as D1 and E6, reads per part, each read with a server-set `checked_at`, composed in the route without awaiting the reads together), each part with its own `status` and `checked_at`. It answers 200 when any part loads, and each part has 2 s. One store holds it, and each part renders its own state from its `status`; the web never composes across services [0010 · R3; J21-Q5]. O3's list is composed at read time too: an item whose check now fails comes back as unavailable, 20 to a page [0010 · O3-Q4].
- **Rule text.** Text that encodes a rule (why an item waits, who approves, a disabled action's reason, `required_roles`) comes from the owning module in the request's locale, always beside a code. The web shows the text as given and branches on codes only [0010 · R4; E7-Q2].
- **Stable links.** Links use stable IDs: the day for a load period, one reply ID across versions, an opaque fact ID with a kind prefix [0010 · R11; O5-Q3]. A write or a decision sends the version or hash it saw, and a mismatch answers 412, mapped in §6.2 [0010 · R11; F5-Q3; E7-Q5].
- **Sizes.** Lists are cursor-paged at 50; the action library comes whole up to 500. Long work answers 202 with a job, whose target is a kind and an ID that `hrefFor` maps to a route. List exports stream up to 10,000 rows and answer 422 past it; a report renders at once up to 50,000 rows or 200 PDF pages [0010 · R15, R16].

## 7. Mocks and scenarios

- Fixtures live in `features/<f>/mocks/`, typed with the contract types [ADR 0004]; the session's, `/v1/me` among them, live in `lib/session/mocks/`, since `lib/` never imports a feature (§2.3; inferred, 1C). The six designed screens use the export's exact values: the reference day 17 Nov 2026, `NR_0412_2`, "High · 82%" [MP 4; mock-api skill]. Long lists are generated with @faker-js/faker on one fixed seed [MP 4]. A unit test parses every fixture with its Zod schema: a mock the contract does not allow is a defect [mock-api skill].
- Mock writes change an in-memory copy for the life of the page and raise mock events, so an approval moves to "Decided today" and the product can be clicked through [MP 10 · Phase 3].
- Scenarios: default, empty, error, partial, slow, no permission [MP 9.5], and stale, so every state can be reached as the definition of done asks (inferred, 1C). The toolbar sets one for every feature and can override it for one, so a single part fails while the page keeps working [INV · States].
- The "Demo data" badge shows whenever any feature runs a mock service. The root layout draws it from the build-time value, and nothing can hide it [F5; MP 7].

**The build-time data source** [F5]:
- `config/data-source.ts` names `mock` or `http` for each feature, for the session and for the event source, from values fixed at build time. Each `services/index.ts` follows that value, so the other file never enters the bundle. Chosen at step 2.5 (ADR 0014): a service index imports its mock by its `@/…` path, and a live build aliases that path to the `.http.ts` twin; development routes are `page.dev.tsx`, which a live build does not see.
- A CI check fails a live build whose module graph holds any `.mock.ts`, `mocks/`, `lib/mock` or `dev/` module.
- A mock build refuses to start when a real API address or an OIDC secret is configured; the check runs once at server start.

## 8. Permissions and flags

| Where | Capability missing | Flag off | Source |
| --- | --- | --- | --- |
| Rail, sheet, bottom bar, settings menu | hidden | hidden | [F3; F4] |
| Route | A8 | A9 | [INV · States; F4] |
| Part of a page | hidden, or the no-permission state its spec names | hidden | [INV · States] |
| Action | shown, disabled, with its reason on hover and focus | hidden | [INV · States; Buttons board] |
| Action on one item | `allowed_actions` decides | hidden | [F3] |

- Capability names are `<resource>.<verb>` with an optional qualifier, from the registry in 07b; 06b proposes one per screen and action. Workspace capabilities and flags come from the current workspace in `/v1/me`; organisation capabilities and flags from its organisation, as J5 and J17 to J19 need [F3; 0009 · C12].
- `Gate` wraps a part of a page; `ActionButton` takes a capability or an item action and renders the disabled form with its reason (inferred). The interface never works out eligibility: whether an author may approve their own change arrives in `allowed_actions` [F3; 02 · P33]. A8 and the reasons on disabled actions show `required_roles`, display text in the request's locale that the API returns to members only; the web never maps capabilities to roles [0009 · C13].
- Flags are not entitlements: what a plan or licence gates arrives as capabilities [F4; 0009 · C12]. In Phase 3 the toolbar's role preset sets the capabilities and its release sets the flags [MP 7; 02 · S3].

## 9. The shared states

| State | Produced by | Rendered by |
| --- | --- | --- |
| Loading | `loading` with no data | `LoadingState`: skeletons in the part's own layout; E5 shows real steps [INV · States] |
| Empty | `empty` | `EmptyState`: the board's form in cards, the icon form for full-page empties [02 · P12] |
| Error | `error` | `ErrorState` with retry, per part [INV · States] |
| No permission | a missing capability, a 403, `allowed_actions` | A8 for a page; a disabled action with its reason; `ViewOnlyBanner` [components · Feedback] |
| Partial data | the `partial` mark | the data-health strip, a `Banner` composition naming what is missing and what it limits [INV · States] |
| Not enough data | the API marks a note, cause or verdict | `NotEnoughData` and the outlined pill [components] |
| Stale | the `stale` mark | `StaleBanner`: when the data last arrived, in amber [components · Feedback] |
| Waiting for approval | the item's approval | `WaitingForApproval`: who must approve and since when [INV · States] |
| Offline | the field app only | no web state; a lost connection is an error [INV · States] |
| Validation | Zod in the form, or `errors[]` | the `Field` message under the control; input kept [INV · States] |
| Success | a finished action | `Toast` with the next step, or the page's success line, as F5's "Approved and sent" [patterns · F5] |

The copy of each state is in the screen's spec [MP 11]. One rule is shared (proposed, 1C): an error line names its cause from `AppError.kind`, from the `states` messages: "The request timed out.", "The connection dropped." or "The server ran into a problem.", then "Nothing was lost." for a read or when `safeToRetry` holds; a rate limit says "Too many requests. Try again in {seconds} seconds." [05 §11; §6.2].

## 10. Forms, URL state, tables, charts and maps

- **Forms.** React Hook Form with a Zod resolver, schemas in `schemas/`; server `errors[]` land on their fields [MP 4]. Input is never lost: an unsaved-changes guard on links and on unload, and drafts kept on navigation (section 5) [MP 7]. The guard's mechanism was left to the code [ADR 0006] and built in 3.2 (proposed, ADR 0018): a form calls `useUnsaved(dirty)`; one gate under the root layout then catches clicks on links to another page before Next does, and the browser's unload, and asks with O13's dialog, "Stay" first. A form's own Back, Cancel or Sign out, and O1, O2 and O14, ask through `useConfirmLeave()`. Leaving by a link keeps the drafts; signing out and switching clear them, and the question says so. The browser's Back button is not held, since the App Router gives no way to hold it; the draft is there on return. A link opened in a new tab, or to the same page, asks nothing.
- **URL state.** Filters, sorting, tabs, the selected item, the open figure source and the day live in the URL through nuqs, with typed parsers and defaults left out of the address [MP 4; DID · Site map].
- **Tables.** TanStack Table, with TanStack Virtual for long lists; a sticky header outside the virtual body; keyboard row selection; the bulk bar with a count; one sorted column; a missing value as a dash with its reason [MP 4; MP 7; ADR 0006; components · Table]. The worklist adds j, k and o [DID · Worklist wireframe]; c made a case, and Cases are left out [02 · P8]. A column choice saved per user [DID · Components] is not in [MP 7] and stays out until approved [02 · N8].
- **Charts.** d3-scale and d3-shape compute the geometry and React draws the SVG; inline style only for computed geometry [MP 4; ADR 0008]. Every chart has a table view [DID · Accessibility]. Data transitions and one line reveal on first render, each with a reduced-motion form [MP 8.1].
- **Maps (V1).** MapLibre GL with self-hosted tiles and OpenStreetMap attribution, loaded only by D6 and K14, with a list view beside the map (inferred) [MP 4; ADR 0003].

## 11. Theming, ground and motion

- next-themes sets `data-theme`: `dark` is Midnight, the default; `light` is Daylight [MP 4; MP 3]. O2 and J1 switch it [INV · O2, J1]; where the choice is kept is Q18.
- Tailwind styles everything, and plain CSS lives only in `styles/` (section 2.1). The tokens become the Tailwind theme, with the default palette and any value outside the tokens switched off, so a class can only produce a token value. They are theme variables redefined under each `data-theme`, so colour utilities need no `dark:` variant. The exact Tailwind 4 configuration is confirmed against its documentation at step 2.2; the values are in 05 [ADR 0008; ADR 0006].
- The ground provider tells components whether they sit on the image or on a solid ground, through a data attribute on the page root under which the token theme redefines the on-image values: `data-ground="image"` on `<html>`, beside `data-theme`, whose suffix `-solid` carries the solid-surfaces setting (ADR 0012). Midnight app pages sit on the image; Daylight, and anyone who prefers reduced transparency, get solid surfaces. A "solid surfaces" setting sits beside the theme setting, in J1 and in the user menu (O2), alongside the reduced-transparency preference (P43). At most two blurred layers stack. Cards and tables on the image are 70 % opaque as drawn, the scrim is plain, and toasts and the bulk bar use the inverse colour; glass overlays that carry data, and any new translucent surface, stay at least 86 % opaque (P41) [MP 8.2; MP 6.11; MP 6.12; ADR 0008].
- `AmbientBackground` (`components/media`): the image behind the Midnight app; video only in the `(auth)` and `(setup)` layouts, poster first, paused for reduced motion, hidden tabs and data saver, the poster alone on phones; a shader as an option [MP 8.3].
- `MotionConfig reducedMotion="user"` wraps the app at the root [MP 4]. Presets live in `styles/` and take their durations from the token source, `packages/tokens`, added by P31 [F6].
- Images go through next/image in AVIF and WebP at 640, 1280, 1920 and 2560 with blur placeholders [MP 8.4], except the Midnight ground, a fixed CSS background drawn from the export's file (P135, P158).

## 12. Internationalisation and formatting

- next-intl with one locale, `en`. Every string sits in a message file in ICU format, one namespace per feature plus `common`, `shell`, `states`, `auth` and `setup` [MP 4; DID · Localisation]. No literal copy in components (a lint rule); the copy check runs on the message files [MP 6.10].
- Logical utilities only, and `dir` set from the locale, so a right-to-left language can come later [MP 4; ADR 0008].
- `lib/format` holds every formatter [MP 5]: a figure with its unit and tabular numerals [MP 7]; a missing value as a dash with its reason, never a zero [components · Table]; a long value truncated with a tooltip [MP 7]; Western digits by default [DID · Localisation].
- Times show in the workspace time zone with the zone named; the zone comes from `/v1/me` [MP 7; 0009 · /v1/me]. On the designed screens the zone is named in a tooltip on the page's date or time line and in its accessible name, with no new visible text (P59). Days arrive as `YYYY-MM-DD`, already cut in that zone, and instants in UTC [DID · Conventions]. The workspace layout passes the zone to next-intl, so no formatter falls back to the browser's zone (inferred).

## 13. The development toolbar

- It lives in `dev/`. The root layout loads it in development builds and in the mock build the tests run on (P115), and a build check keeps it out of every release build [F5; MP 7]. Captures hide it, as 11 §1.4 sets (Q17, P119).
- Controls: theme; role, as a preset capability set; workspace, among the fixture workspaces, switched with a full reload; release MVP, V1 or V2, which sets every flag to that tier's default; scenario, for all features or one; a fixture variant per feature, for the states a spec reaches through its fixtures (D1 §8, K7); and the clock, among `clockFixtures`' named times [MP 7; F3; F4; 11 §2] (inferred: the definition of done needs every state reachable). Actions: bring the session's end close, or end it, to reach O14 and A6 [MP 12]. Role preset names appear only here and in fixtures; the app sees capabilities [F3].
- Its choices survive the reload of a workspace switch in session storage, in development builds only; they hold no workspace data [ADR 0004]. As built (ADR 0014): every data choice saves and reloads the page, so loading and error states are reached from a clean start; a `hidden` choice hides it for captures, and Alt+Shift+D or `?toolbar=show` brings it back.

## 14. Errors and boundaries

- Root: `global-error.tsx` is a plain page with a reload and no frame; `not-found.tsx` at the root and in each group is A9. `(auth)` and `(setup)`: `error.tsx` shows the error state in the card layout. `(app)`: an `error.tsx` under the workspace, organisation and account layouts shows it inside the frame, so navigation keeps working.
- Inside a page, `SectionBoundary` turns a rendering failure into that part's error state; a part that fails to load shows its error state through its store [INV · States].
- `lib/errors` reports each error once, with its trace ID, to a same-origin tunnel route that only forwards: a server-side DSN, a size cap, a rate limit and scrubbing, with no form values, no workspace data and no session replay. Errors stay local when self-hosted or air-gapped; Sentry's hosted service receives SaaS error reports, scrubbed (P38) [0009 · C16]. There is no console output [MP 6.8; ADR 0003].

## 15. Testing

| Level | Tool | Covers | Lives in |
| --- | --- | --- | --- |
| Unit | Vitest, Testing Library | components (props in, events out, each state); hooks; the store helper (statuses, repeated requests, refresh, versions, reset); one interceptor test per status; formatters; mock services, one per scenario | beside the file, `*.test.ts(x)` |
| Contract shape | Vitest | every fixture parses with its schema; each `.http.ts` against a fake Axios adapter | beside the service |
| Config | Vitest | routes against navigation entries; capability and flag names against the generated enums; message keys exist | `config/` |
| Flows | Playwright | the morning flow A1, D1, E6, D4, E7, F5; setup; upload and analysis; approve and reject; workspace switch; O14 to A6 and back; email links while signed out; A8, A9, a route whose flag is off | `apps/web/e2e/` |
| Visual | Playwright | the six designed screens against the reference at 1440 in both themes, release V1; every other screen at the test widths | `e2e/`; evidence in `reviews/<batch>/` |
| Accessibility | @axe-core/playwright | every screen and state: no serious or critical violation | `e2e/` |

Test titles carry the screen ID [MP 6.7]. Tolerance and capture settings are in 11 [02 · P13; visual-qa skill].

## 16. Performance and security

- Budgets: largest contentful paint under 2.5 s, layout shift under 0.1, under 300 KB of JavaScript per route (gzip, first visit; P147, was 200 KB) and 360 KB signed in with data (P169, measured on the live API in Phase 4), at most two stacked blurred layers [MP 6.12]. The worklist is visible within 2 s on 4G and interactions take under 200 ms [03 §12]. Until Phase 4's signed-in measure (B63), the gate allows 305 KB for the signed-out sign-in pages (P188, `scripts/checks/signed-out-routes.json`).
- Code splitting: one chunk per route; stores load with their routes (section 6.3); MapLibre, the toolbar and large panels load on demand. A per-route size check runs in CI; its tool is chosen at step 2.1 (inferred).
- Fonts through next/font/local, no asset from a CDN, no call to a third party from the browser [ADR 0003].
- Headers: a strict content security policy (scripts from the origin or with a nonce, `connect-src 'self'`, `frame-ancestors 'none'`), strict transport security, `nosniff` and a referrer policy; the exact policy is set at step 2.1 [MP 6.9]. Images come from the origin and from `blob:`, which J20's preview of a logo not yet saved needs (1C); nothing else.
- Email HTML (F3, F5) is sanitised at read on both sides: the API returns it sanitised on an allow-list with inline styles stripped, and one kit component, `SafeEmailBody` (`components/ui`; P132), sanitises it again with DOMPurify (P131, in `lib/email-html`), drops scripts, handlers, remote images and active links, and shows it in a sandboxed frame [0010 · F5-Q5]. The frame allows neither scripts nor the page's origin (inferred). F7's held mail arrives as its text part only and shows as text, never as HTML [0010 · F5-Q5; P66]. No other code uses `dangerouslySetInnerHTML` or `srcdoc` [MP 6.9].
- No token in the browser: cookies are httpOnly and only the forwarder adds the bearer [ADR 0005]. No workspace data in local storage, session storage or IndexedDB; the theme and the toolbar are their only users, without workspace data [ADR 0004]. Unsent drafts are the exception: tab-scoped session storage under [0009 · C14] (P35).

## 17. Lint rules

The lint rules L1 to L16 and the build checks beside them are in [06d-frontend-lint-rules.md](06d-frontend-lint-rules.md), moved there in the ADR 0010 approval pass to keep this file under about 400 lines.

## 18. Open questions

Answered and removed: Q1 and Q8 [0009 · C13], Q3 [0009 · C4], Q5 [F2] and Q9 [0009 · C12]. Approved on 19 Nov 2026: Q2, an organisation admin with no membership goes to first-time setup (B1), anyone else sees Access denied (A8) naming their admin (P30; 0009 · C4); Q6, unsent drafts in tab-scoped session storage under 0009 · C14 (P35); Q13, Sentry's hosted service receives SaaS error reports, scrubbed, and self-hosted installs keep errors local (P38); Q14, plural segments for collections only, and features never import each other, with shared code in `components/` or `lib/` (P39). Answered in step 1C: Q19, by the B4 spec; Q4 by P53, as this document assumed: organisation and account pages show the last workspace's rail with Settings current, and the settings menu. The rest keep their numbers.

Settled by ADR 0010 (accepted 20 Nov 2026), each answer by its memo ID:
- **Q20 · ADR 0010 (rule 1):** a single-owner overlay lives in its feature, mounted from its public entry; O6 and O7 live in `components/overlays`, with their store in `lib/approvals` (§2.2).
- **Q21 · ADR 0010:** A8 names a workspace's admins through C5 only to a current member of it; anyone else reads "your admin"; no new definer function, revisited with B26 (§3.3).
- **Q22 · ADR 0010 (rule 6):** `required_roles` sits in the 403 problem+json; the guard requests the page's main data once; another tenant's resource answers 404 (§3.3, §6.2).
- **Q25 · ADR 0010:** drafts are keyed by user, scope (workspace, organisation or none) and form, cleared on send; passwords, tokens and mailbox credentials never enter one (§5).

| # | Question | This document assumes | For |
| --- | --- | --- | --- |
| Q7 | How the browser learns the session's expiry | a session status handler that never renews the session, plus an expiry header on forwarded answers; ADR 0010 reads `limitAt` the same way (O14-Q3) | approved as P145 on 22 Nov 2026 (ADR 0014, decision 13) |
| Q10 | The flag names in 06b are proposed; capability names now match 07b | the API's tier defaults use 06b's flag names, published as an enum like capabilities | contract, step 2.5 |
| Q11 | The API builds the email links | one list of route patterns, generated from the navigation config into `packages/contracts` | step 2.5 |
| Q12 | Once A2 to A5 and A7 are Keycloak pages, M1 needs a route that starts the invitation flow. M2 and M3 are Keycloak's [0009 · C15] | settled with P2's theme work | Phase 4 [02 · P2] |
| Q15 | Zod schemas: hand-written and checked against the generated types, or generated from the contract | hand-written, checked at compile time | step 2.5 |
| Q16 | M5's link has no group page in the MVP, as D6 is V1 | E6 of the latest run, filtered to the group | M5 spec |
| Q17 | The badge cannot be hidden [F5], yet the designed screens must match the reference [MP 3] | the pixel diff masks the badge's box; captures hide the toolbar | test plan (11) |
| Q18 | J1 shows a theme, but `/v1/me` has none | kept per browser by next-themes | contract, step 2.5 |
| Q23 | How an unmatched address renders inside the frame, since the root `not-found.tsx` sits outside `(app)` | a catch-all route under each layout calls `notFound()`; the root one uses the card layout | step 2.4, with the documentation check |
| Q24 | What A1 reads before sign-in, 06b's "public deployment settings": the company sign-in switch and the Service status and Privacy links | fixtures in Phase 3; the Keycloak theme's settings once Keycloak serves A1 | Phase 4, with P2's theme work |

Done on approval: [MP 5], `docs/design/components.md` and the `build-screen` skill now name `[workspaceId]`, capabilities and flags in `config/`, and Tailwind; the skeleton folder is `(app)/w/[workspaceId]` [F1; F3; ADR 0008].
