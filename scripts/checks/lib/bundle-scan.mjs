import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";

export const MOCK_MODULE = /\.mock\.tsx?$|\.fixtures\.tsx?$|\/mocks\/|\/lib\/mock\/|\/src\/dev\//;
const PROJECT_PREFIX = /^(turbopack:\/\/\/)?\[project\]\//;

export function mapFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "cache" ? [] : mapFiles(path);
    return entry.name.endsWith(".map") ? [path] : [];
  });
}

function rawSources(map) {
  if (Array.isArray(map.sections)) return map.sections.flatMap((section) => rawSources(section.map ?? {}));
  const root = typeof map.sourceRoot === "string" ? map.sourceRoot : "";
  return (map.sources ?? []).filter((source) => typeof source === "string").map((source) => root + source);
}

export function normalise(source, mapPath, repoRoot) {
  const text = decodeURIComponent(source.replace(/^file:\/\//, ""));
  if (PROJECT_PREFIX.test(text)) return text.replace(PROJECT_PREFIX, "");
  if (/^[a-z]+:/i.test(text)) return null;
  const absolute = isAbsolute(text) ? text : resolve(dirname(mapPath), text);
  const path = relative(repoRoot, absolute).replaceAll("\\", "/");
  return path.startsWith("..") ? null : path;
}

export function modulesIn(distDir, repoRoot) {
  const modules = new Set();
  for (const mapPath of mapFiles(distDir)) {
    const map = JSON.parse(readFileSync(mapPath, "utf8"));
    for (const source of rawSources(map)) {
      const path = normalise(source, mapPath, repoRoot);
      if (path && !path.includes("node_modules/")) modules.add(path);
    }
  }
  return [...modules].sort();
}

export function mockModules(modules, sourcePrefix) {
  return modules.filter((path) => path.startsWith(sourcePrefix) && MOCK_MODULE.test(`/${path}`));
}
// Lists the project modules a Next build's source maps name, and picks out mock, fixture, lib/mock and dev/ modules among them.
