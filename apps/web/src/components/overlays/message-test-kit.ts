import { readFileSync } from "node:fs";
import { join } from "node:path";

type Tree = { [key: string]: unknown };

const isTree = (node: unknown): node is Tree =>
  typeof node === "object" && node !== null;

export function messagesOf(namespace: string): (key: string) => unknown {
  const file = join(process.cwd(), "messages", "en", `${namespace}.json`);
  const tree: unknown = JSON.parse(readFileSync(file, "utf8"));
  return (key) =>
    key
      .split(".")
      .reduce<unknown>(
        (node, part) => (isTree(node) ? node[part] : undefined),
        tree,
      );
}

export function wordsOf(namespace: string): (key: string) => string {
  const read = messagesOf(namespace);
  return (key) => String(read(key));
}
// Test helper: reads a message namespace from messages/en as the server's raw reader would, so tests use the real copy.
