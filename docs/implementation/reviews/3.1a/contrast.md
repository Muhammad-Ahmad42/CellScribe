# Batch 3.1a · contrast with the pulse at its peak

Measured by the design reviewer on 25 Nov 2026 on the final build, in Midnight, as in [3.1's table](../3.1/contrast.md): the text's colour against the worst pixel in its box, the pulse held at its peak (17.5 %, `currentTime` 1250 + delay) against the same without it. Swept over scroll positions. Only text that crosses 4.5:1 because of the pulse is listed.

| Text | Screen · width | Without the pulse | At the peak | Where |
| --- | --- | --- | --- | --- |
| "2 h" | D1 · 768 | 4.54 | 4.41 | scroll 28, 179 of 320 px |
| "40 min" | D1 · 768 | 4.54 | 4.41 | scroll 56, 307 of 688 px |
| "15 min" | D1 · 768 | 4.67 | 4.48 | scroll 70, 1 px |
| "Notes waiting for review" | E6 · 390 | 4.56 | 4.43 | scroll 110, 226 of 2,130 px |

All four are texts P161 already corrects in batch 3.2: without the pulse they fall to 4.24 (D1 at 768) and 3.55 (E6 at 390) at other scroll positions. The correction is measured at the peak, so a text does not land on exactly 4.5 and fall below it again (by up to about 0.2).

**No crossing:** D4 at 1920 and 390; D1 at 1920, 1440, 1024 and 390 (one corner pixel of one word at one scroll position, 4.97 to 4.32, not behind a letter); F5 at 390; Settings at 1920 and 390. **No pulse at all:** sign-in and every page outside the frame. **Not measured at this peak:** E7 at any width (it had no crossing at 35 %), and E6, F5 and D4 at 1024 and 768.

**Without the pulse, text on the image's dots** (P174): A1's "Invitation only…" at 1920 (1.00), D4's "Ask about this issue" at 1920 while scrolling (1.62), D1's "Key KPIs" at 390 while scrolling (1.10).
