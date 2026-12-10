import { Pill } from "@/components/ui/pill";
import { circleCheckGlyph, downloadGlyph } from "@/components/ui/icons";

import type { DeploymentWords } from "../lib/deployment-words";

type DeploymentStatusPillProps = {
  installed: boolean;
  words: DeploymentWords["versions"];
};

export function DeploymentStatusPill({
  installed,
  words,
}: DeploymentStatusPillProps) {
  return installed ? (
    <Pill tone="outline" icon={circleCheckGlyph}>
      {words.installed}
    </Pill>
  ) : (
    <Pill tone="neutral" icon={downloadGlyph}>
      {words.available}
    </Pill>
  );
}
// J17's version status (J17 §8): "Installed" in outline and "Available" in neutral, each a word with its icon.
