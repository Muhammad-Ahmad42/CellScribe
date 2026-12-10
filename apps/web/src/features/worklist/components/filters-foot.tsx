import { Button } from "@/components/ui/button";

import type { FiltersWords } from "../lib/filters-words";

type FiltersFootProps = {
  words: FiltersWords;
  phone: boolean;
  onClear: () => void;
  onCancel: () => void;
  onApply: () => void;
};

export function FiltersFoot(props: FiltersFootProps) {
  const { words, phone, onClear, onCancel, onApply } = props;
  const { own } = words;
  const clear = (
    <Button kind="tertiary" onClick={onClear}>
      {own.clearAll}
    </Button>
  );
  const apply = (
    <Button kind="primary" block={phone} onClick={onApply}>
      {own.apply}
    </Button>
  );
  if (phone) {
    return (
      <div className="sticky bottom-0 flex flex-col gap-2 border-t border-glass-line pt-4">
        {clear}
        {apply}
      </div>
    );
  }
  return (
    <div className="flex w-full items-center gap-2 border-t border-glass-line pt-4">
      {clear}
      <span className="ms-auto flex gap-2">
        <Button onClick={onCancel}>{own.cancel}</Button>
        {apply}
      </span>
    </div>
  );
}
// O15's foot (O15 §4, §10): Clear all at the start, Cancel and Apply filters at the end; on a phone Clear all over a full-width Apply.
