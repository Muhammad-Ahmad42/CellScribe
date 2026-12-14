# ADR 0038 · The field app's start (Phase 7) and the device slice of 5.9

- **Status:** accepted where the user decided on 14 Dec 2026, proposed elsewhere.
- **Scope:**
  - batch 7.1 (the Expo base) and the screens K1 to K9 on mock data;
  - the device endpoints of batch 5.9.

## Decisions

1. **Phase 7 starts now** (the user's instruction of 14 Dec 2026: "start the field app", built "with opus ... fast" and in parallel).
   - The installs that 06c §2 names are approved by that instruction.
   - The pinned versions are in `reviews/7.1/versions.md`.
2. **Versions.** Expo SDK 58.1.3, React Native 0.88.2 and React 19.3.0. These are the versions 06c §2 recorded, and `npx expo install --check` confirms they are current.
3. **NativeWind 4.2.7, on Tailwind 3.4** (P94). NativeWind 5 is still a release candidate, so P94's rule applies. It was checked on SDK 58, and an Android bundle exports.
4. **React Native layout rules** (the user's instruction, 06c §8.1):
   - `SafeAreaView` from `react-native-safe-area-context`;
   - flex layouts;
   - text inside rows shrinks and is clipped with `numberOfLines`;
   - keyboard-avoiding screens;
   - no `FlatList` inside a `ScrollView`;
   - `hitSlop` on small icons;
   - cards with both shadows and elevation.

   The kit's `Screen` applies the first rules for every screen.
5. **Card elevation token** (the user's yes, 14 Dec 2026). `packages/tokens` gains one `card` elevation value for the phone theme only. The web's output stays byte-identical.
6. **Devices released ahead of V1** (the user's choice, 14 Dec 2026, option b).
   - `devices.enroll`, `devices.read` and `devices.manage` are in `EARLY_RELEASED` in `core/authz/registry.py`, so they hold at the main release tier. Everything else in V1 stays closed.
   - Each workspace still turns on its `field` flag.
   - The contract's and the web's `/v1/me` follow this.
7. **The device token is made on the phone and never returned** (06c §5.2–5.3, ADR 0010).
   - The API stores only its SHA-256 hash.
   - The one secret the API shows once is the enrolment code: 8 Crockford characters, valid 24 hours, single use.
8. **Routes are plural.** K3 is `/(app)/visits/[visitId]`, with K4 to K7 below it (06c §4).
9. **K7 shows the KPI figures** (the user's choice, 14 Dec 2026). This is an exception to ADR 0010 K3-Q5, which kept figures off the phone. K7 shows the cell's figures as read only.
10. **The server moves to the V1 tier** (the user's instruction, 14 Dec 2026: "we will meet these to the production level all").
    - `RELEASE_TIER` in `core/releases.py` is `Release.V1`, so every V1 capability, flag default and job kind is on.
    - Decision 6's `EARLY_RELEASED` stays, but no longer changes anything.
    - The contract's `/v1/me` examples, the web's mock tier and the seed follow.
11. **Plural rules on the phone** (the user's yes, 14 Dec 2026). Hermes lacks `Intl.PluralRules`, so `lib/i18n/polyfills.ts` loads the FormatJS polyfills before anything else:
    - `@formatjs/intl-getcanonicallocales` 4.0.1;
    - `@formatjs/intl-locale` 5.6.0;
    - `@formatjs/intl-pluralrules` 7.2.1, with English data.

    They are imported by the `.js` paths their exports maps publish.

## Open

- 7.2 needs the sign-in packages (`expo-auth-session`, `expo-web-browser`, `expo-secure-store`, `expo-crypto`, `expo-device`, `expo-network`, `expo-local-authentication`, `expo-dev-client`), all on 06c §2's list.
- 7.6 needs an Expo account for EAS builds.
- The device slice has had no security review yet (B167).
- Phones are not revoked in the same transaction as a deactivation or a membership end. The next device call revokes them instead.

# The field app's start: versions, styling, layout rules, the early device release and the device token.
