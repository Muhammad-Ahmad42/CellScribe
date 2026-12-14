const STEPS = [
  "w-0",
  "w-1/12",
  "w-2/12",
  "w-3/12",
  "w-4/12",
  "w-5/12",
  "w-6/12",
  "w-7/12",
  "w-8/12",
  "w-9/12",
  "w-10/12",
  "w-11/12",
  "w-full",
] as const;

export function fillClass(done: number, total: number): string {
  if (total <= 0) return STEPS[0];
  const step = Math.round((Math.min(done, total) / total) * (STEPS.length - 1));
  return STEPS[step] ?? STEPS[0];
}
// The progress bar's fill in twelfths as width classes, so the bar needs no inline style.
