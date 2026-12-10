import type { Reply, Segment, TextBlock } from "../schemas/reply-schema";

type Draft = Reply["draft"];
type Mismatch = Draft["number_check"]["mismatches"][number];

const FIGURE = /\d+(?:\.\d+)?(?=%| cells)%?/g;

interface Check {
  known: ReadonlyMap<string, string>;
  quoted: ReadonlySet<string>;
  absent: string[];
  matched: number;
  mismatches: Mismatch[];
}

const shown = ({ value, unit }: Reply["figures"][number]) =>
  unit === "%" ? `${value}%` : String(value);

function checkOf(reply: Reply, text: string): Check {
  const known = new Map(
    reply.figures.map((figure) => [shown(figure), figure.fact_id] as const),
  );
  const written = new Set(text.match(FIGURE) ?? []);
  return {
    known,
    quoted: new Set(reply.message.body.content.match(FIGURE) ?? []),
    absent: [...known.keys()].filter((each) => !written.has(each)),
    matched: 0,
    mismatches: [],
  };
}

function figureOf(check: Check, text: string): Segment {
  const fact = check.known.get(text);
  if (fact) {
    check.matched += 1;
    return { figure: { text, fact_id: fact, check: "match" } };
  }
  if (check.quoted.has(text)) return { text };
  const source = check.absent.shift();
  check.mismatches.push({ figure: text, source_value: source ?? "—" });
  const fact_id = source && check.known.get(source);
  return fact_id ? { figure: { text, fact_id, check: "held" } } : { text };
}

function segmentsOf(check: Check, line: string): Segment[] {
  const segments: Segment[] = [];
  let from = 0;
  for (const found of line.matchAll(FIGURE)) {
    if (found.index > from) {
      segments.push({ text: line.slice(from, found.index) });
    }
    segments.push(figureOf(check, found[0]));
    from = found.index + found[0].length;
  }
  if (from < line.length) segments.push({ text: line.slice(from) });
  return segments;
}

function blockOf(check: Check, part: string): TextBlock {
  const lines = part.split("\n");
  if (!lines.every((line) => line.startsWith("- "))) {
    return { kind: "paragraph", segments: segmentsOf(check, part) };
  }
  const items = lines.map((line) => segmentsOf(check, line.slice(2)));
  return { kind: "list", items };
}

export function checkedDraft(
  reply: Reply,
  text: string,
): Pick<Draft, "body" | "number_check"> {
  const check = checkOf(reply, text);
  const body = text
    .split(/\n\s*\n/)
    .filter((part) => part.trim())
    .map((part) => blockOf(check, part));
  const { matched, mismatches } = check;
  const total = matched + mismatches.length;
  return { body, number_check: { matched, total, mismatches } };
}
// Mock only: the number check run again on an edited reply: its figures against the facts, one the email itself quotes left as text.
