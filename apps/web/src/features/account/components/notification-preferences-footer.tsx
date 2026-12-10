import { Button } from "@/components/ui/button";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { fillTemplate } from "@/lib/format";

import type { PreferencesWords } from "../lib/notification-preferences-words";

type NotificationPreferencesFooterProps = {
  workspace: string;
  words: PreferencesWords;
  busy: boolean;
  canSave: boolean;
  onSave: () => void;
};

export function NotificationPreferencesFooter(
  props: NotificationPreferencesFooterProps,
) {
  const { workspace, words, busy, canSave, onSave } = props;
  return (
    <div className="flex flex-wrap items-center gap-4 max-tablet:flex-col max-tablet:items-stretch">
      <Button
        kind="primary"
        loading={busy}
        disabled={!canSave}
        onClick={onSave}
        className="max-tablet:w-full"
      >
        {words.save}
      </Button>
      <span aria-live="polite" className="text-meta text-text-muted">
        {fillTemplate(words.applies, { workspace })}
      </span>
      <VisuallyHidden role="status">{busy ? words.saving : ""}</VisuallyHidden>
    </div>
  );
}
// J2's footer (J2 §4, §8): "Save changes" with its busy form, "Applies to …" read out on change, and the saving status.
