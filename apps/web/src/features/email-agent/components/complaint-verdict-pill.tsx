import { Pill } from "@/components/ui/pill";

import { VERDICT_LOOKS } from "../lib/complaint-codes";
import type { ComplaintWords } from "../lib/complaints-words";
import type { Complaint } from "../schemas/complaint-schema";

type VerdictProps = {
  verdict: NonNullable<Complaint["verdict"]>;
  words: ComplaintWords;
};

export function ComplaintVerdictPill({ verdict, words }: VerdictProps) {
  return <Pill {...VERDICT_LOOKS[verdict]}>{words.verdicts[verdict]}</Pill>;
}
// A complaint's verdict as a Pill (F8 §8.1): the network check's finding in the DID's words, an icon and a word.
