# Source index

Step 0.1 · written 19 Nov 2026 · covers everything in `docs/sources/` and `reference/`.

The originals in this folder and in `reference/design/` are read-only. The Markdown copies in `markdown/` are generated; to change one, run the converter again.

## How the sources rank

1. The latest instruction in chat, then the decisions in `docs/implementation/02-conflicts-and-decisions.md` and `docs/implementation/adr/`.
2. **Look and feel:** the design export. It overrides any earlier palette or token list.
3. **Scope and behaviour**, in this order: Screen Inventory → Product plan → System Architecture → Database and Interface Design → requirement documents → master design instruction.

`CELLSCRIBE_MASTER_PROMPT.md` in the project root holds the working rules. It was amended on 19 Nov 2026 (Zustand and Axios).

## Files received

| File | What it is | Rank | Size | Markdown copy |
| --- | --- | --- | --- | --- |
| [Screen Inventory and Page Map](<CellScribe — Screen Inventory and Page Map.docx>) | 89 screens in groups A to K, 16 overlays, 10 emails, 11 shared states, the roles, a release scope check, 11 open decisions and 6 corrections to the earlier design | Scope 1 | 486 KB | [screen-inventory-and-page-map.md](markdown/screen-inventory-and-page-map.md) |
| [Product Functionality Plan & Email-Triggered Agent](<CellScribe — Product Functionality Plan & Email-Triggered Agent.docx>) | 41 functions by release (15 MVP, 20 V1, 6 V2), the email agent (seven email types, release rules, guardrails, autonomy levels), the field app, roadmap, packaging and risks | Scope 2 | 488 KB | [product-functionality-plan-and-email-triggered-agent.md](markdown/product-functionality-plan-and-email-triggered-agent.md) |
| [System Architecture](<CellScribe — System Architecture.docx>) | 15 key decisions, runtime services, modules, data flows, agent states and tools, integrations, deployment, security and roles, quality targets, operations, licences | Scope 3 | 570 KB | [system-architecture.md](markdown/system-architecture.md) |
| [Database & Interface Design](<CellScribe — Database & Interface Design.docx>) | Stores and tenancy, 72 tables in 11 schemas with the core DDL, the KPI fact model, API conventions and endpoints, webhooks, the MCP server, web and field app UX, user flows, design system notes | Scope 4 | 466 KB | [database-and-interface-design.md](markdown/database-and-interface-design.md) |
| `reference/design/CellScribe — Design foundation.html` | The design export, theme "Midnight glass": 6 designed screens and 10 foundation boards (see below) | Look and feel 1 | 10.9 MB | Extracted in step 0.2: see [docs/design/README.md](../design/README.md) |

All four documents are dated 18 Nov 2026.

## Expected but not received

| Source | Named in | Effect |
| --- | --- | --- |
| Master design instruction (UX rules, design phases, documentation list) | Master prompt, Screen Inventory | Its UX rules, accessibility rules and documentation list are still in force, but only the parts the Screen Inventory quotes can be applied |
| Requirement documents: "AI Telecom KPI Assistant Requirements" (short and full), "Telecom KPI Copilot Assignment and Slide Outline" | Master prompt, Product plan | Rank 5 for scope. The Product plan already summarises them |
| Pitch decks: "CellScribe Pitch Deck", "CellScribe Deck (10 slides)", "CellScribe RF Copilot deck" | Master prompt, Product plan | Background only |
| The sample KPI workbook (956 cells; a Day sheet of 67 columns and an Hourly sheet of 50) | Product plan, Database and Interface Design | Not on the expected list, but it would give real column names and values for the mock fixtures and the intake module |
| The green reference image | Screen Inventory | Superseded by the export's palette; not needed |

## Markdown copies

Made by `scripts/sources/docx_to_markdown.py`, which uses only the Python standard library. Neither `uvx` nor `pandoc` is installed on this machine, so nothing was installed.

```
python3 scripts/sources/docx_to_markdown.py docs/sources docs/sources/markdown
```

| Markdown file | Lines | Headings | Tables (rows) | Links | Diagrams | Code blocks | Words kept |
| --- | --- | --- | --- | --- | --- | --- | --- |
| screen-inventory-and-page-map.md | 381 | 31 of 31 | 21 of 21 (187) | 0 of 0 | 2 of 2 | 0 | 6,049 of 6,049 |
| product-functionality-plan-and-email-triggered-agent.md | 497 | 24 of 24 | 17 of 17 (165) | 89 of 89 | 3 of 3 | 1 | 7,407 of 7,407 |
| system-architecture.md | 450 | 23 of 23 | 16 of 16 (191) | 39 of 39 | 4 of 4 | 0 | 5,877 of 5,877 |
| database-and-interface-design.md | 1,130 | 67 of 67 | 17 of 17 (206) | 23 of 23 | 4 of 4 | 15 | 9,969 of 9,969 |

