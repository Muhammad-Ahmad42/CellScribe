# 7.1 · Field app packages and versions

Read from the npm registry and Expo SDK 58's `bundledNativeModules.json` on 14 Dec 2026. Every version is pinned exactly in `apps/field/package.json`. `npx expo install --check` answers "Dependencies are up to date".

06c §2 recorded SDK 58 with React Native 0.88 on 20 Nov 2026. That is still current: `expo` 58.1.3 is the latest release, and SDK 58 bundles React Native 0.88.2. React Native 0.89.0 is on npm, but no SDK supports it yet.

## Runtime

| Package | Version | Why |
| --- | --- | --- |
| `expo` | 58.1.3 | The SDK (06c §2) |
| `react`, `react-native` | 19.3.0, 0.88.2 | The versions SDK 58 bundles |
| `expo-router` | 58.1.0 | File routes, with the `Stack.Protected` session guard (06c §4) |
| `expo-constants`, `expo-linking`, `expo-status-bar` | 58.0.16, 58.0.17, 58.0.6 | Needed by expo-router; the app's version; the status bar |
| `react-native-safe-area-context` | 5.11.1 | `SafeAreaView` on every screen (06c §8.1 rule 1) |
| `react-native-screens` | 4.31.0 | The native stack and tabs under expo-router |
| `nativewind` | 4.2.7 | Styling (P94; see below) |
| `react-native-css-interop` | 0.2.7 | NativeWind 4's runtime. It is a direct dependency because pnpm's isolated layout does not let the app resolve NativeWind's JSX runtime otherwise; it is the exact version NativeWind 4.2.7 pins |
| `react-native-reanimated`, `react-native-worklets` | 4.7.1, 0.13.0 | Peers of NativeWind 4's runtime, at SDK 58's versions. The kit itself does not import them |
| `react-native-svg` | 15.16.0 | Needed by lucide |
| `lucide-react-native` | 1.91.0 | The web's icon names (06c §2) |
| `zustand` | 5.1.0 | The stores; the same version as the web |
| `zod` | 4.6.7 | Parsing at the service edge; the same version as the web |
| `axios` | 1.21.1 | The one HTTP client in `lib/http`; the same version as the web |
| `react-hook-form` | 7.92.0 | K1's server and code forms; the same version as the web |
| `use-intl` | 4.16.2 | Copy in `messages/en.json`, in the web's message format (06c §2) |
| `@cellscribe/tokens`, `@cellscribe/contracts` | workspace | The phone theme; the generated contract types |

## Development

| Package | Version | Why |
| --- | --- | --- |
| `typescript` | 6.0.3 | The same version as the web |
| `@types/react`, `@types/jest` | 19.3.0, 30.0.0 | Types |
| `babel-preset-expo` | 58.0.30 | SDK 58's preset, with NativeWind's JSX source |
| `tailwindcss` | 3.4.19 | NativeWind 4 needs Tailwind 3 (`v3-lts`) |
| `jest`, `jest-expo` | 30.5.2, 58.0.16 | Unit tests (06c §2) |
| `@testing-library/react-native`, `test-renderer` | 14.1.1, 1.3.0 | Component tests. Version 14 makes `render`, `rerender` and `fireEvent` async, so the tests await them |
| `eslint`, `eslint-config-expo` | 10.15.0, 58.0.4 | Linting, with the web's ESLint major. `eslint-plugin-react` 7.37.5 cannot detect the React version under ESLint 10, so the config sets it (`19.3`). ESLint 9 was tried and dropped: it finds its config from the working directory, and the after-edit hook runs from the repository root |
| `prettier` | 3.10.1 | The after-edit hook's formatter; the same version as the web |

## Left out of 7.1, by package

