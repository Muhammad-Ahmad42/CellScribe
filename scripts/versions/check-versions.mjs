import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const TIMEOUT_MS = 15000;

async function readJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { accept: "application/json" } });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

function licenceText(value) {
  const text = typeof value === "string" ? value : (value?.type ?? "");
  return text.split("\n")[0].slice(0, 40) || "not stated";
}

async function npmVersion(name) {
  const data = await readJson(`https://registry.npmjs.org/${name.replace("/", "%2F")}/latest`);
  const node = data.engines?.node ?? "";
  return { name, version: data.version, licence: licenceText(data.license), needs: node ? `Node ${node}` : "" };
}

async function pypiVersion(name) {
  const { info } = await readJson(`https://pypi.org/pypi/${name}/json`);
  const needs = info.requires_python ? `Python ${info.requires_python}` : "";
  return { name, version: info.version, licence: licenceText(info.license_expression ?? info.license), needs };
}

async function lookUp(names, read) {
  const rows = await Promise.all(
    names.map((name) => read(name).catch((error) => ({ name, version: `not found (${error.message})`, licence: "", needs: "" }))),
  );
  return rows.map((row) => `| ${row.name} | ${row.version} | ${row.licence} | ${row.needs} |`);
}

const packages = JSON.parse(readFileSync(join(here, "packages.json"), "utf8"));
const header = ["| Package | Latest version | Licence | Needs |", "| --- | --- | --- | --- |"];
const npmRows = await lookUp(packages.npm, npmVersion);
const pypiRows = await lookUp(packages.pypi, pypiVersion);
const date = new Date().toISOString().slice(0, 10);
process.stdout.write([`Checked on ${date}.`, "", "npm", "", ...header, ...npmRows, "", "PyPI", "", ...header, ...pypiRows, ""].join("\n"));
// Looks up the latest published version and licence of every package in packages.json on npm and PyPI.
