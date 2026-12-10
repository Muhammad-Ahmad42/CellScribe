import { Button } from "@/components/ui/button";
import { sendGlyph } from "@/components/ui/icons";

import { sendText } from "../lib/invite-text";
import type { InviteWords } from "../lib/invite-words";

type InviteActionsProps = {
  words: InviteWords;
  busy: boolean;
  idle: boolean;
  describedBy?: string;
  count: number;
  onCancel: () => void;
  onSend: () => void;
};

export function InviteActions(props: InviteActionsProps) {
  const { words, busy, idle, describedBy, count } = props;
  return (
    <div className="flex justify-end gap-2 max-tablet:w-full max-tablet:flex-col">
      <Button disabled={busy} onClick={props.onCancel}>
        {words.cancel}
      </Button>
      <Button
        kind="primary"
        icon={sendGlyph}
        loading={busy}
        aria-disabled={idle || busy ? undefined : true}
        aria-describedby={describedBy}
        onClick={() => idle && props.onSend()}
      >
        {sendText(words, count)}
      </Button>
    </div>
  );
}
// O12's actions (O12 §4): "Cancel" first and the primary last with its count; a busy, waiting or refused primary stays focusable.
