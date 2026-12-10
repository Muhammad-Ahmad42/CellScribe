# Contrast over the image ground, Midnight at 1440 (B48, C1 §12, 05 §13)

Measured on the mock build, Home, North region, release V1 with `field` and `manager_pages` off. Each figure is the colour the browser computes (blended over the pixel where it has alpha) against the brightest pixel in the element's box in a capture taken with that text and those icons made transparent, so the ground, the glass and the pills are what a person sees. Thresholds: 4.5:1 for text, 3:1 for icons and parts. Positions are page pixels.

| Part | Foreground | Lowest ratio | Brightest spot | Result |
| --- | --- | --- | --- | --- |
| Rail items' text (`rail-text`) | 157, 178, 169 | 7.46 (Reports) | (84, 326) | Pass |
| Rail logo wordmark (`rail-text-strong`) | 234, 242, 238 | 14.81 | (142, 40) | Pass |
| Rail items' icons | 157, 178, 169 | 7.60 | (26, 118) | Pass |
| Rail count on `rail-count` (Approvals, 3) | 234, 242, 238 | 11.94 | (201, 252) | Pass |
| Current item, `on-nav-active` on `nav-active` (Home) | 110, 231, 183 | text 7.98, icon 8.07 | (64, 81) | Pass |
| Current item's count, `on-nav-active` on `nav-count-current` (E7, Approvals current) | 110, 231, 183 | 5.43 | (201, 252) | Pass |
| Logo mark's bars on the mint square | 5, 46, 31 | 5.84 | (27, 30) | Pass |
| Top bar before glass: workspace name | 234, 242, 238 | 8.28 | (367, 35) | Pass |
| Top bar before glass: help, bell, chevron (parts) | 157, 178, 169 | 4.57 (chevron) | (415, 39) | Pass |
| Top bar before glass: avatar initials | 5, 46, 31 | 5.84 | (1380, 24) | Pass |
| Top bar after glass (scrolled 400, `glass` 86 %, blur 16): workspace name | 234, 242, 238 | 12.56 | (309, 23) | Pass |
| Top bar after glass: help, bell, chevron | 157, 178, 169 | 6.45 (chevron) | (400, 24) | Pass |
| Settings column on its panel (`glass-panel` 70 %, blur 24, `glass-line`; `/account/profile`, design review fix): group labels (`rail-text`) | 157, 178, 169 | 7.53 (Workspace) | (303, 118) | Pass |
| Settings column on its panel: items (`rail-text`) | 157, 178, 169 | 7.24 (Email agent settings) | (436, 312) | Pass |
| Settings column on its panel: current item, `on-nav-active` on `nav-active` (Profile) | 110, 231, 183 | 8.60 | (303, 725) | Pass |

No failure. Notes:

- The lowest rail text figure sits on the image's brightest hexagon line; Settings has the most room (8.30).
- "After glass" was measured over an empty page body (a tall spacer), so only the image shows through. The glass is 86 % opaque, so bright cards under it move the ground only slightly; re-run it on a built page when a real screen scrolls under the bar.
- The settings column was measured on `/account/profile` (Manager, North region as the last workspace) once it sat on the card panel; on the bare image the design review found 0.56:1 over the ground's bright dots.
- The notification dot was excluded from the bell's box. The bell glyph is drawn at 16 px, not 20 (see the shell diff report).