Kept: headings, paragraphs, bulleted lists, numbered steps, tables, links with their addresses, code blocks with their line breaks, and every diagram as a PNG. Not kept: bold and italic, merged table cells and page layout. Each file starts with a line naming its original and the first 16 characters of that file's SHA-256.

## Diagrams

Saved under `markdown/media/<document>/`. Every one is 1,344 px wide.

| Document | File | Shows |
| --- | --- | --- |
| Screen Inventory | image1.png | Screen counts by group and release |
| Screen Inventory | image2.png | The page map: 89 screens in 17 areas |
| Product plan | image1.png | The email agent flow: 3 decisions, 3 side paths |
| Product plan | image2.png | The architecture: 6 layers plus a trust layer |
| Product plan | image3.png | The roadmap: 4 phases, 3 gates |
| System Architecture | image1.png | System context: 4 user groups, 11 outside systems |
| System Architecture | image2.png | Containers: the main path of work through one server |
| System Architecture | image3.png | The daily report flow: 6 participants, 3 jobs |
| System Architecture | image4.png | Deployment: SaaS and self-hosted, one release |
| Database and Interface Design | image1.png | The domain model: 18 core tables across 7 modules |
| Database and Interface Design | image2.png | The site map: 8 areas |
| Database and Interface Design | image3.png | The worklist desktop wireframe |
| Database and Interface Design | image4.png | The field app: visit, session and results screens |

## The design export

One HTML file. It is a bundle inside a bundle: a loader script unpacks 16 compressed pages, and each page is itself a bundle that carries its own markup, styles, fonts and scripts. It needs no network: React 18.3.1 and the prototype runtime are embedded.

| Board | Kind | Size | Prototype settings |
| --- | --- | --- | --- |
| A1 · Sign in | Screen | 1440 × 900 | Background: Image or White. State: Default or Wrong password |
| D1 · Home | Screen | 1440 × 960 | Background |
| E6 · Analysis results | Screen | 1440 × 1580 | Background |
| D4 · Issue analysis | Screen | 1440 × 1720 | Background. Dialog: None or Reject the note |
| E7 · Approvals | Screen | 1440 × 1040 | Background. Three tabs and a reject dialog, opened by clicking |
| F5 · Reply review | Screen | 1440 × 1220 | Background. State: Waiting for you or Approved and sent. A reject dialog, opened by clicking |
| Colour | Foundation | 1440 × 1260 | Theme: dark or light |
| Type | Foundation | 1440 × 1440 | Theme |
| Spacing, shape and layout | Foundation | 1440 × 1320 | Theme |
| Glass | Foundation | 1440 × 1100 | Theme |
| Buttons | Foundation | 1440 × 1240 | Theme |
| Inputs | Foundation | 1440 × 1280 | Theme |
| Cards | Foundation | 1440 × 1400 | Theme |
| Tables | Foundation | 1440 × 1160 | Theme |
| Dialogs and feedback | Foundation | 1440 × 1400 | Theme |
| Navigation | Foundation | 1440 × 1740 | Theme |

What each page carries:

- **The shared stylesheet** (`cs-foundation.css` in the master prompt): 397 lines, identical in all 16 pages. It holds both token sets and every `cs-` component class.
- **Screen-only styles:** each screen adds a few local classes that are not in the shared stylesheet (`fig`, `src`, `ev`, `rk`, `ap-ic`, `rule`, `fref`, `frow`, `step`, and the heatmap cells `hm0` to `hm3`).
- **The background image:** one JPEG of 279 KB, embedded in the six screens and the Colour board. It does not need to be supplied again.
- **Fonts:** 18 WOFF2 files for Inter (400, 500, 600), JetBrains Mono (400, 500) and Noto Sans Arabic (400, 500, 600). They are the per-script pieces a font CDN serves, so some families may be incomplete.
- **Prototype markup to strip in step 0.2:** `{{…}}` values, `<sc-if>`, `sc-camel-…` attributes, the `<x-dc>` and `<helmet>` wrappers, `sc-raw-table` elements and the property script on each page.

The six screens link to each other as the morning flow: Sign in → Home → Analysis results → Issue analysis, and Home → Approvals → Reply review.

## Counts checked against the Screen Inventory

| Item | Master prompt | Counted from the inventory tables |
| --- | --- | --- |
| Screens | 89: 53 MVP, 31 V1, 5 V2 | 89: 53 MVP, 31 V1, 5 V2 |
| Screens waiting for a decision | 6 | 6 (landing page, product overview, self sign-up, cases, MSP portfolio, model quality) |
| Overlays | 16, plus global search | 16 (O1 to O16), plus global search |
| Emails | 10 | 10 (M1 to M10) |
| Shared states | 11 | 11 |
| Open decisions | 11 | 11 |
| Designed screens | 6 | 6 (A1, D1, E6, D4, E7, F5) |
| Foundation boards | 10 | 10 |
