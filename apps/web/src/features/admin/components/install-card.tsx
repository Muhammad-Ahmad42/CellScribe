import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";

import type { DeploymentWords } from "../lib/deployment-words";
import type { Deployment } from "../schemas/deployment-schema";
import { DeploymentLine } from "./deployment-line";
import { DeploymentModePill } from "./deployment-mode-pill";

type InstallCardProps = { deployment: Deployment; words: DeploymentWords };

export function InstallCard({ deployment, words }: InstallCardProps) {
  const text = words.install;
  const { model } = deployment;
  return (
    <Card asChild padding="screen" className="flex flex-col gap-card-tight">
      <section aria-label={text.title}>
        <CardHead title={text.title} />
        <dl className="flex flex-col">
          <DeploymentLine
            item={text.version}
            value={<span className="tabular-nums">{deployment.version}</span>}
          />
          <DeploymentLine
            item={text.mode}
            value={<DeploymentModePill mode={deployment.mode} words={text} />}
          />
          <DeploymentLine item={text.model} value={model.name} />
          <DeploymentLine
            item={text.runtime}
            value={model.runtime === "ollama" ? text.ollama : text.vllm}
          />
        </dl>
      </section>
    </Card>
  );
}
// J17's This install card (J17 §4): the CellScribe version, the mode, the model and its runtime as rule rows.
