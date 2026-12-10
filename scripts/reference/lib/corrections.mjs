const SCREENS = ["a1-sign-in", "d1-home", "e6-analysis-results", "d4-issue-analysis", "e7-approvals", "f5-reply-review"];
const E7 = ["e7-approvals"];
const ISSUE_HREF = "d4-issue-analysis.html";

const GROUND_CSS = [
  ".cs-card--tint { background: rgba(5, 60, 44, 0.82) !important; }",
  ".cs-chip.is-active { background: rgba(14, 42, 32, 0.9) !important; }",
  "::placeholder { color: #B2C5BD !important; }",
].join(" ");
const PILL_GROUND = "linear-gradient(rgba(249, 112, 102, 0.14), rgba(249, 112, 102, 0.14)), rgba(14, 24, 21, 0.70)";
const GROUND_SHADOW = [1, 2, 3, 6, 10].map((blur) => `0 0 ${blur}px #070E0C`).join(", ");

export const CORRECTIONS = [
  { id: "ground-contrast", source: "P161; reviews/3.2/contrast.md", boards: SCREENS, theme: "midnight", kind: "css", css: GROUND_CSS },
  { id: "d4-header-pill", source: "P161; 05 section 7, Q14", boards: ["d4-issue-analysis"], theme: "midnight", kind: "styleFirst", selector: "main h1 ~ * .cs-pill--critical, main h1 + * .cs-pill--critical", css: `background: ${PILL_GROUND};` },
  { id: "ground-layer", source: "P136, P177", boards: SCREENS, theme: "midnight", kind: "groundLayer" },
  { id: "a1-sso-note", source: "backlog B3; A1 AC1", boards: ["a1-sign-in"], kind: "remove", selector: "span.cs-muted", text: "Single sign-on arrives with V1" },
  { id: "release-tags", source: "backlog B3; P119", boards: SCREENS, kind: "remove", selector: "span.cs-tag", optional: true },
  { id: "e7-why-critical", source: "P58; E7 section 6 why", boards: E7, kind: "replaceText", from: "the assigned engineer reviews", to: "the assigned reviewer approves", optional: true },
  { id: "e7-assigned-reviewer", source: "P58; E7 section 2, state Waiting for others", boards: E7, kind: "replaceText", from: "the assigned engineer", to: "the assigned reviewer", optional: true },
  { id: "e7-rule-reviewer", source: "P58; E7 default, side card", boards: E7, kind: "replaceText", from: "Assigned engineer", to: "Assigned reviewer" },
  {
    id: "e7-advise-banner",
    source: "P69; E7 section 8, Agent level",
    boards: E7,
    kind: "replaceText",
    from: ": it drafts and you decide. Acting on its own with approval arrives in V1.",
    to: ": routine internal replies go out on their own; the rest wait for the named approver.",
  },
  { id: "d1-issue-links", source: "P58; D1 section 2", boards: ["d1-home"], kind: "linkRows", anchor: "#h-issues", cell: 0, href: ISSUE_HREF, style: "color: var(--primary-text);" },
  { id: "d1-rank-order", source: "P163; D1 AC9", boards: ["d1-home"], kind: "orderRows", anchor: "#h-issues", order: ["NR_0412_2", "NR_0291_3", "NR_0388_1", "NR_0107_2", "NR_0614_3"] },
  { id: "d1-upload-disabled", source: "P159; 07b files.upload", boards: ["d1-home"], kind: "addClass", selector: "button.cs-btn", text: "Upload files", className: "is-disabled" },
  {
    id: "e6-issue-links",
    source: "P58; E6 section 2",
    boards: ["e6-analysis-results"],
    kind: "linkRows",
    anchor: "#h-issues",
    cell: 1,
    target: "span[style*='font-weight: 500']",
    href: ISSUE_HREF,
    style: "font-weight: 500; color: var(--primary-text);",
  },
  {
    id: "d4-reject-reasons",
    source: "P100; O7 section 6.2, note",
    boards: ["d4-issue-analysis"],
    states: ["reject-the-note"],
    kind: "setChips",
    label: "Reason",
    labels: ["A figure is wrong", "The cause is wrong", "Not enough evidence", "Not a real issue", "Other"],
  },
  {
    id: "e7-reject-reasons",
    source: "P100; O7 section 6.2, note",
    boards: E7,
    states: ["reject-dialog"],
    kind: "setChips",
    label: "Reason",
    labels: ["A figure is wrong", "The cause is wrong", "Not enough evidence", "Not a real issue", "Other"],
  },
  { id: "ground-text", source: "P174; reviews/3.2/contrast.md", boards: SCREENS, theme: "midnight", kind: "groundText", shadow: GROUND_SHADOW },
];

export function correctionsFor(slug, state, theme) {
  return CORRECTIONS.filter((item) => item.boards.includes(slug) && (!item.states || item.states.includes(state)) && (!item.theme || item.theme === theme));
}
// The corrections of backlog B3 as data: which boards and states each applies to, and the edit it makes.
