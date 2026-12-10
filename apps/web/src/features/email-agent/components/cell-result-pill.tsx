import { Pill } from "@/components/ui/pill";

import { RESULT_LOOKS } from "../lib/complaint-codes";
import type { ComplaintWords } from "../lib/complaints-words";
import type { Complaint } from "../schemas/complaint-schema";

type ResultProps = {
  result: Complaint["cells"][number]["result"];
  words: ComplaintWords;
};

export function CellResultPill({ result, words }: ResultProps) {
  return (
    <Pill {...RESULT_LOOKS[result]} size="sm">
      {words.results[result]}
    </Pill>
  );
}
// A serving cell's result as a small Pill (F8 §8.1): below normal, an outage, normal or no data, an icon and a word.
