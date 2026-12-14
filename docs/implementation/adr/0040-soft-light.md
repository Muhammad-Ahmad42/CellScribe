# ADR 0040 · Soft light: the look of three references, Daylight by default

- **Status:** accepted on the user's request of 14 Dec 2026.
- **Amends:** ADR 0023 (Daylight's appearance) and ADR 0026 decision 1 (globe, rail lines and card edges), for Daylight only. 05 §2.2's default theme.
- **Contract:** `docs/design/soft-light/README.md`.

## Decisions

1. **The look comes from tokens and the kit** (P291). The token source changes Daylight's ground, surfaces, borders, text, shadows and rail, adds the action, chart, glow and fade tokens, and changes the radii and figure, title, greeting and gauge sizes for both themes. The kit (buttons, segmented controls, chips, pills, inputs, stat cards), the frame (rail, top bar, phone bar, ground, sign-in card) and the charts (trend, sparkline, gauge, heatmap, meter) follow the contract. Screens change without being touched.
2. **Colour roles stay** (ADR 0026): green for the main action and healthy states, blue for links, focus, selection and chart lines, red and amber for problems. Daylight's main button is a deep green (`--color-action`, white text, above 9:1); Midnight's stays emerald with dark text.
3. **Midnight-only decoration.** The globe, the rail lines and the status edges on cards draw only in Midnight. Their widths and fades are tokens (`--spacing-kpi-accent`, `--globe-fade`, `--rail-waves-fade`) set to zero in Daylight. The globe and rail lines are not mounted there at all, so nothing animates unseen. The variants `midnight:` and `daylight:` (`src/styles/variants.css`) carry any other theme-only touch.
4. **Daylight is the default** (P292). `DEFAULT_THEME` is `light`; the stored choice still wins.
5. **Shared outputs follow.** The email templates, the Keycloak email theme (`infra/keycloak/themes/cellscribe/email`) and the phone theme of `apps/field` read the same Daylight tokens (P31), so their colours and radii follow. Their snapshots are regenerated; the field app's tests pass unchanged.
6. **Nothing is copied.** The references are viewed, not stored: no artwork, photo, icon or layout from them is in the repository.

## Consequences

- The visual baselines in `docs/design/redesign/baselines/` no longer match Daylight and must be recorded again after the user approves the look (`capture-screens.mjs --against=redesign --record`).
- The redesign's Daylight globe (P258) is retired.
