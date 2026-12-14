import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const openapi = new URL("../openapi/", import.meta.url);
const KEY = "parameters.yaml#/IdempotencyKey";
const REUSED = "./examples/idempotency-key-reused.yaml#/IdempotencyKeyReused";

interface Operation {
  file: string;
  method: string;
  text: string;
}

function read(name: string): string {
  return readFileSync(new URL(name, openapi), "utf8");
}

function blocks(text: string): string[] {
  return text.split(/\n(?=\S)/);
}

function keyedOperations(): Operation[] {
  const files = readdirSync(new URL("paths/", openapi)).filter((name) => name.endsWith(".yaml"));
  return files.flatMap((file) => {
    const parts = blocks(read(`paths/${file}`));
    const shared = parts.find((part) => part.startsWith("parameters:")) ?? "";
    return parts.flatMap((text) => {
      const method = /^(get|put|post|patch|delete):/.exec(text)?.[1];
      if (!method || !(text.includes(KEY) || shared.includes(KEY))) return [];
      return [{ file, method, text }];
    });
  });
}

function unprocessable(operation: Operation): string {
  const ref = /^ {4}"422": \{ \$ref: \.\.\/(\S+) \}$/m.exec(operation.text)?.[1] ?? "";
  const [file = "", name = ""] = ref.split("#/");
  if (!file || !name) return "";
  return blocks(read(file)).find((part) => part.startsWith(`${name}:`)) ?? "";
}

function named(operations: Operation[]): string[] {
  return operations.map(({ file, method }) => `${file} ${method}`);
}

function property(schema: string, name: string): string {
  return new RegExp(`^ {4}${name}:\\n(?: {6}.*\\n)+`, "m").exec(schema)?.[0] ?? "";
}

describe("the reused Idempotency-Key (07 §5; ADR 0031 · Q8)", () => {
  const keyed = keyedOperations();

  it("is answered 422 on every operation that takes an Idempotency-Key", () => {
    expect(keyed.length).toBeGreaterThanOrEqual(81);
    expect(named(keyed.filter((operation) => !unprocessable(operation).includes(REUSED)))).toEqual([]);
  });

  it("sits beside each operation's own 422 examples, which stay", () => {
    const bare = keyed.filter((operation) => !/^ {12}type: \/problems\//m.test(unprocessable(operation)));
    expect(named(bare)).toEqual([]);
  });

  it("is one shared example with the API's problem type, title and status", () => {
    const example = read("examples/idempotency-key-reused.yaml");
    expect(example).toMatch(/^ {4}type: \/problems\/idempotency-key-reused$/m);
    expect(example).toMatch(/^ {4}title: This request key was used for another request$/m);
    expect(example).toMatch(/^ {4}status: 422$/m);
    expect(read("responses.yaml")).toMatch(/^IdempotencyKeyReused:\n/m);
  });
});

describe("the live event's resource types (ADR 0031 · Q7)", () => {
  const schema = read("schemas/live-event.yaml");

  it("name `job` on job.progress, and say it maps to its run, file or load later", () => {
    const resourceType = property(schema, "resource_type");
    expect(resourceType).toMatch(/`job`,\s+`run`,\s+`file`\s+and\s+`load`\s+on\s+`job\.progress`/);
    expect(resourceType).toMatch(/maps to its run, file or load/);
  });

  it("give a job no version, as it has no ETag", () => {
    expect(property(schema, "version")).toMatch(/for a `job`, which has no\s+ETag/);
  });

  it("show a job's progress on the event stream", () => {
    const stream = read("paths/events.yaml");
    expect(stream).toMatch(/type: job\.progress\n +resource_type: job\n +resource_id: "\d+"\n +version: null\n/);
  });
});
// Tests that every keyed operation answers the reused key's 422 and that live events document the job resource type.
