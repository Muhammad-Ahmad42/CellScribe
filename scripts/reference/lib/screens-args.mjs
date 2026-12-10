export const TOLERANCE = 0.001;
export const THEMES = { midnight: "dark", daylight: "light" };

export function parseArgs(argv) {
  const values = Object.fromEntries(
    argv.filter((arg) => arg.startsWith("--") && arg.includes("=")).map((arg) => [arg.slice(2, arg.indexOf("=")), arg.slice(arg.indexOf("=") + 1)]),
  );
  const against = values.against ?? "corrected";
  if (!["corrected", "original", "redesign"].includes(against)) throw new Error(`--against must be corrected, original or redesign, not ${against}`);
  return {
    dist: values.dist ?? ".next-agents/screens",
    port: Number(values.port ?? 3720),
    out: values.out ?? "docs/implementation/reviews/3.1/visual",
    only: values.only ?? null,
    origin: values.origin ?? null,
    against,
    selfcheck: argv.includes("--selfcheck"),
    record: argv.includes("--record"),
  };
}

export function captureName(entry, theme) {
  return `${entry.board}--${theme}${entry.state ? `--${entry.state}` : ""}.png`;
}

export function listCaptures(states, only = null) {
  const all = states.flatMap((entry) => Object.keys(THEMES).map((theme) => ({ ...entry, theme, file: captureName(entry, theme) })));
  return only ? all.filter((shot) => shot.board === only || shot.file.startsWith(only)) : all;
}

export function checkStates(states) {
  const problems = [];
  for (const entry of states) {
    if (typeof entry.board !== "string") problems.push("an entry has no board");
    if (typeof entry.path !== "string" || !entry.path.startsWith("/")) problems.push(`${entry.board}: path must start with /`);
    if (!Array.isArray(entry.steps ?? [])) problems.push(`${entry.board}: steps must be a list`);
    for (const step of entry.steps ?? []) {
      if (!["click", "fill", "press", "wait", "blur"].includes(step.do)) problems.push(`${entry.board}: unknown step ${step.do}`);
    }
  }
  return problems;
}
// Parses the options of capture-screens (the reference set, --record) and builds the list of captures from the states file.
