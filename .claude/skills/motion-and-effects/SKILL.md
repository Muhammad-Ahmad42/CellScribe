---
name: motion-and-effects
description: Motion presets, glass, ambient backgrounds, reduced motion and reduced transparency for CellScribe. Use when a component or screen animates, sits on the background image, or uses blur.
---

# Motion and visual effects

## Motion presets

Timing comes from the export's tokens. Ease-out on the way in, ease-in on the way out.

| Token | Value | Used for |
| --- | --- | --- |
| `--dur-fast` | 120 ms | hover, press, colour |
| `--dur-menu` | 160 ms | menus, dropdowns, tooltips |
| `--dur-panel` | 200 ms | drawers, sheets, dialogs |

| What | Preset |
| --- | --- |
| Page change | a fade with an 8 px rise |
| Rail | the active pill slides between items |
| Cards | when clickable, lift to the overlay shadow on hover, at the fast duration (P42) |
| Dialogs | scale from 0.98 to 1 with a fade, over the export's plain scrim (P41) |
| Toasts and notifications | slide in and slide out |
| Skeletons | the export's pulse |
| Charts | data transitions, and a single line reveal on first render |
| Analysis progress | the real workflow steps, never a fake spinner |
| Lists | no stagger until a step value is approved (P42) |

Rules:

- Use Motion for React (`motion/react`) under `MotionConfig reducedMotion="user"`. Presets live in `apps/web/src/styles/` and are the only source of durations.
- Nothing loops except loaders, the pulse on the ground's dots (P157) and the sign-in ambient background.
- Every motion has a reduced-motion version: instant, or a plain fade.

## Glass

Follow `.cs-on-image` in `reference/extracted/cs-foundation.css` exactly.

- On the Midnight image ground, cards, table frames and the rail become glass panels: `--glass-panel`, blur 24, saturation 140 %, an inset highlight.
- Dialogs, menus and popovers use `cs-glass`: `--glass`, blur 16. Toasts and the bulk bar use the inverse colour, as the export draws them (P41).
- Cards and tables on the image are 70 % opaque, as drawn; glass overlays that carry data, and any new translucent surface, stay at least 86 % opaque (P41).
- Daylight uses solid surfaces.
- A ground provider tells components which ground they are on, so they switch to glass without rules of their own.
- When the user prefers reduced transparency, or picks solid surfaces beside the theme setting (P43), every surface is solid.
- Never more than two stacked blurred layers on screen. Never glass on glass. Never text or tables straight on the image: they sit on a panel. A status pill keeps its solid ground.

## Ambient backgrounds

One `AmbientBackground` component in `components/media/` with three modes:

| Mode | Where | Notes |
| --- | --- | --- |
| image | behind the Midnight app (the default) | the export's background image, its dots pulsing (P157): opacity only, in few steps, since every changed frame blurs the glass again |
| video | sign-in and first-time setup only | muted, looping, inline, poster shown first; paused for reduced motion, hidden tabs and data-saver connections; never behind dense data |
| shader | optional | a slow generated gradient in the brand greens, lighter than video |

A scrim keeps all text at AA contrast. Phones show the poster image instead of video.

## Checks before you finish

- [ ] Durations and easings come from tokens or presets only.
- [ ] The reduced-motion version exists and was tried.
- [ ] The reduced-transparency version is solid and readable.
- [ ] At most two blurred layers are stacked.
- [ ] Contrast holds over the image at the worst spot.
