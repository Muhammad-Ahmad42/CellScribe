export const doc = {
  h3: "text-card-heading",
  note: "text-meta text-text-muted",
  spec: "font-mono text-code text-text-muted",
  rule: "flex items-start gap-2 text-secondary",
  ruleMark: "mt-icon-nudge",
  stage:
    "relative overflow-hidden rounded-lg border border-border bg-bg text-text",
  swatch:
    "size-(--doc-swatch-size) shrink-0 rounded-(--doc-swatch-radius) shadow-[inset_0_0_0_var(--spacing-hairline)_var(--doc-swatch-ring)]",
} as const;
// The classes of the export's doc-h3, doc-note, doc-spec, doc-rule, doc-stage and doc-swatch, for the gallery boards.
