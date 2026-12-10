# ADR 0020 · The email agent (batch 3.4)

- **Status:** accepted by the user on 27 Nov 2026, with the batch 3.4 report and P208 to P228 as recommended (02c §14; `reviews/3.4/report.md`).
- **Scope:**
  - the first fixes carried from 3.3: B77; B76's N3 and N5; P196, P200, P201, P206; O11's exit motion and head; a Card `nested` variant;
  - F1 to F4 and F6 to F8, and O6, with O7 opened from the new screens.
  - The user said "go" on 26 Nov 2026 and chose to build it in the same session. No new package.
- **Routing (ADR 0002, revised 26 Nov 2026):** every builder ran on Sonnet 5.5, one screen or overlay per run. The contract keeper and the reviewers ran on Opus.

## Decisions

1. **Held mail is text only, everywhere (P66).**
   - F7 shows the masked `body_text` in a `pre`, never as HTML, and parses nothing.
   - Outside F7, a held email's subject is masked and its body is not shown. F3's title for it is fixed copy.
   - Release is withheld, and disabled in the web too, when any attachment is infected; the API answers 409 (P211).
2. **Email HTML reaches the screen only through `SafeEmailBody`** (DOMPurify, text tags, a sandboxed frame). It gains `tabbable`, so O6's focus trap is not caught by the frame (P225).
3. **An external send always asks O6.** The decision hooks of F5 and F3 open O6 when any recipient is external, not by the reply's kind. E7's `useWaitingDecisions.approve` refuses an external reply itself. O6 decides on the hash of the message it showed. Live external sends stay blocked until V1's flag (P228).
4. **O6's code is shared** (`components/overlays/confirm-send*`, `lib/approvals`), since F5, F3 and E7 all open it (P224).
5. **One mock offers an approval to another** through `lib/approvals/mocks/requested-approvals.ts`, so a complaint sent for approval on F8 shows under E7's "Waiting for others" (P222).
6. **O11 loads on demand** (B77). The layout holds `UploadProgressSlot`, which loads O11's host once the tab makes an uploads store.
7. **A refused field takes focus once the errors are drawn,** waiting up to ten frames (O12's `focusFirstInvalid`). One frame was too few on a busy machine.
8. **The CSV export guards formulas:** a cell starting with `=`, `+`, `-`, `@`, a tab or a carriage return is prefixed with an apostrophe. A cell holding a quote, a comma or a line break is quoted. The answer must be `text/csv`.
9. **A contract value that names a role comes from the generated enum** (`agentRunWaitingOnValues`), never from text written in the web, so the lint's ban on role names stays whole.
10. **The contract** gains 20 paths and 35 schemas, all additive: emails, mailboxes, agent runs and their rerun, audit, jobs, sent replies and their export, quarantine, complaints, and an approval's outgoing message. The points no source settles are P208 to P213.

## Approved with the report, 27 Nov 2026

- **P208 to P213:** the contract's open points.
- **P214 to P225:** choices made while building where a spec was silent or two sources differed.
- **P226 to P228:** the security review's points that need a decision.

## Consequences

- A new screen that shows mail uses `SafeEmailBody` for HTML and `displayName` for every name, subject and file from outside.
- A held email never shows its body or unmasked subject outside F7.
- A new way to approve an external reply goes through O6.
- A mock that asks another feature's mock to show an item uses `lib/approvals/mocks` or a module like it, never the other feature's files.
