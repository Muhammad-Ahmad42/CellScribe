import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const packageRoot = fileURLToPath(new URL("..", import.meta.url));
const manifest = JSON.parse(
  readFileSync(new URL("../package.json", import.meta.url), "utf8"),
) as {
  scripts: Record<string, string>;
};
const cli = fileURLToPath(
  new URL("../node_modules/openapi-typescript/bin/cli.js", import.meta.url),
);

function generateArgs(): string[] {
  const [command, ...args] = (manifest.scripts.generate ?? "")
    .split(/\s+/)
    .filter(Boolean);
  expect(command).toBe("openapi-typescript");
  return args;
}

describe("the generated contract types", () => {
  it("are generated with enum value arrays", () => {
    expect(generateArgs()).toContain("--enum-values");
  });

  it("match the contract, so nobody edited them and nobody forgot to regenerate", () => {
    const result = spawnSync(
      process.execPath,
      [cli, ...generateArgs(), "--check"],
      {
        cwd: packageRoot,
        encoding: "utf8",
      },
    );
    expect(result.stderr).not.toMatch(/✘/);
    expect(result.status, `${result.stdout}${result.stderr}`).toBe(0);
  }, 180_000);
});
// Tests that generated/schema.ts is exactly what the generate script makes from the contract.
