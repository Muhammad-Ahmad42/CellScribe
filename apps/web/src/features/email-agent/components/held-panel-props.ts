import type { AccessWords } from "@/components/feedback/access-words";
import type { ZoneClock } from "@/lib/format";
import type { ReadView } from "@/lib/reads";

import type { QuarantineWords } from "../lib/quarantine-words";
import type { QuarantinedEmail } from "../schemas/quarantine-schema";
import type { HeldWrite } from "../store/quarantine-actions";

export type HeldPanelProps = {
  workspaceId: string;
  words: QuarantineWords;
  access: AccessWords;
  clock: ZoneClock;
  selected: string | null;
  loading: boolean;
  read: ReadView<QuarantinedEmail>;
  allowedAt: Readonly<Record<string, string>>;
  pending: HeldWrite | null;
  onAct: (action: HeldWrite) => void;
};
// The props the panel takes, in the aside and in the drawer (F7 §4): the words, the chosen email's read, its allowlist time and the writes.
