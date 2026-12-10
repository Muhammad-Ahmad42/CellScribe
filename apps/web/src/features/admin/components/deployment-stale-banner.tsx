import { BannerGround } from "@/components/feedback/banner-ground";
import { StaleBanner } from "@/components/feedback/stale-banner";
import { fillTemplate } from "@/lib/format";

import { checkedParts } from "../lib/deployment-view";
import type { DeploymentWords } from "../lib/deployment-words";

type DeploymentStaleBannerProps = {
  checkedAt: string;
  zone: string;
  words: DeploymentWords["stale"];
};

export function DeploymentStaleBanner(props: DeploymentStaleBannerProps) {
  const { checkedAt, zone, words } = props;
  return (
    <BannerGround>
      <StaleBanner lead={words.lead} role="status">
        {fillTemplate(words.body, checkedParts(checkedAt, zone))}
      </StaleBanner>
    </BannerGround>
  );
}
// J17's stale banner (J17 §8): the update check is older than expected, with its date and time in the last workspace's zone.
