import { BannerGround } from "@/components/feedback/banner-ground";
import { Banner } from "@/components/ui/banner";
import { octagonAlertGlyph, triangleAlertGlyph } from "@/components/ui/icons";
import { hrefFor } from "@/lib/navigation";

import type { AlertText } from "../lib/service-health-alerts";
import { ServiceHealthLink } from "./service-health-link";

type ServiceHealthAlertBannerProps = {
  workspaceId: string;
  text: AlertText;
  critical: boolean;
  announce: boolean;
};

const CAPABILITIES = {
  "settings.dataSources": "sources.read",
  "analyses.dataHealth": "loads.read",
  "emailAgent.jobs": "jobs.read",
} as const;

const isKnown = (id: string): id is keyof typeof CAPABILITIES =>
  id in CAPABILITIES;

export function ServiceHealthAlertBanner(props: ServiceHealthAlertBannerProps) {
  const { workspaceId, text, critical, announce } = props;
  const link = text.link;
  return (
    <BannerGround>
      <Banner
        tone={critical ? "critical" : "warning"}
        icon={critical ? octagonAlertGlyph : triangleAlertGlyph}
        role={announce ? "alert" : undefined}
      >
        <span className="inline-flex flex-wrap items-center gap-x-2">
          <span>
            <strong className="font-semibold">{text.lead}</strong> {text.rest}
          </span>
          {link && isKnown(link.id) ? (
            <ServiceHealthLink
              href={hrefFor(link.id, { workspaceId, loadId: link.loadId })}
              capability={CAPABILITIES[link.id]}
              className="-ms-3"
            >
              {link.label}
            </ServiceHealthLink>
          ) : null}
        </span>
      </Banner>
    </BannerGround>
  );
}
// One J21 alert banner (J21 §8): its bold lead, the rest, and its first action; announced only when it appears after load.
