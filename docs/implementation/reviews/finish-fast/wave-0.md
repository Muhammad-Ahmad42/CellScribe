# Finish fast · wave 0

1. **Taken over:**
   - B160, B163 to B166 and 6.2;
   - 5.9's device endpoints (`modules/devices`, `p59_01` and `p59_02`, devices released early);
   - the phone's K1 to K9 on mock data, plus 7.2's live sign-in.

   None were redone.
2. **Tests:**
   - API: ruff and mypy are clean, and the unit tests pass after one realm test was updated for the enabled `cellscribe-field` client.
   - Field app: typecheck and lint are clean, and 94 of 94 tests pass.
   - The full database suite and the web suite were still running at the commit.
3. **Packages approved and installed:**
   - API: OpenTelemetry 1.46.1 with the FastAPI and SQLAlchemy instrumentation 0.67b1, sentry-sdk 3.1.0, XlsxWriter 3.3.6, pypdf 7.3.1, python-docx 1.2.0.
   - Field app: expo-sqlite, expo-task-manager, expo-location, expo-notifications, and @maplibre/maplibre-react-native 11.5.2.
4. **Also approved, for wave 1:** the Android toolchain, and the otel-lgtm, python:3.12-slim and node:22-slim images. The self-hosted model is not approved, so J17 stays on Gemini.
5. **Recorded:** the rules are under "Way of working" in `PROGRESS.md`, and B167 becomes wave 3's security pass. Everything was committed locally, and nothing was pushed.

<!-- The finish-fast wave 0 report: what was taken over, test state, packages and the commit. -->
