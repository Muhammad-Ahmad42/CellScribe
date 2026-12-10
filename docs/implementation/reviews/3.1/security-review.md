# Batch 3.1 · security review, first pass

Reviewed 23 Nov 2026 by the security-reviewer agent, from the working tree. **Not passed:** 2 blocking, 6 should fix. No API exists, so nothing is remotely exploitable today. Paths are under `apps/web/src/` unless noted.

## Blocking

1. **F5 hides part of what is approved** (release rules). `features/email-agent/components/reply-text.tsx:18` skips every list block that does not directly follow a paragraph. The contract's `TextBlock` allows any order, so a leading list, or a second consecutive one, never renders: an email that steers the model into `paragraph, list, list` gets unseen text signed by `content_hash` and sent. Fix: render orphan lists; test every order.
2. **Retry approves unseen content** (release rules, `content_hash`). On a timeout the toast's Retry re-reads the store: F5 `features/email-agent/hooks/use-reply-decision.ts:46-58`; D4 `features/worklist/hooks/use-note-approve.ts:69` through `store/issue-actions.ts:28`. If a live refetch brought a new version, Retry signs the new hash with no review and no new `allowed_actions` check. It also reuses the Idempotency-Key with a different body (`lib/store/write.ts`). E7 is correct: it resends the same item. Fix: bind the approval ID and the hash at press; a changed hash shows the "changed" banner.

## Should fix

3. **Edits overwrite silently.** `lib/store/resource-writer.ts:42-45` takes If-Match from the store at save time. F5 refetches on `reply.updated`, D4 on `approval.requested` and `reset`, so an editor opened on v1 saves with "2" and the 412 never fires. F5 §9 and D4 §9 promise that banner. Tests only force it by variant. Fix: pin the version when the editor opens; advance it only after the 412 banner.
4. **A1 can put the password in the URL.** `features/account/components/sign-in-form.tsx:26` has no `method`, and React Hook Form server-renders `name="password"` (confirmed with `renderToString`). Enter before hydration submits GET `/sign-in?email=…&password=…` into history and proxy logs. Fix: `method="post"`, submit disabled until hydrated, and a test.
5. **External replies skip O6.** F5 AC5 and E7 AC6 say nothing posts until O6 confirms. `features/email-agent/components/reply-main.tsx:60` and `features/approvals/components/waiting-for-you-panel.tsx:75` post at once. O6 is batch 3.4 and the backlog has no entry. Fix: fail closed for `external_reply` outside mock builds, or a backlog entry blocking `external_sends`.
6. **Mock twins are weaker than the contract**, so tests cannot catch 2 and 3. `email-agent/mocks/replies-mock-writes.ts:83` and `worklist/services/notes-service.mock.ts:72` ignore `content_hash` (F5's also ignores status); `notes-service.mock.ts:61` ignores If-Match, and D4's edit keeps the old hash; `getReply` (`replies-service.mock.ts:25`) and `getNote` (`:53`) ignore `workspaceId`, so a two-workspace member sees North's reply under the other workspace; F5's mock edit keeps "6 of 6 match" whatever is typed. Fix: 409, 412 and 404 as the contract; a cross-workspace test.
7. **`?group=` is unvalidated.** `worklist/hooks/use-run-issues-view.ts:14` uses `parseAsString`; it reaches the request and the store key (`?group=run` collides with no group). Contract: UUID. Fix: a UUID parser.
8. **The page nonce is written into the DOM.** `lib/email-html/frame-document.ts:13-23` puts the script nonce in the `srcdoc` attribute, readable by scripts and CSS selectors; `strict-dynamic` makes it valuable. It needs an injection first. Fix: style with a `style` attribute on `<body>` and no nonce.

## Notes

- `safe-email-body.tsx:38`: no `catch`; a failed chunk leaves a blank email beside an enabled Approve. Show an error.
- Frame policy: add `form-action 'none'; base-uri 'none'`. There is no browser test of `replyUnsafeHtml` (requests, CSP violations); AC13 is jsdom only.
- `recipient-line.tsx:23`: the outside warning is hidden when the flag is off, as specified, but fails open.
- `notes-service.http.ts:23` sends an empty `If-Match`; omit it so 428 applies.
- Worklist schemas accept any string as an ID; the contract says UUID.
- Contract: `reply-update` and `note-update` lack `maxLength`; `updateReply`, `updateNote` and `labelIssueCause` state no audit event; `updateReply` does not state the link-allowlist recheck.
- `returnTo` allows any same-origin path, such as `/invitations/<token>`; A2 must need an explicit action.
- Phase 4: Keycloak may not lock unknown addresses as the mock does, making "locked" an enumeration oracle.
- B61 moves the written reject notes to session storage; weigh that against the no-workspace-data rule.
- ADR 0006 lacks a dompurify row; elect Apache-2.0.

## Passed

`returnTo`'s scheme, `//`, backslash, control-character and loop cases; credentials never in Zustand, storage or logs, email kept out of the address, autocomplete, wrong and unknown addresses answering alike; DOMPurify's allow-list with no attributes, links becoming text, `sandbox=""`, `default-src 'none'`, failing closed; buttons reflecting `allowed_actions`, reject drafts memory-only; hrefs through `hrefFor` and `targetHref`, other nuqs values enumerated; NuqsAdapter, the ground image and the preload against the CSP (by reading); dependencies pinned with integrity hashes and no install scripts; 111 targeted unit tests.

## Not checked

Playwright and a real-browser CSP; vulnerability advisories; the live build; API, RLS and the forwarder; the H1 to J pages; D1 and E6 components in depth.
