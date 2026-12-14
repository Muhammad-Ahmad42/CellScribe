# Batch 5.1 · QA · 11 Dec 2026

By `qa-engineer`s (Sonnet 5.5): one check per part as it finished, one check across the parts, and one recheck after the security fixes. API and package tests only; no browser run in this batch (your instruction of 7 Dec 2026).

## Per part

| Part | First verdict | Faults | After fixing |
| --- | --- | --- | --- |
| Inbound hook | Pass | none | 51 tests, 12 of them QA's: tenancy, duplicates, hostile envelope values, a 429 before any write |
| Gate job | Fail | Major: a quoted string in the signed results forged an aligned pass | Fixed in one round; 89 gate tests pass |
| Quarantine and rules | Fail | Major: allow-sender stored an address with a hidden character; one minor fault | Fixed in one round; 167 tests pass |
| Sources and mailboxes | Pass | Two minor: `paused` accepted null and "yes" | Fixed in the review round (`paused` is a strict boolean) |
| Upload route | Pass | none | 75 tests: roles, the 50,000,000-byte edge, chunked bodies stopped early |

## Across the parts

`tests/integration/test_intake_flows.py`, five flows, all pass:

- a signed message from an allowed sender passes the gate and queues the agent;
- an unknown sender with a virus is held for both reasons and cannot be released;
- allowing an authenticated sender, then releasing, queues the agent once;
- an uploaded CSV is scanned and handed to the load job, and a repeat is refused;
- with the scanner down, the gate defers, then holds after a day.

## Recheck after the security fixes

- Every reproduction test of the security review passes unchanged (61 tests in 22 files), except `test_security51_sender_field_alone_is_not_signed`. That one is a strict expected failure, and QA reported it as a weakening that needed the main thread's decision. The main thread accepted the deferral to B133 (see `security.md`, M3).
- One run failed once while a fix to the hook's kept headers was being written; the rerun and the full run passed.
- Suites:
  - **API:** ruff and format clean (496 files), mypy clean (495), 554 unit tests pass with 1 expected failure, 592 database tests pass.
  - **Packages:** contracts 175 tests, emails 525, mail edge 25 (typecheck and lint clean).
  - **Web:** typecheck and lint clean.
  - **Rule checks:** 0 problems.
