# Frontend lint rules

Section 17 of [06-frontend-architecture.md](06-frontend-architecture.md), moved here in the ADR 0010 approval pass (20 Nov 2026) so 06 stays under about 400 lines. The rules are unchanged except where a row cites ADR 0010. Sources in brackets use the tags of 06, line 5.

The repository's rule checks, run by the after-edit hook, cover comments, sizes, `any` and copy words, and L13 to L15 below; ESLint holds the rest from step 2.1 [MP 9.3; ADR 0008]:

| # | Rule | Holds |
| --- | --- | --- |
| L1 | Folder boundaries as in 06 §2.3 | [MP 6.3] |
| L2 | `axios` only in `lib/http`; `lib/http` only in `*.http.ts` | [ADR 0004] |
| L3 | Mock code (`*.mock.ts`, `mocks/`, `lib/mock`) only in mock files, tests, service indexes and `dev/`; `dev/` only in the root layout's development loader | [F5] |
| L4 | Features never import each other; code used by two features moves to `components/` or `lib/` (P39). A route reaches a feature only through its public entry, `index.ts`, and the check fails a deeper import of another feature [0010 · R1; 06 Q20] | 06 §2.2 |
| L5 | Route files import components, providers and feature public entries only, and read nothing but their params | [MP 6.3; 0010 · R1] |
| L6 | No module-level Zustand store outside `dev/`; `createStore` only inside a factory | [F2] |
| L7 | No comparison with a role value | [F3; 0009 · C13] |
| L8 | No `localStorage`, `sessionStorage` or `indexedDB` outside the theme setup, `dev/` and the drafts store (P35) | [ADR 0004; 0009 · C14] |
| L9 | No `fetch` or `EventSource` outside `lib/realtime`, `lib/errors` (the error tunnel) and `app/api`; no `Authorization` header in browser code | [MP 6.3; ADR 0004; ADR 0005; 0009 · C16] |
| L10 | No `dangerouslySetInnerHTML` and no `srcdoc` outside `SafeEmailBody`, which shows email HTML in a sandboxed frame (inferred) | [MP 6.9; 0010 · F5-Q5] |
| L11 | No literal copy in markup, and no hand-typed internal path: message keys and `hrefFor` only | [MP 4]; 06 §3.2 |
| L12 | `no-console`; no `any`; strict TypeScript | [MP 6.6; MP 6.8] |
| L13 | CSS files only in `src/styles/`; logical utilities only: `ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`, `text-end` | [ADR 0008; MP 6.5] |
| L14 | No literal colour, size or duration in a class string, arbitrary values included; `var(--…)` is allowed | [ADR 0008] |
| L15 | No important modifier and no `!important`; no inline style except computed chart geometry | [ADR 0008; MP 6.5] |
| L16 | Class order and unknown classes, through a Tailwind ESLint plugin chosen at step 2.1 | [ADR 0008] |

Build checks sit beside them: the live bundle holds no mock or toolbar module, and a mock build refuses a real API address or secret [F5].
