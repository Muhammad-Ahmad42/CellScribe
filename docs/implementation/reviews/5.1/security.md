# Batch 5.1 · security review · 11 Dec 2026

By the `security-reviewer` (Opus 5.5), read-only, over intake as built by the five parts: the hosted mailbox's edge (`apps/mail-edge`), the hook, the gate, quarantine and the file rules, sources and mailboxes, and uploads. It probed the code with its own scripts (the session scratchpad's `probes/`) and throwaway Testcontainers databases, started no compose stack, and touched neither port 8000 nor `aivision-db`. Every finding was then confirmed by a reproduction test that failed before the fix: 22 files, 37 tests, `tests/test_security51_*.py` and `tests/integration/test_security51_*.py`.

**First verdict: fail, 24 findings (0 critical, 3 high, 8 medium, 13 low). After the fixes: 23 fixed; M3 is fixed for every case but one, which waits for evidence from the live platform (B133).** No finding let one workspace read or change another workspace's mail, files or rules.

| # | Level | Finding | Outcome |
| --- | --- | --- | --- |
| H1 | High | Text the sender writes in the envelope sender could inject a `dmarc=pass` into the gate's authentication check (`gate/sender.py`) | **Fixed**, checked |
| H2 | High | One email could stall every workspace's jobs: the MIME limits were checked after a full parse, and the parse ran on the worker's event loop (`gate/message.py`) | **Fixed**, checked |
| H3 | High | A ZIP that starts with an end-of-central-directory record hid its contents from the scanner and from the archive limits (`detect.py`) | **Fixed**, checked |
| M1 | Medium | A DMARC pass was accepted without checking that it was for the From domain | **Fixed**, checked |
| M2 | Medium | The macro check read the content types as raw bytes and found the VBA project only by its part name | **Fixed**, checked |
| M3 | Medium | The edge signed a results field the sender planted when the platform's own field was missing or not recognised (`apps/mail-edge/src/auth-results.ts`) | **Fixed** for a planted field below the platform's; a lone field carrying the platform's ID is open (B133) |
| M4 | Medium | Mail to unknown addresses used up the one key-wide hook budget that every workspace shares | **Fixed**, checked |
| M5 | Medium | That key-wide bucket was counted before the mailbox lookup, so anyone could block every tenant's mail | **Fixed**, checked |
| M6 | Medium | The hook stored `reply-to` and `auto-submitted`, the gate read `reply_to` and `auto_submitted`, so neither signal ever fired | **Fixed**, checked |
| M7 | Medium | Support logins could read unmasked email text through `intake.mail_message.headers` | **Fixed**, checked (`p51_11`) |
| M8 | Medium | A message whose parts were never scanned could be released to the agent | **Fixed**, checked |
| L1 | Low | F7's per-method results could be forged with text in comments or in the envelope sender | **Fixed**, checked |
| L2 | Low | F7 showed spf, dkim and dmarc as "pass" when that text came from the sender | **Fixed**, checked |
| L3 | Low | Header parse errors (a deeply nested From, for one) escaped both the hook (a 500) and the gate | **Fixed**, checked |
| L4 | Low | The macro check relied on a part name and a literal string (a renamed VBA project, entity-escaped content types) | **Fixed**, checked |
| L5 | Low | Decompression and name-decoding errors escaped the type check | **Fixed**, checked |
| L6 | Low | A multipart boundary over 70 bytes gave a 500, and `replaces_load_id` could repeat without limit | **Fixed**, checked |
| L7 | Low | The upload wrote its object inside the open transaction, so a late failure left it with no row | **Fixed**, checked; a crash between the write and the commit is B137 |
| L8 | Low | A slow scan was re-sent for 24 hours and uploads had no rate limit, so one member could tie up the shared scanner | **Fixed**, checked |
| L9 | Low | Intake's file statements relied on row-level security alone, without the explicit workspace filter | **Fixed**, checked |
| L10 | Low | The gate never recorded a differing Reply-To or an Auto-Submitted header on real mail (same cause as M6) | **Fixed**, checked |
| L11 | Low | A sender who knows a future Message-ID could make the real message disappear | **Fixed**, checked |
| L12 | Low | The raw Subject was kept in the stored headers, where support could read it unmasked | **Fixed**, checked |
| L13 | Low | The escaping left other invisible characters, the Unicode tag characters among them | **Fixed**, checked |

