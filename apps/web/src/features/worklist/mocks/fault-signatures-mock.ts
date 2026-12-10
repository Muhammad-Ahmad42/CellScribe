import type {
  SignaturePage,
  SignatureQuery,
  SignatureRule,
} from "../lib/fault-signature-types";
import { offsetOf } from "./mock-reads";

type Key = "fired_cells_today" | "fired_90d" | "last_fired_day" | "name";

const keyOf = (sort: SignatureQuery["sort"]): Key =>
  sort.replace("-", "") as Key;

function compare(a: SignatureRule, b: SignatureRule, key: Key, down: boolean) {
  const x = a[key];
  const y = b[key];
  if (x === null && y === null) return a.name.localeCompare(b.name);
  if (x === null) return 1;
  if (y === null) return -1;
  if (x === y) return a.name.localeCompare(b.name);
  const order = x < y ? -1 : 1;
  return down ? -order : order;
}

export function rank(
  whole: SignaturePage,
  { family, sort, limit, cursor }: SignatureQuery,
): SignaturePage {
  const down = sort.startsWith("-");
  const key = keyOf(sort);
  const matching = whole.data
    .filter((rule) => !family || rule.family === family)
    .sort((a, b) => compare(a, b, key, down));
  const start = offsetOf(cursor);
  const end = start + limit;
  return structuredClone({
    ...whole,
    data: matching.slice(start, end),
    next_cursor: end < matching.length ? String(end) : null,
  });
}
// Mock only: the rules by family and one sorted column, a missing count last then by name, paged by offset like the API's cursor.
