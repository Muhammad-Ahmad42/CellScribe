import { globeGlyph, lockGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

import type { DeploymentWords } from "../lib/deployment-words";
import type { DeploymentMode } from "../schemas/deployment-schema";

type DeploymentModePillProps = {
  mode: DeploymentMode;
  words: DeploymentWords["install"];
};

export function DeploymentModePill({ mode, words }: DeploymentModePillProps) {
  return mode === "connected" ? (
    <Pill tone="neutral" icon={globeGlyph}>
      {words.connected}
    </Pill>
  ) : (
    <Pill tone="neutral" icon={lockGlyph}>
      {words.airGapped}
    </Pill>
  );
}
// J17's mode (J17 §6): a neutral pill saying "Connected" or "Air-gapped", with its icon.
