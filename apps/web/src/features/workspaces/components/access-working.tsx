import type { RowBusy } from "../lib/access-row-view";
import type { WorkspaceAccessWords } from "../lib/workspace-access-words";

type AccessWorkingProps = {
  words: WorkspaceAccessWords["working"];
  busy: RowBusy;
};

export function AccessWorking({ words, busy }: AccessWorkingProps) {
  return (
    <span role="status" className="sr-only">
      {busy ? words[busy.kind] : ""}
    </span>
  );
}
// I2's working status (I2 §8): "Changing the role" or "Removing access" read out while a row's write runs.
