# Brief · E3 upload shot

The user's request of 14 Dec 2026, made precise. Builder: one `frontend-builder` (Sonnet 5.5) for the court; the orchestrator makes the success animation and the spec, decision and ADR changes. Decisions: P289 (the upload starts on drop or choose), P290 (the court on E3), ADR 0039 (lottie-web).

## 1. What the user wants

Uploading on E3 becomes a shot at a basket, in CellScribe's colours:

1. **Easy aim.** While files are dragged over the drop area, a dotted arc runs from the pointer to the hoop, and the rim lights up. Any drop inside the area scores: the arc guides, it does not test skill.
2. **The flight is the upload.** On release each file becomes a round ball. Its place on the arc is the share of its bytes sent, so a fast upload flies fast and a slow one drifts. Nothing runs ahead of the real progress.
3. **Into the basket means received.** When CellScribe answers that it has the file, the ball drops through the net, a Lottie success burst plays over the hoop, "+1" rises and the counter "Uploaded {count}" ticks.
4. **Several files.** Each file has its own ball. E3 sends files in order, so the waiting balls rest on the floor and each flies when its bytes start.
5. **Every outcome has its own ending**, so the animation never celebrates a file that did not arrive (section 4).

## 2. Where

E3 only, inside the files card: E3's Dropzone becomes the court. O11, the rows, the footer and the side card keep their behaviour. E3's rows, status line and O11's announcer still carry every fact; the court adds nothing that only the eye can get.

## 3. Layout of the court

- The Dropzone box, taller than today: the prompt, "Choose files" and the note stay on the start side; the hoop (backboard, rim, net) sits on the end side in the upper half; the floor is the box's bottom edge. Logical sides: in a right-to-left page the court mirrors.
- The counter, a kit Pill "Uploaded {count}", sits in the court's top end corner. It counts the files CellScribe received in this visit (rows whose state is `received`, any file state).
- At 390 wide the court is shorter, the hoop smaller, the text above it; touch has no drag, so balls launch from "Choose files".
- Sizes from spacing tokens; add a token to `packages/tokens` if none fits. SVG coordinates inside a `viewBox`, and geometry computed from the measured box, are allowed (computed geometry).

## 4. Balls, by row state

| Row state (`store/upload-rows.ts`) | Ball |
| --- | --- |
| `ready`, waiting or queued | Rests on the floor near its launch point, side by side, with "CSV" or "XLSX" inside |
| `refused` (browser checks) | Appears at its launch point with a warning edge, shakes once and fades; never flies |
| `uploading` | Flies: position on the arc = shown progress (section 5); spins with distance |
| `received` | Finishes the arc through the net; the success burst, "+1" and the counter; then fades inside the net |
| `duplicate` | Hits the rim, bounces out to the floor with a warning edge, fades. No burst, no "+1" |
| `broken` | Loses height and falls to the floor where it is; stays, muted, until Retry (it relaunches from there) or the row goes |
| Row removed while uploading (Stop) | Drops straight down and fades |
| Back to `ready` after a 429 | Floats back to the floor |
| Row removed or cleared | Its ball goes |

## 5. The flight

- Path: a quadratic curve from the launch point L to the rim R, control point at the middle of L and R in x and above both in y by about a third of the court's height, kept inside the court. The rim is at 92 % of the path; the last 8 % is the drop through the net, played only on `received`.
- Shown progress chases the row's `percent` with a spring (Motion's `useSpring` on a MotionValue) and is clamped so it never passes the real value. The ball moves through MotionValues, with no React render per frame.
- Launch points: a drop gives one point for all its files (spread a little along the floor); "Choose files" launches from the button's centre; Retry from where the ball lies.
- A dotted trail shows the path still ahead of the ball.

## 6. Aim

- The Dropzone gains two optional, additive props: `onAim(point | null)` from drag over and leave, and a second argument to `onFiles(files, point?)` with the drop point relative to the box. Existing callers are unchanged.
- While aiming: the dotted arc from the pointer to the rim, the rim in `primary`, the box in P64's active look.

## 7. Upload starts on drop or choose (P289)

Dropping or choosing files adds them and starts sending at once, in order; there is no second click. Files waiting their turn keep "Remove". The footer's primary stays for rows that are `ready` and not sent (after a 429, or a file added while others upload) and reads as today. Update E3's tests that expect the click.

## 8. The success burst

`components/media/success-burst.tsx`, made by the orchestrator: `<SuccessBurst className onDone />` plays once on mount (lottie-web's light SVG player, loaded with a dynamic import on first use; our own animation `components/media/assets/success-burst.json`), coloured by tokens through its layer classes, and calls `onDone` when it ends. The court mounts one per received ball over the hoop and unmounts it on `onDone`; at most three alive.

## 9. Reduced motion and access

- Reduced motion (`useReducedMotion`, and Motion's `skipAnimations` in tests): the hoop and the counter show; no balls, arc, burst or "+1". Rows are unchanged.
- The court's SVG is `aria-hidden`. Keyboard use, focus and the announcements are unchanged. AA contrast for the counter in both themes.

## 10. Files and ownership

The builder owns:

- `features/analyses/components/`: `upload-court.tsx`, `upload-hoop.tsx`, `upload-ball.tsx`, `upload-aim.tsx`, `upload-counter.tsx`, `file-dropzone.tsx`, `upload-files-card.tsx`; their tests.
- `features/analyses/lib/shot-path.ts` (pure geometry: control point, point at t, spread, mirroring) and `shot-fate.ts` (row state to ball phase), with tests.
- `features/analyses/hooks/`: `use-court-box.ts` (ResizeObserver), `use-chased-progress.ts`, `use-shots.ts` (launch points by row key); `use-upload-page.ts` (P289); `use-uploads.ts` and the store only if P289 needs it.
- `components/ui/dropzone.tsx` (section 6, additive) and its test.
- `features/analyses/lib/upload-words.ts` and the E3 copy file for "Uploaded {count}".

The orchestrator owns `components/media/success-burst.tsx`, its JSON and test, the E3 spec, the decisions and the ADR.

## 11. Done when

- Typecheck, lint, unit tests of `apps/web` and the rule checks pass (comments, sizes, tokens: no hex, no px, no durations outside tokens; logical utilities; files under 200 lines, functions under 40).
- New tests: the path math (L, R, control point, t = 0 and 1, the rim at 0.92, mirroring); the chase never passes its target; each row state gives the ball of section 4; the court shows a ball per sendable row and none under reduced motion; the counter counts received rows; the Dropzone passes the drop point and calls `onAim`; choosing files starts the upload (P289).
- With the mock service, `slow` scenario files visibly fly slower than default ones; `16Nov` bounces off the rim; the `uploadDropped` variant falls short and relaunches on Retry.
