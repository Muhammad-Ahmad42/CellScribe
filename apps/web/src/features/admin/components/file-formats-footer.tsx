import { ActionButton } from "@/components/ui/action-button";

import type { FileFormatsWords } from "../lib/file-formats-words";

type FileFormatsFooterProps = {
  testHeld: string | null;
  testing: boolean;
  canSave: boolean;
  saving: boolean;
  words: FileFormatsWords;
  onTest: () => void;
  onSave: () => void;
};

export function FileFormatsFooter(props: FileFormatsFooterProps) {
  const { testHeld, words } = props;
  return (
    <div className="flex flex-wrap justify-end gap-2 max-tablet:flex-col max-tablet:items-stretch">
      <ActionButton
        allowed={testHeld === null}
        reason={testHeld ?? undefined}
        loading={props.testing}
        onClick={props.onTest}
      >
        {words.test.action}
      </ActionButton>
      <ActionButton
        kind="primary"
        allowed={props.canSave}
        reason={words.save.nothing}
        loading={props.saving}
        onClick={props.onSave}
      >
        {words.save.action}
      </ActionButton>
    </div>
  );
}
// J8's form footer (J8 §4, §7): "Test on the last file" then "Save changes", each held with its reason; stacked on a phone, primary last.
