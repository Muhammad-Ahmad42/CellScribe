# CellScribe field app

The Android-first phone app for field engineers (06c). It is built with Expo SDK 58 and expo-router, and styled with NativeWind 4 from `packages/tokens`.

## Run it in development

1. Install from the repository root: `pnpm install`.
2. Start Metro: `pnpm --filter @cellscribe/field exec expo start`.
3. Open the app:
   - **Now, on mock data:** press `a` for an Android emulator, or scan the QR code with Expo Go on a phone on the same network.
   - **On live data:** the sign-in redirect does not run in Expo Go, so use a development build (below).
4. Choose a scenario: tap the "Demo data" badge, pick a scenario, and choose whether the phone starts not enrolled or enrolled. Then tap "Restart with this scenario".
   - Codes on K1: `FAKE-2026` enrols, `FAKE-0000` is not accepted, and `FAKE-7777` belongs to someone else.

Checks: `pnpm run typecheck`, `pnpm run lint` and `pnpm run test`, all run inside `apps/field`.

## What is mock

Data reaches a screen by one path: a fixture, then a mock service, then a Zustand store, then a selector hook, then the component. Set `EXPO_PUBLIC_DATA_SOURCE=live` (or `http`) to switch to the live services; leave it unset for mock data and the scenario menu.

| Part | Mock data | Live data |
| --- | --- | --- |
| Field settings, enrolment (`POST /v1/devices`), device session (`/v1/devices/me`) and sign-out | fixtures | the API, with `X-App-Version` and the device bearer |
| Browser sign-in | fixtures | Keycloak through `expo-auth-session`: code flow, PKCE S256, `prompt=login`, `max_age=0` |
| Vault (device token, server, session, notice) | in memory | `expo-secure-store`, this device only |
| Device token and idempotency key | fixed values | `expo-crypto`: 32 random bytes as 43 base64url characters, a UUID |
| Phone facts (model, OS, screen lock, network) | fixtures | `expo-device`, `expo-local-authentication`, `expo-network` |
| Preferences (theme, distance unit) | in memory | `expo-secure-store` |
| Encrypted store and sync engine | mock summary | 7.3 |
| Telephony, location and speed tests | none | 7.4 and 7.5 |

## Field app on the live API

The sign-in needs a development build; Expo Go cannot catch the redirect. The app's scheme is `cellscribe-field`, and Keycloak sends the person back to `cellscribe-field://auth/callback`.

API settings: `CELLSCRIBE_FIELD_CLIENT_ID=cellscribe-field`, `CELLSCRIBE_FIELD_SERVER_NAME`, `CELLSCRIBE_FIELD_MIN_APP_VERSION`, and `cellscribe-field` added to `CELLSCRIBE_OIDC_CLIENTS`. The realm file enables the public client `cellscribe-field`; a Keycloak that already runs needs it enabled once. The steps for an emulator are in `docs/run-live.md`, section 7.

1. Android SDK and an emulator, or a phone with USB debugging and a screen lock.
2. `EXPO_PUBLIC_DATA_SOURCE=live EXPO_PUBLIC_DEFAULT_SERVER=<the API address> npx expo run:android` builds and installs the development build (`expo-dev-client`), then starts Metro.
3. Or with EAS: `eas build --profile development --platform android`, once an Expo account and an `eas.json` exist.

<!-- How to run the field app in development, and which parts still run on mock data. -->
