# ADR 0024 · Email templates (batch 3.7)

- **Status:** accepted on 27 Nov 2026 ("Approve all"), with P250 to P255 as recommended (02c §18).
- **Scope:** the ten emails M1 to M10 in `packages/emails`, on the frame of 05c.
- **Versions:** `react-email` 6.11.16 and `@react-email/ui` 6.11.16, installed with the user's approval on 27 Nov 2026 (6.11.17 was a day old); react and react-dom 19.3.1, vitest 5.1.1, jsdom 31.0.1, axe-core 4.14.1, typescript 6.0.3, as elsewhere in the workspace. Checked against React Email 6.11.16's documentation: version 6 exports the components, `Tailwind` with `pixelBasedPreset`, `render` and `toPlainText` from `react-email` alone; the preview lives in `@react-email/ui`.
- **Way of working:** fast mode (ADR 0021): one Sonnet builder for the frame and M1, then four in parallel; one final round; a short design look in React Email's preview.

## Decisions

1. **One Tailwind config from `@cellscribe/tokens/email`,** on `pixelBasedPreset`, with Daylight's colours and the shared type scale. Emails are light only; the redesign of 27 Nov 2026 (ADR 0023) changes Midnight and does not touch them.
2. **The shared parts of 05c §5 live in `components/`,** each taking its words as props; copy lives in `messages/en.json`, one key per email plus `frame`.
3. **`renderEmail(template, props)` returns `{ subject, preheader, html, text }`.** The text part comes from React Email's plain-text render with the rules in `src/plain-text.ts` (facts as "Label: value", ranked lists, the preferences link with its address). A template may supply its own text part: M6 and M7 do, so the signature delimiter keeps its space.
4. **Images travel inside the message by `cid:`** (`cid:operator-logo`, `cid:cellscribe-logo`, M6's chart), never from an outside address; the API attaches them (E-A3).
5. **One test kit** (`test/kit/describe-email.ts`) runs every fixture variant through snapshots of both parts, the 90 KB limit, the link rule, the `cid:`-only image rule, axe in jsdom and a text-part check.
6. **The preview** runs with `pnpm --filter @cellscribe/emails run dev` on port 3900 (`.claude/launch.json`, "emails").
