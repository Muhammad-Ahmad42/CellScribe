import { ActionButton } from "@/components/ui/action-button";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { WorkspaceSettingsWords } from "../lib/workspace-settings-words";

type WorkspaceSettingsFooterProps = {
  words: WorkspaceSettingsWords;
  busy: boolean;
  dirty: boolean;
};

export function WorkspaceSettingsFooter({
  words,
  busy,
  dirty,
}: WorkspaceSettingsFooterProps) {
  return (
    <div className="flex items-center">
      <ActionButton
        type="submit"
        kind="primary"
        allowed={dirty}
        reason={words.nothingToSave}
        loading={busy}
        className="max-tablet:w-full"
      >
        {words.save}
      </ActionButton>
      <VisuallyHidden role="status">{busy ? words.saving : ""}</VisuallyHidden>
    </div>
  );
}
// J6's footer (J6 §4, §7): "Save changes" at the start, held back with "Nothing to save yet" until a field changes, and the saving status.
