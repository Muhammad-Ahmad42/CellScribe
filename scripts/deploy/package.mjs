import { createHash } from "node:crypto";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const args = process.argv.slice(2);
const option = (name) => {
  const at = args.indexOf(name);
  return at === -1 ? undefined : args[at + 1];
};
const version = option("--version");
if (!version || !/^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?$/.test(version)) {
  console.error("Usage: node scripts/deploy/package.mjs --version 1.2.3 [--out dir] [--with-images]");
  process.exit(2);
}
const outDir = resolve(option("--out") ?? join(root, "build", "deploy"));

const SOURCES = [
  "infra/deploy",
  "infra/postgres/initdb",
  "infra/keycloak/realm",
  "infra/keycloak/themes",
  "infra/clamav",
  "infra/backup",
  "docs/run-live.md",
];
const SECRET_NAMES = [/\.vars$/, /^cellscribe\.settings$/, /^licence$/, /^\.env/, /\.key$/];

const keep = (source) => {
  const name = source.split("/").pop();
  return !SECRET_NAMES.some((pattern) => pattern.test(name));
};

const walk = (directory) =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });

const imageReferences = () => {
  const found = new Set([`cellscribe-api:${version}`, `cellscribe-web:${version}`]);
  for (const name of ["compose.prod.yaml", "compose.data.yaml"]) {
    const text = readFileSync(join(root, "infra/deploy", name), "utf8");
    for (const match of text.matchAll(/^\s+image:\s*(\S+)/gm)) {
      found.add(match[1].replaceAll("${CELLSCRIBE_VERSION:?set CELLSCRIBE_VERSION}", version));
    }
  }
  return [...found].sort();
};

const sha256 = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");

const stage = mkdtempSync(join(tmpdir(), "cellscribe-package-"));
const bundle = join(stage, `cellscribe-${version}`);
mkdirSync(bundle, { recursive: true });
for (const source of SOURCES) {
  const from = join(root, source);
  if (!existsSync(from)) continue;
  cpSync(from, join(bundle, source), { recursive: true, filter: keep });
}
const images = imageReferences();
writeFileSync(join(bundle, "images.txt"), `${images.join("\n")}\n`);
const files = walk(bundle).map((file) => ({
  path: relative(bundle, file),
  sha256: sha256(file),
  bytes: statSync(file).size,
}));
writeFileSync(
  join(bundle, "manifest.json"),
  `${JSON.stringify({ name: "cellscribe", version, images, files }, null, 2)}\n`,
);

mkdirSync(outDir, { recursive: true });
const tarball = join(outDir, `cellscribe-${version}.tar.gz`);
const packed = spawnSync("tar", ["-czf", tarball, "-C", stage, `cellscribe-${version}`], { stdio: "inherit" });
rmSync(stage, { recursive: true, force: true });
if (packed.status !== 0) process.exit(packed.status ?? 1);

if (args.includes("--with-images")) {
  const saved = join(outDir, `cellscribe-images-${version}.tar`);
  const result = spawnSync("docker", ["save", "-o", saved, ...images], { stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
  console.log(`Wrote ${saved}`);
}
console.log(`Wrote ${tarball} (${files.length} files, ${images.length} images)`);
// Builds the versioned self-hosted tarball: compose files, image references, realm, proxy, backup hooks and docs, never a secret.
