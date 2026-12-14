# J18 · Plans and usage

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | J18 · Plans and usage |
| Route | `/org/[organisationId]/plans`, route group `(app)`, inside the app frame (C1) with the last workspace's rail and Settings current (P53) [06b · J18; C1 · 4.5] |
| Release | V1, flag `plans_and_licence`, read from the organisation's `flags` [06b · Flags; 0009 · C12]. With it off the route is Page not found (A9) and the settings entry is hidden [06 §8]. What a plan gates arrives as capabilities, not as a flag [0009 · C12] |
| Label | confirmed [INV · J18; PLAN · Functionality map]. The reads, the writes, the hosted page for the card and the period choice are **inferred** (the source names `GET /usage` and `POST /v1/hooks/billing` only [DID · Endpoints]) |
| Can see it | `usage.read` (organisation): Organisation admin only [07b · 4] |
| Can act on it | Change the plan, update the card and download an invoice: `billing.manage`, Organisation admin only [07b · 4] |

## 2. Reference

Not designed. It follows "Forms and settings": Cards of RuleRows and a Select from the Cards and Inputs boards [05 §10.1], and for the usage and invoice lists the table form of E7 [patterns · E7], with rows as cards on phones [board tables]. The settings menu is the C1 `SettingsMenu` (C1 · 4.4, for approval with this group). Pills and the loading, error and empty forms follow the Cards board [02 · P12]. Screenshots to read: `reference/screenshots/cards--midnight.png`, `inputs--midnight.png`, `e7-approvals--midnight.png` and their `--daylight` pairs.

## 3. Purpose, entry points and exits

Show the subscription plan, its feature limits, the cell count metered against it, the invoices and the card on file, and let an Organisation admin change the plan, update the card and download an invoice [INV · J18; PLAN · Functionality map].

- **Metering.** A nightly job counts active cells, reports and model tokens per workspace per day into `commercial.usage_day`; in SaaS the count goes to the billing provider [ARCH · Other flows; 04b]. Usage reports are meant to match the invoice [PLAN · Commercial].
- **Billing.** Invoices for enterprise deals, and a merchant-of-record provider for card subscriptions [PLAN · Cost, Billing]. The provider's webhooks (`POST /v1/hooks/billing`) keep the subscription current [04b].
- **Card details (inferred, J18-Q1).** The card number is never typed into a CellScribe field. "Update card" and any payment step take the person to the provider's hosted page, and the page shows only what the provider returns: brand, last four digits and expiry. Without this a card payment cannot work without CellScribe holding card data, which no source allows.
- **Entry points.** The settings menu's Organisation group; the plan column of I1 [06b · I1]; the address typed.
- **Exits.** The settings menu; "Open licence" (J19) from the no-plan state; the provider's hosted page, which returns here.

## 4. Layout

Inside C1. Main as the shell gives it, at most 1180 wide, padding 24 × 28 × 40, regions 20 apart [patterns · shell; 05 §6.1].

Page layout as C1 §4.4 (P71): the settings menu comes first, then a content column holding the page header, the banner slot and the body, so the menu is first in the keyboard order at every width.

1. **Settings menu.** From 1024, a 240-wide column at the start, with the content column beside it, 20 apart (`gap-page-region`); below 1024 a full-width secondary Button "Plans and usage" first, then the content column (C1 · 4.4).
2. **Content column** (`min-w-0`), taking the rest of main with no narrower cap, a stack, gap 20, holding items 3 to 5.
3. **Page header**, plain, first in the content column: the title and a Mist line.
4. **Banner slot** (only for a pilot, a pending change or incomplete usage), above the cards.
5. **Cards**, a single column, gap 20:
   - **Plan card**: title "Plan"; RuleRows "Plan", "Status", "Billing period", "Renews", "Price"; "Change plan" (secondary) at the end of the header. When open, the **change panel** sits inside the card under the rows: a Field with a Select "New plan", RuleRows for the chosen plan ("Price", "Cell limit", "Takes effect"), then "Change to {plan}" (primary) and "Cancel" (tertiary).
   - **Limits card**: title "Feature limits"; rows of label, used and limit, with a Progress bar for a numeric limit, and "Included" for a feature with none.
   - **Usage card**: title "Usage"; a Select "Period" at the end of the header; a table in a card frame with the columns "Workspace", "Active cells", "Reports", "Model tokens", and a totals row.
   - **Payment card**: title "Payment method"; the card line and "Update card" (secondary), or the invoice-billing line.
   - **Invoices card**: title "Invoices"; a table with the columns "Invoice", "Date", "Amount" and an action column; "Show more" in a footer row when another page exists.

