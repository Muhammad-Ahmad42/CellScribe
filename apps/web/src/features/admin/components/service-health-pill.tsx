import { Pill } from "@/components/ui/pill";

import type { PillSpec } from "../lib/service-health-pills";

export function ServiceHealthPill({ spec }: { spec: PillSpec }) {
  if (spec.tone === "outline") {
    return (
      <Pill tone="outline" size="sm">
        {spec.word}
      </Pill>
    );
  }
  return (
    <Pill tone={spec.tone} icon={spec.icon} size="sm">
      {spec.word}
    </Pill>
  );
}
// One J21 status pill (J21 §8): the part's icon and word in its tone, or an outline word for no budget or no usual time.
