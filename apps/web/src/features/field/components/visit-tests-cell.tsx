import { testsLine } from "../lib/visits-view";
import type { VisitsWords } from "../lib/visits-words";
import type { Visit } from "../schemas/visits-schema";

type VisitTestsCellProps = { visit: Visit; words: VisitsWords };

export function VisitTestsCell({ visit, words }: VisitTestsCellProps) {
  const { plan, detail } = testsLine(visit, words);
  return (
    <div className="flex flex-col">
      <span>{plan}</span>
      <span className="text-meta text-text-muted">{detail}</span>
    </div>
  );
}
// A visit's tests (K13 §6): the plan's name over "At points", "Along a route" or its point count in Mist.