## 5. Components

- Kit [components; 05 §10]: PageHeader, Card, RuleRow, Table, Select, Field, Progress, Pill (success, warning, critical, neutral, outline), Banner (info, warning), Button (primary, secondary, tertiary, small tertiary), Toast, Tooltip, Link, Skeleton, LoadingState, EmptyState, ErrorState, `Gate`, `ActionButton` [06 §8].
- For approval with this group: **SettingsMenu** (C1 · 5), used as it is.
- No component is proposed. The change panel is a Card section, as D12's add panel is.
- Code home: feature `admin` [06 §2.2]: `components/plans-page.tsx`, `components/plan-card.tsx`, `components/change-plan-panel.tsx`, `components/limits-card.tsx`, `components/usage-table.tsx`, `components/payment-card.tsx`, `components/invoices-table.tsx`, `services/plans-service.ts` (`.mock.ts`, `.http.ts`), `store/plans-store.ts`, `hooks/use-plans.ts`, `schemas/change-plan.ts`. Copy in `admin`.

## 6. Data

Dates are "17 Nov 2026" in the last workspace's time zone, named in a tooltip on the page line and in the accessible name (P59; J18-Q8). Money is formatted with the currency code from the API; figures use tabular numerals.

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Plan | `{ id, name, kind }`; `kind` is `pilot`, `subscription` or `invoice` | — | the name as given (J18-Q2) | `GET /v1/organisations/{organisationId}/subscription` → `plan` (**inferred**; reads `commercial.subscription` and `commercial.plan`) | `features/admin/mocks/plans.fixtures.ts` · `subscriptionCloud` |
| Status | enum `active`, `pilot`, `past_due`, `cancelled` | — | pill: success "Active", outline "Pilot", warning "Payment due", critical "Cancelled" (**inferred** set; J18-Q3) | the same, `status` | `subscriptionCloud`, `subscriptionPilot` |
| Period | `{ start, end }` RFC 3339, UTC | — | "1 Nov to 30 Nov 2026" | the same, `period` | `subscriptionCloud` |
| Renews, pilot ends | RFC 3339, UTC | — | "Renews 1 Dec 2026"; "Pilot ends 17 Dec 2026" | the same, `renews_at`, `pilot_ends_at` | `subscriptionCloud`, `subscriptionPilot` |
| Price | `{ amount, currency, per }` | currency | "$0.50 per cell per month" (the cloud rate in the plan [PLAN · Commercials]) | the same, `plan.price` | `subscriptionCloud` |
| Limits | array `{ id, label, used, limit }`; `limit` null for none | cells, workspaces, features | "1,596 of 5,000 cells" with a Progress bar; "Included" when `limit` is null and the feature is on | the same, `limits[]` | `subscriptionCloud` (cells 1,596 of 5,000) |
| Pending change | `{ plan_name, takes_effect_at }` or null | — | the pending line (section 8) | the same, `pending_change` | `subscriptionChangePending` |
| Plans on offer | array `{ id, name, price, cell_limit, takes_effect }` | — | the Select's options | the same, `available_plans[]` | `subscriptionCloud` (Cloud monthly, Cloud annual; **proposed** fixture values) |
| Period choice | `YYYY-MM`; from `periods[]` | — | "November 2026"; sets `?period=` | `GET /v1/organisations/{organisationId}/usage?period=` (**inferred**; the source names `GET /usage`) | `features/admin/mocks/plans.fixtures.ts` · `usageSample` |
| Usage rows | array `{ workspace_id, workspace_name, active_cells, reports, model_tokens }` | cells, reports, tokens | "North region", "956", "31", "184,200"; a missing figure is a dash with its reason, never zero | the same, `data[]`; fields from `commercial.usage_day` [04b] | `usageSample` (North region 956 cells; South region 640; **proposed** counts) |
| Usage totals, complete | totals; boolean | — | the totals row; `complete` false gives the partial banner | the same, `totals`, `complete` (**inferred**) | `usageSample`, `usagePartial` |
| Payment method | `{ brand, last4, exp_month, exp_year }` or null | — | "Visa ending 4242" · "Expires 08/2028"; null on `kind: invoice` | the same, `payment_method` (**inferred**; no more than the provider returns) | `subscriptionCloud`, `subscriptionInvoiceBilled` (null) |
| Hosted-page link | `{ url }` | — | the browser goes to it | `POST /v1/organisations/{organisationId}/payment-method/session` (**inferred**) | `paymentSessionSample` (a local mock page) |
| Invoices | array `{ id, number, issued_at, amount, currency }`; 50 a page [DID · Conventions] | currency | "INV-2026-011" · "1 Nov 2026" · "$478.00" | `GET /v1/organisations/{organisationId}/invoices` → `data[]`, `next_cursor` (**inferred**) | `invoicesSample` (3), `invoicesEmpty`, `invoicesLong` (60 rows, faker on a fixed seed) |
| Invoice file | PDF stream | — | the browser's download | `GET …/invoices/{invoiceId}/download` (**inferred**; the format is J18-Q5) | `invoiceFileSample` |
| Plan change | `{ plan_id }` → `{ status, redirect_url }` | — | `redirect_url` set when the provider needs the person | `POST /v1/organisations/{organisationId}/subscription/change` with `Idempotency-Key` (**inferred**) | `planChangeAccepted`, `planChangeNeedsPayment` |
| Last workspace, its zone | ID; IANA zone | — | the zone line | `GET /v1/me` → `workspaces[]` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.orgAdminSaas` (**proposed** name) |

The clock is `clockFixtures.referenceMorning`, 18 Nov 2026 · 08:40 Asia/Riyadh. Usage is counted nightly, so the latest full day is 17 Nov 2026.

**Mock rule** (Phase 3): the mock change answers by the chosen plan's id: `cloud_annual` is accepted and shows the pending line; `needs_payment` returns a `redirect_url` to a local page that returns with `?payment=updated`. Writes change an in-memory copy and raise a mock event [06 §7].

Scenarios: default `subscriptionCloud`, pilot, invoice-billed, no plan, change pending, partial usage, empty invoices, slow, error (503), no permission (403), flag off (a SaaS fixture with the flag off). Stale and Not enough data do not apply.

No payment provider is connected yet (J18-Q1, backlog B170). Until one is, `changePlan` and `startPaymentSession` answer 503 `/problems/billing-not-configured`, and the action shows its error. The reads still show the stored plan and usage (finish-fast wave 2).

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Choose a period | The Period select | Sets `?period=`; the usage table reloads | `usage.read` | none | The status says "Usage for {month} shown" | Inline "Couldn't load usage." with "Retry" |
| Change plan | "Change plan" opens the panel; "Change to {plan}" sends it | `POST …/subscription/change`. Done in place, or the browser goes to the provider's hosted page when payment is needed | `billing.manage` | The panel is the confirmation: it shows the price, the cell limit and the effective date (J18-Q4) before the button | Toast "Plan change requested · {plan}"; the pending line shows. After a hosted payment, the page returns with the change shown | Alert toast "Couldn't change the plan" with "Retry"; the choice is kept |
| Update card | Secondary "Update card" | `POST …/payment-method/session`, then the browser goes to the provider's page. Nothing is typed in CellScribe | `billing.manage` | none | On return: toast "Card updated" (`?payment=updated`); the card line shows the new card | On return with `?payment=cancelled`: Mist line "Card not changed". Failure to start: alert toast "Couldn't open the payment page" with "Retry" |
| Download an invoice | Small tertiary "Download" on a row | `GET …/download`; the browser saves the file | `billing.manage` | none | The status says "Invoice {number} downloaded" | Alert toast "Couldn't download the invoice" with "Retry" |
| Show more | Tertiary small "Show more" | Loads the next page of invoices | `usage.read` | none | Rows added; focus stays on the button | Inline "Couldn't load more invoices." with "Retry" |
| Open licence | Small secondary in the no-plan state | Opens J19 | `licence.read` | none | J19 opens | Disabled with its reason |

Without `billing.manage`, "Change plan", "Update card" and each "Download" show disabled, with the reason on hover and focus: "Ask an organisation admin." [06 §8]. The query value `?payment=` is read once, announced, then removed from the address (inferred).

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default | subscription `active` | Title "Plans and usage". Line "Your plan, what it allows, what you use and what you have paid." Cards "Plan", "Feature limits", "Usage", "Payment method", "Invoices". RuleRows "Plan", "Status", "Billing period", "Renews", "Price". Button "Change plan". Usage caption "Usage by workspace"; headers "Workspace", "Active cells", "Reports", "Model tokens"; totals row "Total". Payment line "Visa ending 4242 · Expires 08/2028"; Mist line "Card details are entered on the payment provider's page, not in CellScribe."; button "Update card". Invoice caption "Invoices"; headers "Invoice", "Date", "Amount"; row action "Download" |
| Panel open | "Change plan" pressed | Field label "New plan"; RuleRows "Price", "Cell limit", "Takes effect"; buttons "Change to {plan}", "Cancel" |
| Pilot | `kind` pilot | Pill "Pilot". Banner (info): "**Your pilot ends on {date}.** Choose a plan to keep your cells and reports." Button "Choose a plan" in place of "Change plan" |
| Change pending | `pending_change` set | Banner (info): "**Plan change requested.** {plan} starts on {date}." The panel is closed and "Change plan" is disabled with the reason "A change is already waiting." |
| Payment due | status `past_due` | Pill (warning) "Payment due". Banner (warning): "**The last payment didn't go through.** Update your card." |
| Invoice billing | `kind` invoice | Payment card: "Billed by invoice" · "Your invoices are sent as agreed in your contract." No "Update card". Pill "Invoice" (outline) |
| No plan | `subscription` null (J18-Q1) | In the Plan card: "No plan on this organisation" · "Self-hosted installs run on a licence file." · small secondary "Open licence". The other cards are hidden |
| Partial data | `complete` false | Banner (info): "**Usage for {date} isn't counted yet.** Figures update after the nightly count." |
| Empty, invoices | no invoice | In the Invoices card: "No invoices yet" · "Your first invoice appears after your first billing date." |
| Loading | first load | Cards in skeleton in their own layout, 56 high rows; `aria-busy="true"` |
| Validation | the change panel | New plan: "Choose a plan." Same plan: "You're already on this plan." Input is kept |
| Error | a read fails | In the card concerned: critical icon and "Couldn't load {the plan, the usage, the invoices}" · the shared cause line, then "Nothing was lost." (06 §9) · "Retry". The other cards stay |
| No permission | no `usage.read`, or 403 | Access denied (A8) in place. An admin without `billing.manage` sees the page with the three actions disabled |
| Flag off | `plans_and_licence` off | Page not found (A9); the settings entry is hidden |
| Success | an action finished | The toasts of section 7 |
| Rate limited | 429 | Alert toast: "Too many requests. Try again in {seconds} seconds." |

Waiting for approval, Stale, Not enough data and Offline do not apply.

## 9. Overlays and emails

- The frame's O1 to O4 (C1) and O14 Session ending [06 §4]. O4's help for this page: "Your plan sets what CellScribe may use. Usage is counted every night."
- No overlay is opened: the change is an inline panel (as D12's add panel, settled there). No email is sent from this page; the provider sends its own receipts (J18-Q7).
- The panel keeps the chosen plan on navigation within the page; the unsaved-changes guard applies [06 §10].
- Live updates: the store reloads on mount and on return from the hosted page; the provider's webhook changes the subscription on the server, so a mock event stands in for it in Phase 3.

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The settings menu keeps its width and the content column takes the room; side cards, forms and dialogs keep their desktop width |
| Desktop, 1280 and up | The settings menu first, with one column of cards beside it, 20 apart; RuleRows in two columns; tables with all columns |
| Laptop, 1024 to 1279 | The icon rail; "Reports" and "Model tokens" fold under the workspace name |
| Tablet, 768 to 1023 | The menu sheet; padding 24 [02 · DS4]; the settings menu is a full-width disclosure Button, first in the order, with the content column under it; targets 44 for coarse pointers [02 · DS5] |
| Phone, under 768 | The bottom bar; padding 16. Usage and invoice rows become cards [board tables]: name or number with the amount, then "Active cells · Reports · Tokens" or "Download". "Change plan" and "Update card" at full width; the panel's buttons stack |

## 11. Motion

- The page-change preset (fade, 8 px rise, `--dur-panel`) from the layout [06 §4]; reduced motion: fade.
- The change panel and the settings disclosure open with a height and fade change over `--dur-menu`; reduced motion: no movement. Progress bars change width over `--dur-menu`; reduced motion: they set at once. Toasts slide over `--dur-panel`; reduced motion: fade. Skeletons pulse, still under reduced motion [05 §8].

## 12. Accessibility

- `main` holds an `h1` "Plans and usage" and an `h2` per card. The settings menu is `nav aria-label="Settings"` with `aria-current="page"` here. Tables have captions; the Select has a visible label.
- Keyboard order: the skip link, the settings menu, "Change plan" and its panel, the limits, the period select, the usage table, "Update card", the invoice rows and their buttons, "Show more". The panel takes focus on its Select when it opens and returns it to "Change plan" when it closes.
- Progress bars carry `role="progressbar"` with the used and limit as `aria-valuenow` and `aria-valuemax`, and the text "1,596 of 5,000 cells" beside them. Banners are `role="status"`; a failed action is `role="alert"`; the period change and downloads are announced in a `role="status"` region.
- Status is word plus icon, never colour alone [MP 6.11]. `--focus-ring` on every control; AA in both themes; cards turn solid under reduced transparency (P43). The link to the provider's page names the destination: "Update card, opens the payment page".

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | With `plans_and_licence` off the route is A9 and the entry is hidden | "J18 is not found with the flag off" |
| 2 | Without `usage.read` the page is A8 | "J18 shows access denied without the capability" |
| 3 | The page shows plan, status, period, price, limits and the card line | "J18 shows the plan" |
| 4 | The period select sets `?period=` and reloads usage with its total | "J18 shows usage by period through the address" |
| 5 | A missing figure is a dash with a reason, never zero | "J18 tells zero from missing" |
| 6 | Changing a plan shows the price and effective date, posts, and shows the pending line | "J18 changes the plan" |
| 7 | A change that needs payment sends the browser to the hosted page; no card field exists in CellScribe | "J18 hands payment to the hosted page" |
| 8 | Returning with `?payment=updated` toasts once and clears the address | "J18 handles the return from the payment page" |
| 9 | An invoice downloads; a failure shows the alert toast with Retry | "J18 downloads an invoice" |
| 10 | Without `billing.manage` the three actions are disabled, focusable, with a reason | "J18 explains the disabled actions" |
| 11 | Pilot, pending, payment due, invoice billing, no plan, partial and empty states show their copy | "J18 shows its states" |
| 12 | Tables become cards under 768; the menu is a disclosure under 1024 | Playwright: "J18 adapts at 1024 and 390" |
| 13 | No serious or critical axe violation in both themes at 1440, 1024 and 390 | Playwright: "J18 passes accessibility checks in both themes" |

**Before the V1 build:**

- **J18-Q1 (user) · The payment provider.** The sources say "a merchant-of-record provider" and warn to confirm payouts to the company's country first; none is chosen. This spec proposes, as **inferred**, that the provider's hosted page holds all card details and CellScribe shows brand, last four digits and expiry only. Which provider? The answer fixes the hosted page, the return address and the webhook.
- **J18-Q1b (architect) · Plans on SaaS and self-hosted.** `plans_and_licence` covers J18 and J19 together. See J19-Q1; the no-plan copy above is this spec's answer for V1.
- **J18-Q2 (user) · The plans.** The sources say "subscription plans with feature limits", a $0.50 per cell per month cloud rate, a 30-day pilot up to 1,000 cells, and "draft the subscription tiers" as open work. Tier names, limits and prices are not set; fixtures use placeholders. Tell us the tiers when drafted.
- **J18-Q3 (architect) · Subscription status.** The status set (`active`, `pilot`, `past_due`, `cancelled`) is **inferred**; the provider's own statuses decide. The same for what happens at a failed payment.
- **J18-Q4 (user) · Change rules.** Whether a change takes effect now or at the next renewal, whether it is prorated, and whether going down needs a confirmation (O13) are not in the sources. Recommendation: effective at the next renewal, shown in the panel, with no extra overlay.
- **J18-Q5 (user) · Invoice file.** The format (PDF from the provider, or made by CellScribe) is not in the sources. Recommendation: the provider's PDF; the invoice list may add a status column once the provider is known.
- **J18-Q6 (user) · True-up.** The yearly signed usage file for self-hosted installs [ARCH · Other flows] has no place in the inventory. See J19-Q8.
- **J18-Q7 (user) · Emails.** Whether receipts and failed-payment notices come from the provider or from CellScribe (an M-email) is open; this spec assumes the provider.
- **J18-Q8 (user) · Time zone.** An organisation has no zone, so dates use the last workspace's (P53), named. Alternative: UTC named.
- **J18-Q9 (architect) · Metering basis.** What "active cells" means over a month (peak, average or the last day) and what happens above a plan's cell limit (blocked, or billed). Not in the sources; the usage table shows the API's figure.

**Built in batch 3.8** (7 Dec 2026), on mock data behind its flag:

- Choices made while building and points still open: [notes](../reviews/3.8/notes.md); the endpoints: [contract](../reviews/3.8/contract.md).
- Decisions that wait for approval: P261 to P269 (02c §21).
