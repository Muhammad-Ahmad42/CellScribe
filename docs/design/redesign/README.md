# CellScribe redesign · 27 Nov 2026

The user's instruction of 27 Nov 2026 (P243, [ADR 0023](../../implementation/adr/0023-redesign-network-globe.md)): every screen takes the look of [home-reference.webp](home-reference.webp), a premium dark telecom dashboard with a turning network globe behind the header. For Midnight's look and feel this reference now ranks above the export in `reference/`. Daylight keeps the export's colours, with the globe in soft mint behind it (P258). Layout, content, routes and behaviour still come from the specs.

## Files

| File | What it is |
| --- | --- |
| [home-reference.webp](home-reference.webp) | The target, 1672 × 941. It is the source for appearance only: its numbers, its KPI change badges and its card accent colours are illustrative, not data |
| [globe-look.webp](globe-look.webp) | The globe's look reference: a dotted Earth with a network shell. Its licence is unknown, so it is **not** shipped; the app draws its own globe |

## What changed for every screen

These come from tokens and the kit, so a screen gets them without being touched.

| Area | Now |
| --- | --- |
| Midnight palette | Night `#03100E`, card `#0B201B` (on the ground `rgba(8, 27, 23, 0.94)`), raised `#0D2620`, hover `#12352B`, border `#1B4035`, emerald `#00D9A0`, turquoise `#19E6B4` for links and focus, text `#F1F7F4`, secondary text `#C1D0CA`, Critical `#FF515B`, Major `#F7B83E`, Minor `#93A9AD`, healthy `#21D69B`, new info `#52B9E9` and `text-subtle` `#91A69D` |
| Type | Page title 24/32, card heading 17/24, large figure 30/36, label 13/18, Home greeting 28/36 (`text-greeting`) |
| Sizes | Rail 232 wide, rail items 40 high, table rows 40 high, card padding 24 × 20, large radius 14, page gap 24, health ring 88 |
| Ground | The turning network globe (`components/media/network-globe.tsx`) replaces the export's image on every page with the image ground. Cards no longer blur what is behind them |
| Rail | The bare emerald logo, the current item as a soft square with an emerald edge (`--shadow-nav-active`, shared with the settings menu) and an emerald icon, wider group spacing, a slow ribbon of lines at its foot |
| Top bar | No bottom line until the page scrolls |
| Kit | `Card` takes `edge` (a status bar at the start); pills carry a thin edge in their tone; `IconTile` has `lg`; `PageHeader` has `titleSize="greeting"`; `Logo` has `bare`; chart lines are smooth (monotone, so no value overshoots) |

## How to bring another screen to the new look

1. Use the tokens and kit as they are; never write the reference's hex values into a component.
2. A card that needs attention takes `tone="tint"` with `edge="primary"`; a card that shows one severity takes `edge={SEVERITY_EDGE[severity]}` (from `components/ui/severity-pill.tsx`), as the KPI and episode cards do; never a colour picked for decoration.
3. A count or figure card uses the kit's `StatCard` (`components/ui/stat-card.tsx`, step 3.6c): a 14 px label, the 30 px figure, its lines below, 24 × 20 padding, `tint` for attention (emerald edge) or `edge` for one status. Do not write a feature's own stat card.
4. Card titles may carry a 20 px icon in front, in `text-primary-text` where it names the card's subject.
5. A list's filters are labelled dropdowns (`FilterSelect` for one choice, `FilterMultiSelect` for several, from `components/ui/`), as on the Emails page; never rows of chips or segments (P257). Tabs that switch views stay tabs.
6. Sparklines are lines only; leave out `area` unless the spec asks for it.
7. Check the screen at 1440 and 390 in Midnight and once in Daylight, and with reduced motion.

## The globe

| Layer | How | Motion |
| --- | --- | --- |
| Light | Two CSS radial gradients from the globe tokens | None |
| Halo | SVG: a shaded body, an atmosphere ring, a rim lit from above | Breathes over 16 s (opacity) |
| Globe | One canvas: about 17,000 land dots and sparse sea dots on an even grid, 34 hubs, 37 lifted links | Turns once in 120 s at up to 30 frames a second (15 on phones); each link lights in turn with a signal running along it; hubs send fading rings |
| Orbits | SVG: three orbits, far halves hidden behind the globe | A light travels each near half now and then (`stroke-dashoffset`) |
| Sparks | SVG: a mesh above the rim, 14 particles | Nodes pulse at staggered times; particles drift for 38 s and 52 s |

- The drawing code loads in its own chunk after the page, draws only while on screen, stops in hidden tabs, and uses no React state.
- Reduced motion: one still frame, no signals, pulses, particles or breathing.
- Phones: a smaller globe, further right and dimmed to 45 %, so it never sits bright behind text.
- Daylight shows the same globe in soft mint over its own white fill (P258, per-theme globe tokens); its cards stay solid. Only "Solid surfaces" and reduced transparency hide the whole ground.
- The land is drawn from simplified coastlines in `components/media/globe/land-*.ts`; they are decorative, not a map.

## Baselines (B83, P256)

The six designed screens' 26 captures (13 states, both themes) now compare with `baselines/`, taken from the built screens on 27 Nov 2026 with reduced motion, so the globe holds its still frame. Daylight keeps its colours but follows the redesign's layout, so the export's `reference/screenshots-corrected` no longer matches it; those files stay as the record of the export.

```
node scripts/reference/capture-screens.mjs --against=redesign            compares the 26 captures with these baselines
node scripts/reference/capture-screens.mjs --against=redesign --record   records them again, after an approved change of look
```

The first command needs a mock build in `apps/web/.next-agents/screens` (`node .next-agents/lead-pw/builder-build.mjs screens` from `apps/web`).
