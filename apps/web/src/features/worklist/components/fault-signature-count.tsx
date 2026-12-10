import { pluralTemplate } from "@/lib/format";

import { FaultSignatureDash } from "./fault-signature-dash";

type FaultSignatureCountProps = {
  value: number | null;
  forms: { one: string; other: string };
  dash: string;
  reason: string;
};

export function FaultSignatureCount({
  value,
  forms,
  dash,
  reason,
}: FaultSignatureCountProps) {
  if (value === null) return <FaultSignatureDash dash={dash} reason={reason} />;
  return pluralTemplate(forms, value);
}
// One count of D7 (D7 §6): "23 cells" or "4 times", where a real zero shows 0 and a missing count shows a dash with its reason.
