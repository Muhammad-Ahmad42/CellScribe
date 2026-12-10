# Batch 3.7 · the brief: email templates

Started on 27 Nov 2026, on the user's "go" and "continue", in the same session as 3.6. The plan's row is 10 §4. It builds the ten emails M1 to M10 in `packages/emails` on the frame of `05c-email-frame.md`.

## Way of working (the user, 27 Nov 2026)

Move fast and test lightly:
- One builder builds the frame and M1 first. Then four builders build the other nine emails in parallel.
- The tests are 05c §6's render, size, link and accessibility tests, with no browser round.
- The lead does one final round and a short design look at the rendered emails.

## What is already in place

- `packages/emails` holds its `package.json`, `tsconfig.json` and `vitest.config.ts`.
- The install the user approved on 27 Nov 2026: `react-email` 6.11.16 and `@react-email/ui` 6.11.16 (the preview), with react 19.3.1, vitest, jsdom and axe-core 4.14.1.
- In React Email 6, `react-email` exports everything: the components (`Html`, `Head`, `Preview`, `Body`, `Container`, `Section`, `Row`, `Column`, `Heading`, `Text`, `Button`, `Link`, `Img`, `Hr`), `Tailwind` with `pixelBasedPreset`, `render` and `toPlainText`. Check any API you have not used with the documentation tool (Context7, library `/resend/react-email/react-email_6.11.16`).
- The tokens: `@cellscribe/tokens/email` exports `email.width` (600), `email.narrow` (480) and `email.tokens`, literal values for mail.

## The redesign does not apply here

The redesign of 27 Nov 2026 (ADR 0023) changes Midnight only. Emails are light only (05c §2, `color-scheme: light only`) and use Daylight's values, which are unchanged. Use `email.tokens` (`color-bg`, `color-surface-2`, `color-text`, `color-text-muted`, `color-border`, `color-primary`, `color-on-primary`, `color-primary-text`, `color-warning`, `color-warning-soft`, `color-critical`, `color-critical-soft`, and the type tokens). Never write a hex value or a pixel size outside the Tailwind config built from those tokens.

## Layout (05c §1)

- `emails/`: one template per email, named by purpose, with no screen ID in a name: `invitation.tsx`, `verify-email.tsx`, `password-reset.tsx`, `scheduled-report.tsx`, `kpi-alert.tsx`, `agent-reply.tsx`, `clarifying-question.tsx`, `approval-request.tsx`, `quarantine-notice.tsx`, `service-alert.tsx`. Each default-exports its component with `PreviewProps` from its fixtures, so the preview shows it.
- `components/`: the shared parts of 05c §5.
- `messages/en.json`: all copy. Each email has one top-level key (`invitation`, `verifyEmail`, and so on), and the shared parts have `frame`.
- `fixtures/`: one file per email with every variant its spec lists.
- `src/index.ts`: the exports the API will use, the templates and their typed props.
- `test/`: the tests.

## Rules

- 05c in full is the frame: parts, order, the thread form for M6 and M7, the plain-text part, the size limit, no outside content.
- The logo travels inside the message: the header's logo `src` is `cid:operator-logo` (E-A3), with empty alt text.
- Every link names its workspace, except M1's token link and M2's and M3's links.
- Copy comes from the email's spec, word for word. It is plain and sentence case, with no "please" and no "successfully".
- Every code file ends with one short closing comment line. Files are under 200 lines, 250 for tests and fixtures. Functions are under 40 lines.

## Shared files

- `messages/en.json` and `src/index.ts`: change them only with Edit, one small insertion at a time, and Read them again just before each Edit. Never Write a shared file. The frame builder (W75) creates both.
- Do not change `components/` after the frame builder: if a shared part lacks something, say so in your final message.

## Commands

- Change files only with the Write and Edit tools.
- Run Bash only as single plain `node node_modules/...` commands from `packages/emails`: no `npx`, `&&`, pipes, heredocs, `sed` or `python`.
- Typecheck: `node node_modules/typescript/bin/tsc --noEmit -p tsconfig.json`. Tests: `node node_modules/vitest/vitest.mjs run <files>`.
- Rule checks: `node ../../scripts/checks/run-checks.mjs <files>`.
- Do not start the preview server. The lead runs it once.
- Install, download, commit and delete nothing.
