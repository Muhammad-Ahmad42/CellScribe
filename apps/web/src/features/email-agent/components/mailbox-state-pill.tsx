import {
  circleCheckGlyph,
  circlePauseGlyph,
  circleXGlyph,
} from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

import type { Mailbox } from "../schemas/mailbox-schema";

const LOOKS = {
  connected: { tone: "success", icon: circleCheckGlyph },
  paused: { tone: "warning", icon: circlePauseGlyph },
  disconnected: { tone: "critical", icon: circleXGlyph },
} as const satisfies Record<Mailbox["state"], object>;

type MailboxStatePillProps = { state: Mailbox["state"]; word: string };

export function MailboxStatePill({ state, word }: MailboxStatePillProps) {
  const { tone, icon } = LOOKS[state];
  return (
    <Pill tone={tone} icon={icon} size="sm">
      {word}
    </Pill>
  );
}
// A mailbox's state as a small pill (F1 §8): its icon and its word, never colour alone.
