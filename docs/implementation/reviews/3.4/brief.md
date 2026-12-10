# Batch 3.4 · the brief: the email agent

Started on 26 Nov 2026, on the user's "go", in the same session as 3.3 (the user chose "Do it here"). The plan's row is 10 §4.

It builds:
- the first fixes carried from 3.3: B77; B76's N3 and N5; O11's exit motion and head; P196, P200, P201; P206's variant; a Card `nested` variant;
- F1 Email agent overview, F2 Emails, F3 Email run, F4 Processing queue, F6 Sent replies, F7 Quarantine and F8 Complaints;
- the overlays O6 Confirm external send and O7 Reject with reason. O7 was built in 3.1 and gains the F8 and F7 openers this batch needs.

It is done when:
- every acceptance criterion of those specs passes, and every state is reachable through the scenario switcher;
- the six widths behave as each §10 says;
- held mail shows as text only (P66), and every reply action reaches its state;
- the design and security reviews (email HTML) have no open failure.

## Model routing (ADR 0002, revised 26 Nov 2026)

- Builders run on Sonnet 5.5, one screen or overlay per run, at medium effort. 10 §4's "Opus for F3 and F7" gives way to this (approved with 3.3).
- The contract keeper and the reviewers run on Opus.
- The lead (Opus) writes the brief, the data layers shared by several screens, and the fixes. It also integrates, reviews and reports.

## Read first

- `CLAUDE.md`; the skills `build-screen`, `mock-api`, `ui-kit`.
- Your spec in full.
- `reviews/3.3/brief.md`, section "Built in wave 0" (B69 chunks, B70 in place, B73 icons, `pathSegment`, `displayName`), and `reviews/3.1/brief.md`, sections "Rules that matter most here", "What you may not do" and "Checks before you report".
- F5 as built is the model: `features/email-agent` (`replies-service`, the reply store, `safe-email-body`, the figure links, O7 from the page), its e2e files, and E7 in `features/approvals`.

## Who owns what

One run per screen, at most two at a time. Paths are under `apps/web/src/` unless they say otherwise.

| Run | Owns |
| --- | --- |
| W37 · contract (Opus) | `packages/contracts/**`: the paths and schemas below |
| Lead | The first fixes; `features/email-agent` shared data (emails, agent runs, mailboxes, the email words), shared by F1, F2 and F3 |
| One Sonnet run per screen | Its route page, its parts in `features/email-agent` (F7 and F8 too), its service if no other screen reads it, its keys in `messages/en/email-agent.json` (Edit tool only), its variant labels in `dev.json` (Edit tool only), its `e2e/<id>-*` |

## The paths the specs read

- **F1:** `GET …/emails/summary?day=`, `GET …/mailboxes`.
- **F2:** `GET …/emails?type=&state=&day=&limit=&cursor=`.
- **F3:** `GET …/emails/{emailId}`, `GET …/agent-runs/{runId}`, `POST …/agent-runs/{runId}/rerun`, `GET …/audit?actor=agent:{runId}&limit=5`.
- **F4:** `GET …/jobs?state=&limit=&cursor=`, `GET …/jobs/summary`, `POST …/jobs/{id}/retry`.
- **F6:** `GET …/replies?state=sent&release=&kind=&day=&limit=&cursor=`, `GET …/replies/export?release=&kind=&day=`.
- **F7:** `GET …/quarantine`, `GET …/quarantine/{emailId}`, `POST …/release`, `POST …/allow-sender`, `DELETE …/quarantine/{emailId}`.
- **F8:** `GET …/complaints`, `GET …/complaints/{complaintId}`, `POST …/send-for-approval`, `PATCH …/replies/{replyId}`.
- **O6:** `GET …/approvals/{approvalId}/outgoing`, and the existing decision.

## Rules that matter most here

- **Held mail is text only (P66).** A quarantined email's body shows masked, as plain text, never HTML; an infected attachment is never released.
- **Email HTML goes only through `components/ui/safe-email-body`** (sanitised, sandboxed), as F5 does. No `dangerouslySetInnerHTML`.
- **Everything as in 3.3:**
  - B69: every dialog and menu loads through `useOpenedPart` or `useArmedPart`.
  - B70: `FailedInPlace` for 403 and 404.
  - B73: glyph exports.
  - Every API path segment through `pathSegment`, and a name from another person through `displayName`.
  - Filters in the address.
  - Mock only.
- Keep the machine light: `vitest --maxWorkers=2`, at most one mock build per run, your own dist folder and port, `tsconfig.json` restored after a build, and no `js-budget.mjs` or `live-build-check.mjs` (the lead runs them).
- Use single commands, not compound ones. If a command needs a permission prompt, do not wait: do it another way and name it.

## Report, under 300 words

Your files and the shared files you touched, kit changes, test counts, criteria with no test and why, decisions with options and a recommendation, unclear sources, shell edits, and denied commands.
