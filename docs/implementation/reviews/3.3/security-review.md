# Batch 3.3 · security review

Read-only review of the analysis flow on 26 Nov 2026 by the security reviewer. The reviewer could not write files, so the lead saved its report here. The "Status" lines record what the lead did about each finding.

**Verdict: 1 failure, 3 warnings, 6 notes.**

## Fail

**F1. The export download loses its error bodies** (problem+json mapping, code rule 8).
- Where: `features/reports/services/reports-service.http.ts` (the download asks for `responseType: "blob"`), read by `lib/http/to-app-error.ts`.
- What goes wrong: a 403, 422 or 429 also arrives as a Blob, so `readProblem` returns null. That drops `type`, `detail`, `trace_id` and `required_roles`. In live mode O9 can never show "too large", a 403 names no roles, and the support reference is lost.
- Fix: read an error Blob of type `application/problem+json` back as JSON before it is mapped. Add `.http` tests for a 422 `export-too-large` and for a 403 with `required_roles`.
- Status: fixed in this batch.

## Warn

**W1. IDs made only of dots can reach another API path.** `encodeURIComponent("..")` is `..`, which the browser resolves upwards, so `/facts/../rows` becomes `/v1/workspaces/W/rows`.
- Ways in: `?figure=` (O5), `?run=` (E2), and the route IDs in the runs paths (cancel, retry).
- Impact today is low: these are same-user requests, and Zod refuses the answers.
- Fix: one shared path-segment helper that refuses anything but a UUID or an opaque ID with no dot segments, used by the new `*.http.ts` files; parse `?run=` as a UUID.
- Status: fixed in this batch: `pathSegment` (`lib/http/path-segment.ts`) is used by all 20 `*.http.ts` services. The Phase 4 forwarder should also refuse dot segments (backlog B76).

**W2. File names are shown with their direction controls.** Names come from other members' uploads. U+202A to U+202E and U+2066 to U+2069 can make a name read as another file or day, for example in "Replace {file}?". React escapes the text, so this is spoofing, not script injection.
- Fix: a shared `displayName()` that removes those characters, used in E3, O11, E4 and the replace dialog; the API should normalise names when it stores them.
- Status: fixed in this batch for the file names on screen; the API part is in backlog B76.

**W3. Should a report download write an audit event?** The contract (`paths/report-file.yaml`) says it writes none, "for the security review". The reviewer recommends a `report.downloaded` event (workspace, report, format, user): it records workspace data leaving the system, as F6's export does under P68.
- Status: decision P207.

## Note

- **N1.** The download uses the `Content-Disposition` file name as sent. Accept it only if it ends in `.{format}`, else use the fallback, and remove control and direction characters. Status: fixed.
- **N2.** `lib/save-file.ts` revokes the object URL straight after `click()`, which some browsers cancel. Revoke it on the next task. Status: fixed.
- **N3.** `exclude` accepts negative, repeated and unlimited integers. Remove repeats and keep positive values; the API stays the authority. Status: backlog B76.
- **N4.** `lib/file-checks.ts` accepts a 0-byte file, which the API refuses (`size_bytes >= 1`). Status: fixed.
- **N5.** After a 5xx, E5's retry key is kept for the run's lifetime, so a later retry of another failure on the same run could replay the old answer. Clear the key when the run's state changes. Status: backlog B76.
- **N6.** The contract says the edge proxy's limit equals 52,428,800 bytes, but multipart wrapping adds bytes. Set the proxy limit a little above `max_bytes`. Status: backlog B76 (Phase 4, the proxy).

## Checked and clean

- **Uploads:** type and size are checked before sending, drag-and-drop included, at most ten files at a time, and E4's Replace runs the same check. 413 and 415 become refused rows, 403 refuses, and 429 stops the queue with a toast. The live upload is one multipart POST to the contract's path, with one key per file reused on retries, 409 read as a duplicate, and answers checked with Zod. In mock mode files stay in memory and nothing reaches browser storage.
- **Query values:** `from` is limited to fixed values, so it cannot redirect elsewhere, and `q` is sent as a parameter.
- **Commands:** start and replace keys follow the body. E5's cancel and retry use the store's keys, a 409 reads the run again, and withheld reasons stay on focusable buttons.
- **O5:** the 410 is parsed with Zod, and values and roles are shown as plain text.
- **O8:** the 500-character note limit matches the contract, a blank note is left out, double presses merge, and cause codes follow the contract's pattern.
- **O9:** abort works on cancel and on close, and nothing is saved after an abort.
- **B69 and B70:** a failed load says so and closes. The access pages fail closed.
- **Every new `*.http.ts`:** segments go through `encodeURIComponent` (W1 aside), answers through Zod, and Axios uses the same-origin `/api` path with cookies.
- **The contract:** 403 with `required_roles`, 429 with `Retry-After`, 413 and 415 for files, 409 and 410 where E5 and O5 need them.
- **Elsewhere:** no `dangerouslySetInnerHTML`, and no browser storage beyond the approved drafts (P35).
