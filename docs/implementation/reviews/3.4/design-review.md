# Batch 3.4 · design review

Read-only review of the email agent on 27 Nov 2026 by the design reviewer, on the lead's mock build (port 3741):
- 108 captures across the widths and themes, and 44 state captures;
- a runtime token audit;
- axe.

The captures and scripts are in `apps/web/.next-agents/design-review/`, which git ignores. The lead saved the report here. The "Status" lines record what was done: fix run W48, and the lead for F8's pills. No failure is open.

**Verdict: 5 failures, 8 warnings, 3 notes.**

## Fail

1. **F8's complaint view, all widths, both themes:** `hooks/use-heading-focus.ts` focuses the `h1` on load with no `outline-none`, so a square white outline shows. Status: fixed; the heading takes focus with no outline, through a shared `lib/focus/use-heading-focus.ts`.
2. **F1 at 390:** "Open emails" is 118 px wide; §10 asks for full width. Status: fixed, 358 of 358 px.
3. **F3 default, all widths, copy against §8:**
   - The type reads "KPI report" where the spec says "Scheduled KPI report".
   - The banner says "to Optimisation team" where it should say "to the Optimisation team".
   - The Drafted step shows "Audit record sealed", a second line §8 does not give.
   - The draft line says 06:41 and the banner 06:41, while the steps say 06:40.

   Status: fixed to §8's strings and times.
4. **F8's view, default:** the pills "Sender on the allowlist" and "Sender authenticated" are missing. Status: fixed by the lead from data: the complaint's message gains `gate_checks` in the contract, as F5's has, and F8 draws one pill per check (a failed check shows as failed). W48 first drew them unconditionally, which claimed checks no data backed.
5. **F2 at 1440:** the table is 1,131 px inside a 1,122 px frame, so it scrolls, against §10, and the State column touches the frame's edge. Status: fixed, 1,122 in 1,122.

## Warn

- **F1's mailbox error in Midnight:** a `PartError` inside the side Card gives two blurred layers; F2, F4, F6 and F7 drop the inner backdrop. Status: fixed, one layer.
- **Kit:** `ErrorState` and `PartError` have no `nested` prop, so features pass `panel-backdrop-none` beside Card's `panel-backdrop`, which works only by stylesheet order. Forward `nested`. Status: fixed; the five features use it.
- **F2 and F6:** the "Received on" and "Sent on" labels sit 8 px below "Type" and "State". Status: fixed on F2; F6 has no such labels.
- **F3 at 1440:** the tools table is 731 px in a 679 px frame, so the State column is cut. Status: fixed, 678.7 in 679.
- **F3 against F7:** the same held email lists different attachments, and F3's step line has a capital after its colon. Status: fixed.
- **F4:**
  - The phone cards print "— · waiting 14 min".
  - The first desktop row wraps two lines into a 48 px row.

  Status: the dash is gone; the first desktop row is still three lines, about 52 px against 48, since keeping it to one line widened the table past its frame. Open, for 3.5.
- **F1's empty state:** "Last email 08:37" shows beside "No emails yet". Status: fixed, "Last email: None yet".
- **F8:** its heading-focus hook duplicates the account feature's `useHeadingFocus`. Status: fixed; F8's own copy is no longer used and needs removing (your OK).

## Note

- In Daylight, F7's drawer and O6 blur over 86 % white, as F5 does. It stays one layer.
- O6's message has a frame inside a frame (two borders).
- Axe skips the sandboxed email frames.

## Checked and clean

- **Rules and tokens:** the rule checks find 0 problems in 419 files, and the runtime audit at 1440 finds every value is a token.
- **Layout:** no sideways page scroll at any of the six widths in either theme. At most one blurred layer, apart from F1's error state.
- **Axe:** no serious or critical issue in any capture or state.
- **Keyboard:**
  - Every control shows a focus ring, and F1's tab order follows §12.
  - O6 starts on "Back to edit", traps focus, skips the message body, and Escape returns focus to "Approve and send".
- **Preferences:** reduced motion leaves nothing animating; reduced transparency gives no blur.
- **Copy:** no forbidden words, and F1's states match §8 word for word.
- **F7:** the held mail is one `pre`, with no children, links or frame.
- **O6:** 560 px and centred from 768 up; 350 px with full-width buttons on the phone.
- **Kit changes:**
  - Card's `nested` variant, the centred docked-panel head and the new glyphs are right.
  - O11 exits through `AnimatePresence`, with a fade under reduced motion.
