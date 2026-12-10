import type { Ref } from "react";

import { Button } from "@/components/ui/button";
import { sendGlyph } from "@/components/ui/icons";

type SendActionsProps = {
  approve: string;
  secondary: string;
  secondaryRef: Ref<HTMLButtonElement>;
  name: string;
  sending: boolean;
  blocked: boolean;
  reasonId: string | undefined;
  onSecondary: () => void;
  onApprove: () => void;
};

export function SendActions(props: SendActionsProps) {
  const { approve, secondary, secondaryRef, name } = props;
  const { sending, blocked, reasonId, onSecondary, onApprove } = props;
  return (
    <div className="flex gap-2 max-tablet:w-full max-tablet:flex-col">
      <Button ref={secondaryRef} disabled={sending} onClick={onSecondary}>
        {secondary}
      </Button>
      <Button
        kind="primary"
        icon={sendGlyph}
        loading={sending}
        aria-label={name}
        aria-disabled={blocked ? true : undefined}
        aria-describedby={blocked ? reasonId : undefined}
        onClick={() => {
          if (!blocked && !sending) onApprove();
        }}
      >
        {approve}
      </Button>
    </div>
  );
}
// O6's actions (O6 §7): the secondary that sends nothing, then "Approve and send", which waits with its reason and shows busy.
