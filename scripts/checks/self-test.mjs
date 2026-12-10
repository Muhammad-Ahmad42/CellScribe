import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { checkFile } from "./run-checks.mjs";

const banned = ["f", "r", "e", "e"].join("");
const lines = (count, text) => Array.from({ length: count }, () => text).join("\n");
const closingJs = "// Sample module used by the rule checks self-test.\n";
const closingPy = "# Sample module used by the rule checks self-test.\n";

const CASES = [
  ["clean TypeScript file", "apps/web/src/lib/format.ts", `export function formatCount(value: number): string {\n  return String(value);\n}\n${closingJs}`, []],
  ["missing closing comment", "apps/web/src/lib/a.ts", "export const a = 1;\n", ["6.1"]],
  ["extra comment", "apps/web/src/lib/b.ts", `// explains the constant\nexport const b = 1;\n${closingJs}`, ["6.1"]],
  ["block comment", "apps/web/src/lib/c.ts", `/* note */\nexport const c = 1;\n${closingJs}`, ["6.1"]],
  ["tool directive is allowed", "apps/web/src/lib/d.ts", `// eslint-disable-next-line no-console\nconsole.log(1);\n${closingJs}`, []],
  ["URL inside a string is not a comment", "apps/web/src/lib/e.ts", `export const docs = "https://example.com/a//b";\n${closingJs}`, []],
  ["regular expression with slashes", "apps/web/src/lib/f.ts", `export const pattern = /https?:\\/\\/[^/]+/;\n${closingJs}`, []],
  ["Python docstring", "apps/api/src/cellscribe/a.py", `def one():\n    """Returns one."""\n    return 1\n${closingPy}`, ["6.1"]],
  ["Python hash inside a string", "apps/api/src/cellscribe/b.py", `LABEL = "issue #4"\n${closingPy}`, []],
  ["YAML config", "infra/compose.yaml", 'services:\n  db:\n    image: "postgres:18"\n# Local services for development.\n', []],
  ["file over 200 lines", "apps/web/src/lib/g.ts", `${lines(201, "export {};")}\n${closingJs}`, ["6.2"]],
  ["test file may reach 250 lines", "apps/web/src/lib/g.test.ts", `${lines(230, "export {};")}\n${closingJs}`, []],
  ["function of 45 lines", "apps/web/src/lib/h.ts", `export function long() {\n${lines(43, "  step();")}\n}\n${closingJs}`, ["6.2"]],
  ["generic function of 45 lines", "apps/web/src/lib/h2.ts", `export function long<T extends Record<string, unknown>>(value: T) {\n${lines(43, "  step(value);")}\n}\n${closingJs}`, ["6.2"]],
  ["generic arrow of 45 lines", "apps/web/src/lib/h3.ts", `export const long = <T,>(value: T) => {\n${lines(43, "  step(value);")}\n};\n${closingJs}`, ["6.2"]],
  ["generic method of 45 lines", "apps/web/src/lib/h4.ts", `export const box = {\n  obtain<S>(key: string) {\n${lines(43, "    step(key);")}\n  },\n};\n${closingJs}`, ["6.2"]],
  ["Python function of 45 lines", "apps/api/src/cellscribe/c.py", `def long():\n${lines(44, "    step()")}\n${closingPy}`, ["6.2"]],
  ["two components in one file", "apps/web/src/components/ui/pair.tsx", `export function One() {\n  return null;\n}\nexport function Two() {\n  return null;\n}\n${closingJs}`, ["6.2"]],
  ["hard-coded CSS values", "apps/web/src/components/ui/x.module.css", ".x { color: #10B981; height: 40px; margin-left: 8px !important; transition: color 120ms; }\n/* Sample styles used by the self-test. */\n", ["6.5"]],
  ["CSS Module beside a component", "apps/web/src/components/ui/y.module.css", ".y { color: var(--text); block-size: var(--control-md); margin-inline-start: var(--space-2); }\n/* Sample styles used by the self-test. */\n", ["6.5"]],
  ["token-only CSS in src/styles", "apps/web/src/styles/globals.css", ".y { color: var(--text); block-size: var(--control-md); margin-inline-start: var(--space-2); }\n/* Sample styles used by the self-test. */\n", []],
  ["Tailwind important modifier", "apps/web/src/components/ui/w.tsx", `export function W() {\n  return <i className="p-4 bg-surface-1!" />;\n}\n${closingJs}`, ["6.5"]],
  ["physical Tailwind utilities", "apps/web/src/components/ui/v.tsx", `export function V() {\n  return <i className="md:ml-2 text-left" />;\n}\n${closingJs}`, ["6.5"]],
  ["literal after an underscore in an arbitrary value", "apps/web/src/components/ui/t2.tsx", `export function T2() {\n  return <i className="shadow-[inset_0_0_0_1px_var(--color-border)] [transition:color_120ms]" />;\n}\n${closingJs}`, ["6.5"]],
  ["literal inside an arbitrary value", "apps/web/src/components/ui/t.tsx", `export function T() {\n  return <i className="w-[13px] bg-[#10B981]" />;\n}\n${closingJs}`, ["6.5"]],
  ["logical utilities and a token in an arbitrary value", "apps/web/src/components/ui/u.tsx", `export function U() {\n  return <i className="ms-2 ps-4 text-start rounded-lg border-red grid-cols-[repeat(auto-fit,minmax(min(var(--grid-min-card),100%),1fr))]" />;\n}\n${closingJs}`, []],
  ["token file may hold literals", "apps/web/src/styles/tokens.css", ":root { --night: #070E0C; --space-1: 4px; --dur-fast: 120ms; }\n/* Sample tokens used by the self-test. */\n", []],
  ["inline style and hex string", "apps/web/src/components/ui/z.tsx", `export function Z() {\n  return <i style={{ color: "#10B981" }} />;\n}\n${closingJs}`, ["6.5"]],
  ["inline style allowed for charts", "apps/web/src/components/data-viz/bar.tsx", `export function Bar({ width }: { width: number }) {\n  return <i style={{ inlineSize: width }} />;\n}\n${closingJs}`, []],
  ["any in a type", "apps/web/src/lib/i.ts", `export function parse(input: any): unknown {\n  return input as any;\n}\n${closingJs}`, ["6.6"]],
  ["forbidden word in a document", "docs/implementation/sample.md", `# Sample\n\nThe pilot is ${banned} for 30 days.\n`, ["6.10"]],
  ["forbidden word in product copy", "apps/web/src/features/home/copy.ts", `export const title = "Start your ${banned} pilot";\n${closingJs}`, ["6.10"]],
  ["identifier is not copy", "apps/web/src/lib/j.ts", `export const frozen = Object.${banned}ze({ a: 1 });\n${closingJs}`, []],
  ["reference folder is exempt", "reference/extracted/x.css", ".x { color: #fff }\n", []],
  ["the contract's root index may pass 200 lines", "packages/contracts/openapi/cellscribe.yaml", `${"a: 1\n".repeat(220)}# The root index.\n`, []],
  ["any other long YAML file is too long", "packages/contracts/openapi/paths/x.yaml", `${"a: 1\n".repeat(220)}# One example endpoint of the contract, used by the self-test.\n`, ["6.2"]],
];

function runCase(root, [name, path, content, expected]) {
  const target = join(root, path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
  const result = checkFile(target, root);
  const rules = [...new Set(result.problems.map((problem) => problem.rule))].sort();
  const passed = rules.join(",") === [...expected].sort().join(",");
  const detail = passed ? "" : `  expected [${expected}] got [${rules}] ${result.problems.map((problem) => problem.message).join(" | ")}`;
  return { passed, line: `${passed ? "PASS" : "FAIL"}  ${name}${detail}` };
}

const root = mkdtempSync(join(tmpdir(), "cellscribe-checks-"));
const outcomes = CASES.map((entry) => runCase(root, entry));
rmSync(root, { recursive: true, force: true });
const failed = outcomes.filter((outcome) => !outcome.passed).length;
process.stdout.write(`${outcomes.map((outcome) => outcome.line).join("\n")}\n${outcomes.length - failed} of ${outcomes.length} cases passed\n`);
process.exitCode = failed ? 1 : 0;
// Self-test for the rule checks: writes sample files to a temporary folder and compares the rules that fire.
