export const WORKLIST_PAGE_VARIANTS = [
  "worklistStale",
  "worklistNoRun",
  "worklistViewer",
  "worklistChanged",
  "worklistPageFails",
  "triageFails",
  "triagePartlyFails",
] as const;
// D2's scenario switcher variants (D2 §6, §8): stale, no analysis, a viewer's rows, a changed list, a failed page and failed triage.