## Fix record

Eight fixers ran in parallel on 11 Dec 2026, each owning its files: six `backend-builder`s (gate authentication, gate parsing, type detection, uploads, the hook and edge, quarantine), the `database-specialist` (`p51_11`) and the `api-contract-keeper`. All Sonnet 5.5. A `qa-engineer` then rechecked that every reproduction test passes and none was weakened. The main thread (Opus 5.5) read the results, closed the items they left between files, and reran every check.

- **H1, L1, L2.** `modules/intake/auth_results.py` reads Authentication-Results by RFC 8601: it splits only on semicolons outside nested comments and quoted strings, handles escapes, and returns nothing on an unclosed quote or comment, a stray close parenthesis or a control character, so the gate fails closed. Alignment domains must be plain host names. F7's chips use the same reader, and its overall result comes from the gate's own `authentication_passes`, so the screen and the gate cannot disagree.
- **M1.** The gate needs exactly one DMARC result other than `none`, a pass, with `header.from` equal to the From domain. A missing `header.from` or two DMARC results fail.
- **H2, L3.** A bounded pre-scan runs before any parsing and holds the message at the limits: more than twice the part limit plus twice the depth limit in boundary lines, or a part header block over 16 KiB. Parsing uses the `compat32` policy (the default policy's header parser is super-linear), addresses are read with `getaddresses`, and encoded words are decoded by a capped helper. The parse runs in a thread under a 10 s budget and holds the message with reason `time` when the budget runs out. Any parse error becomes a hold; in the hook it falls back to the stored-with-empty-fields path and answers 202.
- **H3, L5.** `detect()` refuses a file that starts with an end record. `zip_structure.check_structure` requires the first entry at offset 0, entries in increasing order with no overlap, and the end record exactly at the end, on the top-level file and on every nested archive (a nested failure is `archive_limits`). One shared list of damage errors (`archives.DAMAGED`) is caught by the type check, the archive walk and the gate's member walk. Members stored with any method other than stored or deflate are refused before they are opened.
- **M2, L4.** `modules/intake/macros.py` decodes `[Content_Types].xml` and every `.rels` part by byte-order mark or UTF-16 detection, refuses a DOCTYPE, parses with a 1 MiB cap, and refuses any content type or relationship type naming a macro-enabled part or a VBA project, wherever it is declared. clamd also blocks OLE2 macros (`OLE2BlockMacros yes`; the option was checked in the pinned image's own template).
- **M3.** The edge reads only the topmost `Authentication-Results` or `ARC-Authentication-Results` field and signs it only when its authserv-id equals `AUTHSERV_ID`, after skipping leading comments and an `i=` prefix. It never looks further down, and otherwise signs an empty value. Open: when the message holds one field carrying the platform's ID, the edge cannot tell whether the platform wrote it or the sender did. If the platform always adds its own field, a lone field is ordinary mail; if it sometimes adds none, a lone field may be planted. The reproduction test is kept as a strict expected failure (`test_security51_sender_field_alone_is_not_signed`, B133) until a header block captured from the hosted mailbox settles the platform's behaviour. The main thread accepted this deferral after the QA recheck flagged the marker as a weakening: RFC 8601 §5 requires a conforming mail server to delete any results field that claims its own authserv-id but did not come from a trusted server, so on a conforming platform a lone field carrying the platform's ID is the platform's own, and the edge is right to sign it. B133 checks that the platform conforms.
- **M4, M5.** The key-wide bucket is gone. A per-recipient limit is counted before the lookup, an unknown address answers 202 with nothing written, and a per-workspace limit is counted after the lookup (`CELLSCRIBE_HOOK_WORKSPACE_LIMIT`, replacing the key limit).
- **M6, L10, L12.** The hook stores its kept headers under underscore keys (`reply_to`, `auto_submitted`, `in_reply_to`, `list_id`), and no longer keeps the Subject. The gate fills the subject column from the raw message.
- **M7.** `p51_11` revokes support's table SELECT on `intake.mail_message` and grants every column except `body_masked` and `headers`. It reads the column list from the catalogue; the downgrade restores `p51_09`'s grant. Rows stored before the change keep their raw headers; only the grant hides them.
- **M8.** `quarantine/scanned.py` treats a hold as unscanned when it carries `scan_unavailable`, when any attachment's scan is not `clean` or its verdict is `not_checked`, or when the hold has `archive_limits` and no attachment carries that verdict (the message-level MIME limits). Release answers 409 `/problems/quarantine-not-scanned` ("Not scanned"). F7's withheld release action carries the new code `quarantine_not_scanned`, and the release statement has the same guards as a backstop. Delete stays allowed.
- **L6.** A boundary over 70 bytes is refused with the 422. A second `replaces_load_id` part, or any third part, is refused the same way.
- **L7.** The object is stored first, outside the transaction, under the new file ID. It is deleted if the idempotent step raises, commit and answer-store failures included, or if the answer was a replay or a refusal.
- **L8.** clamd ends a scan at 25 s (`MaxScanTime 25000`, read time-outs 20 s), and the scanner settings refuse a client time-out of 25 s or less. A file fails as `attempts_exhausted` on its third timed-out scan; a scanner that is down still waits 24 hours. Uploads are limited per member and per workspace each hour (`CELLSCRIBE_UPLOAD_MEMBER_LIMIT`, `CELLSCRIBE_UPLOAD_WORKSPACE_LIMIT`, no defaults; 60 and 600 in development) and answer 429 with `Retry-After`. The API loads both limits when it starts and refuses to start without them.
- **L9.** Every intake file statement adds `workspace_id = core.current_workspace()`.
- **L11.** The hook keeps the body's SHA-256 in `auth`. When a Message-ID is already stored with a different body, the new message is stored under `<sha256:…>` with its own raw key and gate job. The same body stays one row; rows stored before the change count as the same message.
- **L13.** `untrusted.is_hidden` covers every Unicode format (Cf) character, the C0 and C1 controls, U+00AD, U+180E, U+2028 to U+202E, and the variation selectors U+FE00 to U+FE0F and U+E0100 to U+E01EF. Email text shows them as `[U+XXXX]` (four or more hex digits). File names (`names.py`) now drop the same set, so the rule is defined once.

## Notes for later batches (not defects in 5.1)

- **5.7.** A thread is joined by References, which the sender writes, so the agent must not trust thread context. A released message's files are only its attachment rows with object keys, never re-extracted from the raw message.
- **The edge.** A 401 is a permanent bounce at the edge, so clock drift or a slip in key rotation loses mail (B134).
- **5.6.** Held mail does not count toward the gate's limits, so a flood of held mail sends a notice for each hold; merge them (B135).
- **Retention.** Raw messages stay until they are deleted or the 90-day bucket lifecycle removes them. `intake.purge_message_text` clears `body_masked` but not `headers` (B136).
- **Objects with no row.** A re-claimed gate job can leave an attachment object with no row, as can a crash between an upload's write and its commit; a sweep belongs in the retention job (B137).
- **Not done in the macro check** (B138): refusing OLE2-signature parts and embedded OLE or ActiveX binaries inside a workbook, and a test of the two measured cases against the pinned ClamAV image (tests never start that image).
- **Trade-offs accepted:**
  - Every ZIP must follow the strict layout, so a valid but unusual ZIP from a writer that reorders entries or appends bytes is refused as damaged.
  - A body with more than about 220 signature-style `--` lines is held at the part limit.
  - The 10 s parse budget releases the event loop but cannot stop the worker thread; the pre-scan keeps that thread's work bounded.
