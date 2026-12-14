# Finish fast · wave 4

1. **High findings fixed** (S4), each checked by its own tests:
   - PDF and Word files are parsed in a child process with memory, CPU and wall-clock limits, a 5 MB stream cap and a text cap. The child gets a minimal environment, and only known refusal messages pass out of it.
   - The field session's Excel export writes every value as text or a number, never a formula or a link.
   - A phone can attach a session only to a visit it holds or held before; only the current assignee's session starts the visit.
2. **Defects fixed:**
   - The phone's session lists workspace flags only.
   - Idempotent answers are serialised by alias, so `createReport` answers `period.from`, as the contract says (E1).
   - The integration helpers write each flag explicitly, because flags default on at V1, and start each phone scenario with a fresh enrolment window.
3. **Checks:**
   - API: ruff and mypy clean (1,521 files), 891 unit tests passed, 1 xfailed.
   - Full integration suite: 1,143 passed. The 3 issue-speed tests that failed under load pass alone (6 of 6).
   - Web: 3,405 unit tests, typecheck and lint clean.
   - Field: 132 tests.
   - Contract: 244 tests.
   - Rule checks: 0 problems on 86 files.
4. **Documents:**
   - K7-Q4 is settled.
   - J17 and J18 name their 503 problems.
   - Traceability §3.17 maps the V1 server.
   - The backlog has B169 to B182.
5. **Open for the user:**
   - B180: unblock the two smoke flows, either with a dev seed for domains and the sender allow-list (recommended) or with a dev TOTP user.
   - B182: the 12 pages over budget, either classed under P169 (recommended) or by trimming about 2 KB.
   - B177: yes to delete the two unused phone files.
   - Rotate the Gemini key into `infra/.env`.
   - Phones, an Expo account and a host.

<!-- The finish-fast wave 4 report: the fixes, the defects, the checks, the documents and what waits on the user. -->
