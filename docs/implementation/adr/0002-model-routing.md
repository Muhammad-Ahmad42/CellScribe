# ADR 0002 · Three-model routing

- **Status:** accepted. The policy is the user's instruction of 19 Nov 2026 (section 9.9 of the master prompt). Revised the same day on the user's instruction: Fable is used sparingly, for architecture and major decisions only, and Opus runs the main thread. Revised on 26 Nov 2026 on the user's instruction, to cut token use: the `frontend-builder` runs on Sonnet 5.5, one screen or component per run; effort is set per agent; each batch starts in a new session (see "Effort and context").
- **Scope:** every phase from Phase 1 on.

## Policy in brief

| Model | Role | Owns |
| --- | --- | --- |
| Opus 5.5 (`claude-opus-5-5`) | Lead development engineer; runs the main thread | Analysis, planning documents, orchestration, specs, substantial implementation, schema and migrations, integrations, hard debugging, refactoring, critical reviews |
| Fable 5.2 (`claude-fable-5-2`) | Architect, consulted sparingly | Architecture and major technical decisions only, in short consultations |
| Sonnet 5.5 (`claude-sonnet-5-5`) | Fast implementation engineer | Single screens and components, routine styling, standard endpoints, routine queries, tests, small fixes, documentation |

No other model is used. A missing model is never replaced silently: the work stops and the user is told.

## How a Fable consultation works

1. Opus writes a self-contained brief: the questions, the options for each, a recommendation, the decisions already settled, and the few files Fable may open if the brief is not enough.
2. The `architect` subagent (Fable 5.2, read-only) returns a decision memo: for each question the decision, why, and the risk or follow-up. It writes no files.
3. Opus records the decisions in an ADR and in the decisions file, and plans and builds to them. Architecture decisions stay "proposed" until the user approves the step they belong to.

One consultation per step that has open architectural questions. Another only to escalate a problem Opus could not resolve.

## Mapping

| Who | Default model | May also run on | Why |
| --- | --- | --- | --- |
| Main thread | Opus 5.5 | — | Set by the user on 19 Nov 2026 |
| `architect` | Fable 5.2 | — | The only agent on Fable |
| `source-analyst` | Opus 5.5 | — | Analysis is Opus work under the revised policy |
| `spec-writer` | Opus 5.5 | Sonnet 5.5 for simple derived items (system pages, plain forms, emails) | Specs for designed and data-heavy screens need judgement across sources |
| `frontend-builder` | Sonnet 5.5 (since 26 Nov 2026) | Opus 5.5, named in the call, for foundation, kit, shell or data-layer work | Each run builds one screen or component to a clear spec; Opus builders were half of the token cost of batches 3.1 to 3.2 |
| `backend-builder` | Opus 5.5 | Sonnet 5.5 for standard endpoints and CRUD | Schema, migrations, analysis, AI, agent and workflow are complex |
| `api-contract-keeper` | Opus 5.5 | — | The contract crosses every module |
| `design-reviewer` | Opus 5.5 | — | Review of critical work |
| `security-reviewer` | Opus 5.5 | — | A finding that questions the architecture goes to the architect |
| `design-extractor` | Sonnet 5.5 | — | Scripted, repeatable extraction |
| `qa-engineer` | Sonnet 5.5 | Opus 5.5 for a hard failure it cannot explain | Unit, flow and accessibility tests |
| `media-curator` | Sonnet 5.5 | — | Routine sourcing and processing |
| Built-in agent types | Named in each call | — | Only `fable` (architecture questions only), `opus` or `sonnet` |

## Routing by phase

| Phase | Fable (short consultations) | Opus | Sonnet |
| --- | --- | --- | --- |
| 1 Plan | The architecture questions of 1B, and of 1D if any | All analysis and plan documents, specs of designed and data-heavy screens, review of every spec group | Specs of simple derived items |
| 2 Frontend foundation | Only if an architecture question arises | Scaffold, tokens and themes, complex kit parts, shell, data layer | Simple kit components, gallery entries, tests |
| 3 Screens | Only to escalate | The six designed screens (built), cross-module parts, reviews | Screens and components, one per builder run (since 26 Nov 2026), tests, message files |
| 4 Backend foundation | One consultation on the schema and security questions still open | Scaffold, schema, migrations, security, queue, live updates | Seed data, routine tests |
| 5 Backend modules | Only to escalate | Intake, normalisation, analysis, AI, agent, workflow, delivery | Standard endpoints, administration lists, tests |
| 6 to 8 | Integration and release architecture, if open | Integration, performance, security fixes | Routine fixes, tests, documentation |

## How it is applied

- Each subagent definition in `.claude/agents/` pins the full model ID, so a moving alias cannot change it.
- A per-call override uses the Agent tool's `model` value (`fable`, `opus` or `sonnet`). Those aliases resolve to the three versions today; if one moves to a newer version, overrides stop until this ADR is updated.
- Every subagent report starts with the model it ran on. The batch report lists which model did which part and who reviewed it.
- Review is by a different run than the one that built the work: Opus reviews Sonnet's and Opus's work; the architect is asked only when a review finds an architectural problem.

## Effort and context

Set on 26 Nov 2026, on the user's instruction.

| Who | Effort | Where it is set |
| --- | --- | --- |
| Main thread | `high` | The session's effort in the app |
| `frontend-builder`, `backend-builder`, `qa-engineer` | `medium` | The `effort` field of the agent file |
| `design-extractor` | `low` | The `effort` field of the agent file |
| Every other agent | No `effort` field: an Opus agent runs at the session's level, a Sonnet or Fable agent at its model's default | — |

- Each `frontend-builder` run builds one screen or component, so its context stays small.
- Each batch starts in a new session from a short brief: `PROGRESS.md`, the batch brief and the specs it lists. The session that finished the previous batch does not carry on into the next.

## Options not taken yet

Both need the user's yes:

1. A guard hook on the Agent tool that blocks any subagent call without one of the three models.
2. `availableModels` in the project settings, limiting the model picker to the three.

## Record

- 19 Nov 2026, first mapping: Fable ran the main thread and the source analysis. The sources digest and the data model mapping of step 1A were Fable runs of about 430,000 tokens each.
- 19 Nov 2026, revision: the user asked to reduce Fable's use to architecture and decisions only. Opus took over the main thread and the analysis.
- 26 Nov 2026, revision: measured on the session that built batches 3.1 to 3.2 (20 to 26 Nov 2026), at API list prices, Opus 5.5 was 95 % of the token cost: the Opus `frontend-builder` runs 50 %, the main thread 26 %. The main thread re-read 476,000 tokens per call on average, and the main thread and most agents ran at `xhigh`. The user approved the `frontend-builder` on Sonnet 5.5, one screen or component per run, effort per agent, and a new session per batch.

## Consequences

- Fable's cost is limited to short consultations; planning and implementation run on Opus and Sonnet.
- A brief for Fable must be self-contained, so that the consultation reads little.
- A brief for Opus or Sonnet must carry the decisions it depends on, because neither may fill a gap with an architectural choice.
