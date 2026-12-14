# Finish fast · wave 2

1. **The V1 server is built.** Migrations `p59_10` to `p59_12` correct the field, workflow and change tables and add the cell identity columns.
   - Seven tracks serve all 77 V1 operations of `v1-operations.md`:
     - T1: engineer views;
     - T2: network and changes;
     - T3: knowledge, with embeddings;
     - T4: manager;
     - T5: platform and commercial;
     - T6: field web and phone;
     - T7: compliance packs and outside sends.
   - J9's `listCells` and `correctCell` came last.
   - The orchestrator mounted the routers and job kinds and wired the model runtime into the app. It also made `revokeApiKey`, `testIntegration` and `testSsoSettings` demand a recent sign-in.
2. **The server is at the V1 tier**, as the user asked ("production level all"). The contract's `/v1/me` example, the API tests and the web's mock parity follow. One device test still expects the old flag list; it is fixed in wave 4.
3. **Phone.**
   - F4 ran the Kotlin telephony and speed-test modules on the emulator.
   - The FormatJS plural polyfill fixes Hermes.
   - `index.tsx` routes by session.
   - The speed-test server comes from the device session.
   - The SQLCipher key now lives in the vault.
4. **The web uses the live API.** In a live build every feature already loads its `*.http.ts` service. Wave 3's smoke run checks the live answers against the web's schemas.
5. **Checks.**
   - API: ruff and mypy clean (1,514 files), 886 unit tests passed, 1 xfailed.
   - Field: typecheck and lint clean, 132 of 132 tests.
   - Contract: 244 tests.
   - The full integration suite runs after this commit.
   - Open notes are in backlog B169 to B177. A builder deleted `lib/db/db-key.ts`; it was restored, and its removal waits for the user's yes (B177).

<!-- The finish-fast wave 2 report: the V1 server, the V1 tier, the phone, the live web and the checks. -->
