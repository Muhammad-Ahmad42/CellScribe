# Batch 3.4 · security review

Read-only review of the email agent on 26 Nov 2026 by the security reviewer. The lead saved its report here. The "Status" lines record what was done: the web fixes by run W47, the contract by the lead. No failure is open.

**Verdict: 1 failure, 5 warnings, 6 notes.**

## Fail

**F1. A held email's subject reaches F2 and F3 unmasked, and F3 puts it in the document title (P66).**
- F7 masks the subject for everyone (`schemas/quarantined-email.yaml`). The same email's subject is "as sent" in `schemas/email-list-item.yaml` and `schemas/email.yaml`.
- F3 shows it (`email-run-message.tsx`) and writes it into `document.title` (`email-run-held.tsx`), so it reaches the browser's history too.
- Fix: the subject is masked whenever `hold` is set, in both schemas and the fixtures. A held email gets a fixed document title on F3.
- Status: fixed. The contract masks the subject while `hold` is set (`email-list-item.yaml`, `email.yaml`); the mocks mask it (`mocks/held-subject.ts`), and F3's title for a held email is "Held email · CellScribe", with tests.

## Warn

- **W1.** O6 names a recipient by its label, not its address (`components/overlays/send-people.tsx`). O6 §6 wants "an address as written". Show `address` when it is set. Status: fixed.
- **W2.** O6 cannot show everything that is sent.
  - The sanitiser turns links into plain text, so the approver never sees where a link points.
  - The `body.text` alternative is hashed and sent but never shown.
  - Status: decision P226.
- **W3.** Allow-sender runs on one press with no confirm.
  - The contract allows "address or domain" and does not say which address the gate checked.
  - It is offered on an email that failed authentication.
  - The toast shows the email's address, not the pattern the API added.
  - Status: the toast now names the pattern added; the rest is decision P227.
- **W4.** The CSV formula guard misses cells that start with a tab or `\r`, and a cell holding `\r` is not quoted (`replies-export.yaml`, `mocks/sent-replies-csv.ts`). Status: fixed in the mock and the contract's description, with tests.
- **W5.** `displayName` is missing on untrusted strings in F3 (`email-run-message`, `email-run-header`), F5 (`incoming-email-card`), F8 (`complaint-message-card`, `complaint-draft-card`), F4 (`files-in-progress-rows`), and the recipient lines (`run-recipients`, `recipient-line`). Status: fixed.

## Note

- **N1.** Release depends only on `allowed_actions`. Also disable it when any attachment's verdict is `infected`. Status: fixed.
- **N2.** F3 renders `email.body` whenever it is set. Also hide it while `hold` is set. Status: fixed.
- **N3.** `?email=` and `?complaint=` accept any string. Parse them as UUIDs. Status: fixed (`lib/uuid-query.ts`).
- **N4.** O6 routing goes by `kind`, not by any recipient with `external: true`, and on E7 the guard sits in the panel, not in `useWaitingDecisions.approve`. Move the guard into the hook and test for an external recipient. Status: fixed (`lib/external-recipients.ts`; `useWaitingDecisions.approve` refuses an external reply itself).
- **N5.** `lib/external-sends` still blocks every live external send. Its comment says "until batch 3.4". It fails closed. Status: decision P228.
- **N6.** The export saves the blob without checking `text/csv`. F8's draft keeps the server's text in session storage, within P35; check it is cleared once the reply is sent for approval. Status: both fixed; the draft clearing has no test yet.

## Checked and clean

- **Held mail on F7:** text in a `pre` only. The schema has no HTML field, and the contract forbids extra properties. A 409 `quarantine-infected` gets its own toast and a reload. Attachments are not links.
- **Email HTML:** no `dangerouslySetInnerHTML` or `innerHTML`. Bodies render only in `SafeEmailBody`: DOMPurify with text tags and no attributes, in an iframe with `sandbox=""`, `no-referrer` and `default-src 'none'`. `tabbable` only removes the frame from the tab order.
- **O6:**
  - The hash sent is the one shown, and every opener passes it.
  - A 412 reads the message again; 409, 404 and 403 close the dialog.
  - Approve is blocked while a figure is held.
  - Escape and close are refused while it sends.
- **Writes:** one key per press, reused on retry; double presses merge; 409, 404, 403 and 429 are mapped. Delete confirms with O13 first, and withheld reasons are shown.
- **Export:** the file name is checked, the object URL is revoked on the next task, and error blobs are read back as problems.
- **Paths:** every new `*.http.ts` uses `pathSegment`, job links stay in the current workspace, and permission checks use capabilities only.
- **First fixes:** `cleanExclude` and `uploads-presence` are clean.