- **7.2 (K1 live, K9):** `expo-auth-session`, `expo-web-browser`, `expo-secure-store`, `expo-crypto`, `expo-device`, `expo-application`, `expo-network`, `expo-local-authentication`, `expo-localization`, and `expo-dev-client` for the development build.
- **7.3 (sync):** `expo-sqlite` with SQLCipher, `expo-task-manager`, `expo-notifications`.
- **7.4:** `expo-location`, and the Kotlin modules `modules/telephony` and `modules/speedtest`.
- Maps (`@maplibre/maplibre-react-native`) and EAS tooling, as the brief asked.

## Peer warnings (`pnpm peers check`)

- `@react-native/metro-config` 0.89.0 is present where 0.88.2 is wanted, through `@react-native/community-cli-plugin`. Expo brings it in, and the Android bundle exports cleanly.
- `react-dom` 19.3.1, an optional peer of expo-router, wants `react` ^19.3.1. SDK 58 pins `react` 19.3.0, and the app does not target the web.

## NativeWind decision (P94)

**NativeWind 4.2.7 on Tailwind 3.4.19.**

- NativeWind 5 is still a release candidate: `5.0.0-rc.2`, with `react-native-css` `4.0.0-rc.1`. P94 says to use NativeWind 4 while 5 is not stable.
- NativeWind 4.2.7's own notes verify Expo SDK 57 (React Native 0.86, Reanimated 4.5). On SDK 58 it was checked here:
  - `npx expo export --platform android` builds a 7.5 MB Hermes bundle.
  - The compiled styles carry the Daylight and Midnight variables as light and dark root variables, from `:root` and `.dark:root`.
  - `shadow-card` compiles to `shadowColor`, `shadowOffset`, `shadowRadius`, `shadowOpacity` and an Android `elevation`.
- The web stays on Tailwind 4. Both apps read one JSON source in `packages/tokens`, so the different Tailwind majors share no config file.
- **Recheck at 7.6,** or whenever NativeWind 5 ships stable.

## Tokens

- 14 Dec 2026, with the user's direct approval: `packages/tokens/src/tokens.json` gains a phone-only section, `phone`, with `--shadow-card` at `0 2px 4px rgba(7, 14, 12, 0.08)`.
- The phone theme uses that shadow for `shadow-card`, instead of the web card shadow's last layer (`0 8px 24px`). On Android, NativeWind turns the 24 px blur into a heavy elevation.
- The web's outputs (`tokens.css`, `tokens.ts`, `gallery.css`, email) are byte-identical after regenerating.

<!-- 7.1's package record: versions, why each was chosen, what is left out, and the NativeWind choice. -->

## 7.2

Installed on 14 Dec 2026 with `npx expo install` inside `apps/field`, which picked SDK 58's versions; each is pinned exactly. `npx expo install --check` answers "Dependencies are up to date". `expo-web-browser` and `expo-secure-store` added their config plugins to `app.json`. `expo-sqlite` was not installed: the two preferences live in SecureStore, and the SQLCipher store is 7.3's.

| Package | Version | Why |
| --- | --- | --- |
| `expo-auth-session` | 58.0.20 | K1's sign-in: Keycloak's code flow with PKCE S256 in the system browser (06c §5.2 step 2) |
| `expo-web-browser` | 58.1.0 | The Custom Tab that `expo-auth-session` opens |
| `expo-secure-store` | 58.0.4 | The vault (device token, server, session, notice) and the two preferences, in Keystore-backed storage |
| `expo-crypto` | 58.0.9 | The 256-bit device token and the idempotency key |
| `expo-device` | 58.0.5 | Model and OS for `POST /v1/devices` |
| `expo-network` | 58.0.6 | Whether the phone has a connection before sign-in |
| `expo-application` | 58.1.2 | The native app version; installed as listed in 06c §2, not yet read (the version comes from `app.json` through `expo-constants`) |
| `expo-local-authentication` | 58.0.3 | The screen-lock check, `getEnrolledLevelAsync()` (P90) |
| `expo-dev-client` | 58.0.23 | Development builds, which the sign-in redirect needs |
