import type {
  IgnoredFilter,
  WorklistPage,
  WorklistQuery,
  WorklistRow,
} from "../lib/worklist-page-types";
import { causesFixtures } from "./causes.fixtures";
import {
  bandsFixtures,
  groupSites,
  groupsFixtures,
  kpisFixtures,
} from "./filter-options.fixtures";
import { faultSignaturesFixtures } from "./fault-signatures.fixtures";
import { offsetOf, variant } from "./mock-reads";
import { withTriage } from "./triage-memory";
import { worklistRows } from "./worklist-page.fixtures";
import { rowSorter } from "./worklist-page-sort";

const ROWS = worklistRows();

const causeCodes = new Set([
  ...causesFixtures.wider.data.flatMap((f) => f.causes.map((c) => c.code)),
  ...ROWS.flatMap((row) =>
    row.kind === "issue" ? [row.likely_cause?.code ?? ""] : [],
  ),
]);

export const worklistRowById = (id: string) =>
  ROWS.find((row) => row.id === id) ?? null;

const signatureOf = (id: string | null) =>
  faultSignaturesFixtures.faultSignaturesSample.data.find((r) => r.id === id);

function known(query: WorklistQuery) {
  const ignored = new Set<IgnoredFilter>();
  const keep = <T>(name: IgnoredFilter, values: T[], ok: (v: T) => boolean) => {
    if (values.some((value) => !ok(value))) ignored.add(name);
    return values.filter(ok);
  };
  const [group = null] = keep("group", query.group ? [query.group] : [], (g) =>
    groupsFixtures.list.data.some((item) => item.id === g),
  );
  const band = keep("band", query.band, (b) =>
    bandsFixtures.north.data.includes(b),
  );
  const [kpi = null] = keep("kpi", query.kpi ? [query.kpi] : [], (k) =>
    kpisFixtures.catalogue.data.some((item) => item.code === k),
  );
  const cause = keep("cause", query.cause, (c) => causeCodes.has(c));
  const signature = query.signature ? signatureOf(query.signature) : null;
  if (query.signature && !signature) ignored.add("signature");
  const filters = { ...query, group, band, kpi, cause };
  if (variant() === "filtersUnknownValue") ignored.add("band");
  return { filters, signature: signature ?? null, ignored: [...ignored] };
}

function causeCode(row: WorklistRow) {
  return row.kind === "issue" ? row.likely_cause?.code : row.cause?.code;
}

function matches(row: WorklistRow, query: WorklistQuery, sig: string | null) {
  const cell = row.kind === "issue" ? row.cell : null;
  const site = cell ? Number(cell.site) : -1;
  const text = query.q?.trim().toLowerCase();
  return (
    (!text || (cell?.name.toLowerCase().includes(text) ?? false)) &&
    (!query.group || (cell !== null && groupSites[query.group]?.(site))) &&
    (!query.band.length || query.band.includes(cell?.band ?? "")) &&
    (!query.severity.length || query.severity.includes(row.severity)) &&
    (!query.kpi || row.kpi.code === query.kpi) &&
    (!query.cause.length || query.cause.includes(causeCode(row) ?? "")) &&
    (!sig || causeCode(row) === sig)
  );
}

export function worklistPage(frame: WorklistPage, query: WorklistQuery) {
  const { filters, signature, ignored } = known(query);
  const transport = signature?.family === "transport";
  const sigCause = signature ? (transport ? "x2_link_fault" : "none") : null;
  const rows = ROWS.filter((row) => matches(row, filters, sigCause))
    .map(withTriage)
    .sort(rowSorter(query.sort));
  const start = offsetOf(query.cursor);
  const end = start + query.limit;
  const group = groupsFixtures.list.data.find((g) => g.id === filters.group);
  return structuredClone({
    ...frame,
    day: query.day ?? frame.day,
    data: rows.slice(start, end),
    total: rows.length,
    next_cursor: end < rows.length ? String(end) : null,
    prev_cursor: start > 0 ? String(Math.max(0, start - query.limit)) : null,
    group: group ? { id: group.id, name: group.name, kind: group.kind } : null,
    signature: signature
      ? {
          id: signature.id,
          family: `${signature.family.charAt(0).toUpperCase()}${signature.family.slice(1)}`,
          name: signature.name,
        }
      : null,
    ignored_filters: ignored,
  });
}
// Mock only: the day's rows filtered, searched, sorted and paged as GET /worklist answers, unknown filter values left out and named.
