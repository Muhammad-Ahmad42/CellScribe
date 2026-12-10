# Email frame

Step 1C, emails · 20 Nov 2026. The shared frame of the ten emails M1 to M10: how they are built, how they look, and the parts they share. Each email's spec in `screens/` gives only its own content and cites this file. Labels as in 02; the user approved P106 to P113 on 20 Nov 2026 [02c §1](02c-decisions-step-1c-emails.md).

Sources: [MP · Emails] "Templates M1–M10 built with React Email from the same tokens, exported as HTML with placeholders that the API fills. Previewed in Mailpit."; ADR 0008 (Tailwind in emails); P31 (`packages/tokens` emits literal values for emails); 0009 · C15 (Keycloak sends M2 and M3, from a theme generated from the same source); J20, P65 and P84 (the operator's name and logo); [INV · Emails] "Each email names its workspace and links straight to the page it concerns."

## 1. Build

- `packages/emails`: one React Email template per email in `emails/`, the shared parts in `components/`, copy in `messages/en.json` (ICU, read by the copy check), fixtures in `fixtures/`. No screen ID in a file name or identifier [MP 6.7].
- Styled with React Email's Tailwind support and the tokens' literal values, since mail clients ignore custom properties [ADR 0008; P31]. No colour, size or type value outside the token package.
- Each template exports its parts, HTML and plain text, and the API assembles every variant from them with typed values, through an auto-escaping, sandboxed template engine (ADR 0010, E-A1; §7).
- M2 and M3 also generate Keycloak's email theme in its own template language, with a drift check [0009 · C15; backlog B22].
- Mailpit shows every email during development [MP · Infrastructure].

## 2. Look (approved, P106)

- One column at most 600 wide, centred on Daylight's `bg`; light only, with `color-scheme: light only`, in colours chosen so a client's forced dark mode keeps every line readable. 600 and the narrow width 480 are two new values; they join the token package's email output as `email-width` and `email-narrow`.
- Body padding `spacing-6` (24); `spacing-4` (16) under 480. Blocks `spacing-4` apart, `spacing-6` above the button and the footer.
- Type: the token package's system font stack, since the product's fonts don't load in mail. Heading `text-page-title`; paragraphs and fact values `text-prose` in `text`; fact labels `text-secondary` in `text-muted`; footer `text-meta` in `text-muted`. Every figure tabular [05 §4.3].
- Under 480: the facts stack, label over value, and the button takes the full width.

## 3. The parts, in order

1. **Preheader**: hidden text that clients show beside the subject; each spec gives it.
2. **Header** (`EmailHeader`):
   - `workspace` (M4 to M10): the operator's logo from J20, 40 high and at most 160 wide, then the name in `text-card-heading`; the name alone with no logo [J20 §4]. The logo's alt text is empty, since the name is printed beside it.
   - `cellscribe` (M1 to M3, and M10's licence alert, which belongs to the organisation): CellScribe's logo, 30 square, and the wordmark.
   - A hairline in `border` under it.
3. **Heading**, `h1`, saying the point.
4. **Paragraphs**, short.
5. **Notice** (`EmailNotice`), when the email carries one: `warning` (partial data, failed authentication) or `critical` (an infected attachment), the word always written.
6. **Facts** (`FactTable`): label and value rows, a data table with row headers. Then one line, "Times in {zone} · UTC{offset}", when any time is shown; times read "18 Nov 2026 · 06:05". An organisation's email shows its dates in UTC, with the line "Dates in UTC".
7. **Button** (`EmailButton`), one, at least 44 high, its label a verb; under it "Or copy this link into your browser:" and the full link as text.
8. **Footer** (`EmailFooter`), after a hairline:
   - why the person gets it, such as "You get this because you're a workspace admin in North region.";
   - "Workspace: {name}", or "Organisation: {name}" for an organisation's email (M1's first organisation admin, M10's licence alert); left out of M2 and M3 (P107);
   - where the email can be turned off, for a member: "Choose which emails you get in Notification preferences." linking to J2 (not on M1 to M3, nor on M10 for workspace admins, P77);
   - "Replies to this email aren't read." (P106);
   - "Sent by CellScribe".

**The thread form (M6, M7).** A reply in the sender's thread drops the header, the colours, the notice styling and the button. It ends with the standard signature delimiter, then "Sent by CellScribe for {workspace}." and the why line, with no preferences link (P108). When it shows a time, the zone line sits just before the delimiter. Its plain-text part starts with the reply's own text.

## 4. Rules for every email

- **Plain text.** Every email has a plain-text part with the same words: the name the header shows (the operator's, or CellScribe's) on the first line, then the heading, the body, the facts as "Label: value" lines, the link, the footer. No preheader.
- **Workspace and links.** Each email names its workspace and links straight to its page [INV · Emails]; the link carries the workspace ID, except M1 (its token only) and M2 and M3 (Keycloak's links) (P107).
- **People.** Named, never shown by a member's address, except the recipient's own [0009 · C5].
- **Sender.** "CellScribe" from the deployment's notifications address for M1, M4, M5 and M8 to M10; Keycloak's configured sender for M2 and M3; the workspace's mailbox, in the sender's thread, for M6 and M7 (P106, P108).
- **Headers.** `Auto-Submitted: auto-generated` on every notification and `auto-replied` on M6 and M7 [RFC 3834; ARCH · Email threats], so other systems don't answer them (inferred).
- **Size.** Under Gmail's 102 KB clip; the render test fails above 90 KB.
- **No outside content.** No image or script loads from outside the message. The logo travels inside the message (ADR 0010, E-A3), and M6's chart too, if P108 keeps it.
- **Copy.** Plain, short, sentence case; subjects are exact copy; no "please", no "successfully" [MP 6.10].

## 5. Shared parts (approved, P106)

| Part | Purpose | Variants | Used by |
| --- | --- | --- | --- |
| `EmailShell` | The page: width, padding, background, `lang`, `color-scheme` | `standard`, `thread` | all |
| `EmailHeader` | The brand mark | `workspace`, `cellscribe` | M1 to M5, M8 to M10 |
| `EmailButton` | One link styled as a button, at least 44 high, with the link as text under it | one | all but M6, M7 |
| `FactTable` | Label and value rows; stacks under 480 | `numeric` (tabular, end-aligned values) | M1, M4, M5, M8 to M10 |
| `EmailNotice` | A bold lead and one sentence, the email form of the in-app banners | `warning`, `critical` | M4, M5, M9 |
| `EmailIssueList` | Ranked issues as stacked three-line rows | one | M4 |
| `DigestList` | The items of a digest, from `FactTable`'s rows | one | M8, M9 |
| `ReplyBlocks` | A reply draft's typed blocks as HTML and text with the same words, always escaped | one | M6, M7 |
| `EmailFooter` | Why, the workspace, preferences, replies, "Sent by CellScribe" | `standard`, `thread` | all |

## 6. Tests (every email)

- Render tests (Vitest with React Email's renderer) of the HTML and the text part for each variant, with snapshots.
- A size check under 90 KB; a link check that every link names its workspace, or is M1 to M3's; an axe check of the rendered HTML; the copy check on `messages/en.json`.
- A Mailpit preview of every variant, and a hand check in Gmail, Outlook and Apple Mail, light and dark, before the emails batch is done (backlog B30).

## 7. Settled by ADR 0010

The architect's five points, settled by ADR 0010 (accepted 20 Nov 2026) from memo-2 §7, each by its ID:

- **E-A1 · Filling · ADR 0010 (rule 24):** the API assembles each email from the parts the templates export, with an auto-escaping, sandboxed template engine; M6's body comes as typed blocks with a link allow-list; a drift test renders every variant on both sides.
- **E-A2 · One message per address · ADR 0010 (rule 25):** one message and one `delivery.outbound` row per address; a member who opted out of report emails is dropped from a list's send, and J11 shows "opted out" (P125).
- **E-A3 · The logo in mail · ADR 0010:** an inline PNG, 80 px high and at most 20 KB, made at upload and drawn as §3 sets; Keycloak's M2 and M3 carry the name as text only.
- **E-A4 · Recording sends · ADR 0010:** `delivery.outbound` gains `template`, the address and typed links; after a third failure M1 tells the inviter and J3 shows "Couldn't send", M4's report is `failed` at stage `send`, the others record the state; a hard bounce joins the workspace's suppression list.
- **E-A5 · Organisation-level sends · ADR 0010:** `delivery.outbound` allows a null workspace when `organisation_id` is set, through a platform function, visible to organisation admins; M10's licence alert is mail plus a banner.
