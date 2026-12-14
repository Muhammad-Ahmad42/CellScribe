# Finish fast · wave 1

1. **Gates done.**
   - G1: the contract now holds every V1 operation the screens need. The phone's visit, session upload and finish were added. 244 contract tests pass. Each of the 77 unserved operations is assigned to one track in `v1-operations.md`.
   - G2: migrations `p59_03` to `p59_09` add 21 V1 tenant tables, tested up, down and up with row-level security. G1 found field mismatches, so a corrective `p59_10` runs before T1, T2 and T6.
2. **Phone.**
   - F1 (7.2): live sign-in and enrolment.
   - F2 (7.3): the encrypted SQLCipher store, the outbox and the sync engine. K2, K3, K5, K6 and K8 now read the store; 122 field tests pass.
   - F3: K4 to K7 on demo data.
   - F4 (7.4: the Android toolchain, the Kotlin telephony module and K4 on the emulator) was still running at the commit.
3. **Release parts.**
   - R1 (8.3): OpenTelemetry traces and metrics, a span per job, logs linked to traces, Sentry with scrubbing, an otel-lgtm profile, and nightly backups with a restore check. The orchestrator wired R1 into the API, the worker, the scheduler and the job runner.
   - R2 (8.4): API and web images (633 and 431 MB), a production compose file, the self-hosted package and the Ed25519-signed licence.
4. **Also in this wave.**
   - X1: reports download as real Excel workbooks.
   - Q1: the four order-dependent database tests are fixed; the full integration suite gave 1,023 passed and 0 failed.
   - API: mypy is clean on 1,234 files, and 824 unit tests pass.
5. **Security fix.**
   - The Gemini key had been typed into `infra/env.example`. It was blanked, the wave 0 commit was rewritten, and the old object was pruned. Nothing was pushed.
   - The user should rotate the key and keep it in `infra/.env`.

<!-- The finish-fast wave 1 report: gates, phone, release parts, extras and the key fix. -->
