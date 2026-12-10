import { Button } from "@/components/ui/button";

import type { ChangesWords } from "../lib/changes-words";

type ChangesEmptyProps = {
  filtered: boolean;
  canRegister: boolean;
  words: ChangesWords;
  onShowAll: () => void;
  onRegister: () => void;
};

export function ChangesEmpty(props: ChangesEmptyProps) {
  const { filtered, canRegister, words } = props;
  const { empty } = words;
  const action = filtered
    ? { label: empty.filteredAction, onClick: props.onShowAll }
    : canRegister
      ? { label: empty.action, onClick: props.onRegister }
      : null;
  return (
    <div
      data-changes-empty
      className="flex flex-col items-start gap-2 px-card-inline py-card-block max-tablet:px-4"
    >
      <span className="font-semibold">
        {filtered ? empty.filteredTitle : empty.title}
      </span>
      <span className="text-meta text-text-muted">
        {filtered ? empty.filteredLine : empty.line}
      </span>
      {action ? (
        <Button size="sm" onClick={action.onClick}>
          {action.label}
        </Button>
      ) : null}
    </div>
  );
}
// D9's two empty states (D9 §8): no change yet, with "Register a change" for engineers; or none with the verdict, with "Show all changes".
