# Batch 3.1 · contrast over the Midnight ground (backlog B48)

Measured by the design reviewer on 24 Nov 2026 on the mock build: the computed colour against the worst pixel in the text's box, text and icon strokes hidden. "Drawn" is the capture viewport, where build and reference differ by at most 2 levels around that pixel. 900 and 390×844 are the worst over scroll positions, states at scroll 0. Pass is 4.5:1. Daylight was not measured beyond axe.

| Text | Screen | Width | Ratio | Owner | AA |
| --- | --- | --- | --- | --- | --- |
| "Open approvals", tinted card | D1 | 1440 drawn / 900 / 390 | 4.08 / 4.13 / 4.02 | reference | fails |
| "2 h", "40 min" | D1 | 1440 drawn / 900 | 4.42, 4.42 / 4.41, 4.48 | reference | fails |
| Waiting times | D1 | 390 | 4.19 to 4.42 | drawn style, no 390 reference | fails |
| "Critical" header pill | D4 | 1440 drawn / 900 / 390 | 3.70 / 3.26 / 3.98 | reference | fails |
| "All types", pressed | E7 | 1440 drawn / 900 | 4.34 / 4.35 | reference | fails |
| "All types", view only | E7 | 1440×900 | 4.17 | drawn style | fails |
| O7 placeholder | D4, E7, F5 | 1440 drawn / 390 | 3.93 / 3.93 | reference | fails |
| "Notes waiting for review" | E6 | 1440 drawn / 900 / 390 | at least 4.96 / 4.18 / 3.81 | drawn style; reference geometry passes | fails off it |
| Unselected tabs | E7 | 390 | 3.78, 3.98; view only 3.24 | drawn style, undrawn width | fails |
| "Decided today", view only | E7 | 1440×900 | 3.94 | drawn style | fails |
| "Go to the note" | D4 | 1024 / 768 / 390, lowest | 8.57 / 7.35 / 6.50 | build | fixed, passes |
| "Open cell page" | D4 | 390 | 4.40 | drawn style | fails |
| "Open data health", partial | D4 | 1440 / 1024 / 768 / 390 | 6.47 / 6.35 / 6.81 / 5.34 | build | fixed, passes |
| "Open the processing queue", failed | F5 | 1440 / 1024 / 768 / 390 | 12.12 / 12.38 / 12.26 / 11.73 | build | fixed, passes |
| Lowest text | A1 | 1440 / 390 | 5.84 | reference | pass |
| Lowest text | F5 | 1440 drawn / 900 / 390 | 4.93 / 4.55 / 4.79 | reference | pass |
| Banner links and D1's empty line | D1, E6, F5 partial | 1440×900 / 390 | at least 4.5 | build | pass |

**Drawn cases breaking AA for enabled text:** D1's "Open approvals" and the waiting times, D4's "Critical" pill, E7's pressed chip, and O7's placeholder. The reference itself draws them, so fixing them changes the reference (backlog B3) or the kit's colours, which is the user's decision. The three build rows were re-measured after the fix; D4's stale link is 6.75 / 5.24 / 4.94 / 5.13 at the same widths, and its superseded link 13.45. The rows marked drawn style at undrawn widths (E7's unselected tabs, D4's "Open cell page", D1's waiting times at 390, E6's tinted label, E7's view-only rows) can change without touching a reference; they were not re-measured after this batch's last change.
