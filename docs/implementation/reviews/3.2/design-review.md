# Batch 3.2 · design review

By the design reviewer (Opus 5.5) on 25 and 26 Nov 2026, on the mock production build, with its own server and captures in the session's scratch folder. About 130 states of A2 to A7, B1 to B7 and O12 at 1440 and 390 in both themes, 24 of them also at 1920, 1280, 1024, 768 and 320; A8, A9 and the contrast and kit changes of the batch.

## First pass: not passed, 20 failures

| # | Found | Outcome |
| --- | --- | --- |
| 1 | B2's and B3's lists: options 20 high, the focus ring clipped, the list opened above and covered the card | Fixed: options 36 (44 on touch), the ring inside, at most 320 high, below the trigger at its width (B2 §10, B3 §10) |
| 2 | A long address left A2's banner and card | Fixed: banners wrap long words |
| 3 | B6's table: a role cut without a tooltip, the pill over its column, the table wider than its column at 1280, Email at 400 | Fixed: Email takes what is left and is cut with its tooltip, the other columns wrap, Email at 500 |
| 4 | B6's "Show more" on the image, outside the table | Fixed: a footer row of the table's card |
| 5 | B6's side card 16 × 20 | Fixed: 18 × 20 |
| 6 | O12's banner at the top of the scroll, out of view after a failed send | Fixed: above the actions |
| 7 | O12 at 390 with three people: the whole dialog scrolled, the actions out of view | Fixed: only the rows scroll |
| 8 | O12 sending: a grey primary, "Add a person" still live, no description after a 429 | Fixed |
| 9 | O12 on touch: fields 40, checkboxes 24, Remove squeezed | Fixed: 44 |
| 10 | Errors without a heading on A2, A3, A5, B1 to B3; Retry left focus nowhere | Fixed: a focused h1; after Retry, focus goes to the page's h1 |
| 11 | A3's error showed a bare code | Fixed: "Reference …" |
| 12 | The guard's question left focus nowhere after "Stay" or Escape; an empty body doubled a gap | Fixed |
| 13 | Tertiary buttons stood inside the column (B2, B3, O12) | Fixed |
| 14 | A4's secondary button drawn as a large primary | Fixed |
| 15 | Small links 16 high on touch | Fixed, except A1's "Forgot password?" (below) |
| 16 | A2's rules 16 under the input | Fixed: 6, as a field's help |
| 17 | B3's help broke "…" from its domain | Fixed: a word joiner |
| 18 | A long zone or country wrapped in the Select; a hyphen for minus | Fixed: cut to one line; offsets with a true minus |
| 19 | The ground shadow under a disabled button (D1) | Fixed: a disabled button takes `plain-text` |
| 20 | The setup skeleton's logo 40 | Fixed: 48 |

## Second pass: not passed, 8 failures

Rows 7 (with six people), 10 (B4), 13 (O12's Retry) and 15 (A1) were still failing; four were new: the lists in short windows (from fix 1), O12's rows in short windows, the held-back "Add a person" drawn grey, and `aria-hidden-focus` with B2's list open (older than the batch). All eight were fixed.

## Third pass: not passed, 2 failures, both from the second round's fixes

- **A1's "Forgot password?"** had been raised above the password field to reach 44, so a tap at the field's top opened A4. Its touch area now fills the space between the two fields and goes no further: 38 high, against DS5's 44; A1's drawn spacing leaves no more (WCAG 2.5.8's 24 is met). Recorded in P186.
- **O12's banner** sat in the scrolling body in short windows. It now stands above the actions, outside the scroll, and is brought into view when it appears.

The 16 rows fixed first were checked again with no regression, and axe found nothing serious with any list or menu open, in both themes.

## Fourth and fifth passes: passed

A1's link was fixed at the fourth pass: its touch area runs from the email field's bottom edge to the password field's top edge, 104 × 38, and covers neither; the show-password button keeps 44 × 44. O12's banner kept Cancel and Send in view only after the fifth: a dialog taller than the window now scrolls as a whole at every width, and O12's rows give up their 160 minimum while the banner shows. After a failed send the banner, Cancel, Send and the title are in view at 844×390, 640×400, 390×480, 390×600, 1440×900 and with six people at 390×844. O7 is unchanged at 844×390 and 1440×900.

**Verdict: passed.** One trade-off is recorded: in the three shortest windows the people's rows shrink out of sight while the banner shows; Retry and Cancel still work (backlog B72).

## Remarks left

B6's "Workspace" header is cut at 1280 with text 40 % longer; after the last "Show more", Tab starts at the first row; B5's conflict banner can be above the fold; B7's two "Retry" buttons share one name; B2's radio names repeat their help line; forced colours hide B1's dots. Backlog B72.
