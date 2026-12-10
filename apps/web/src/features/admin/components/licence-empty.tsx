import { ActionButton } from "@/components/ui/action-button";

import type { LicenceWords } from "../lib/licence-words";

type LicenceEmptyProps = {
  words: LicenceWords;
  canUpload: boolean;
  onChoose: () => void;
};

export function LicenceEmpty({
  words,
  canUpload,
  onChoose,
}: LicenceEmptyProps) {
  const { empty, upload } = words;
  return (
    <div className="flex flex-col items-start gap-2">
      <p className="font-medium">{empty.title}</p>
      <p className="text-secondary text-text-muted">{empty.line}</p>
      <ActionButton
        size="sm"
        allowed={canUpload}
        reason={upload.noManage}
        onClick={onChoose}
      >
        {upload.choose}
      </ActionButton>
    </div>
  );
}
// J19's empty state (J19 §8): "No licence file", its line, and a small "Choose file" that is disabled with its reason.
