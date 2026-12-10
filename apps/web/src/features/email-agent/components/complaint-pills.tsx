import { Pill } from "@/components/ui/pill";

import { STATE_LOOKS } from "../lib/complaint-codes";
import type { ComplaintWords } from "../lib/complaints-words";
import type { Complaint } from "../schemas/complaint-schema";

type StateProps = {
  state: Complaint["state"];
  words: ComplaintWords;
  size?: "md" | "sm";
};

export function ComplaintStatePill({ state, words, size }: StateProps) {
  return (
    <Pill {...STATE_LOOKS[state]} size={size}>
      {words.states[state]}
    </Pill>
  );
}
// A complaint's state as a Pill (F8 §8.1): an icon and a word.
