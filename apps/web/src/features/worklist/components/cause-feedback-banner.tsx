import { causeLine } from "@/components/feedback/access-words";
import { Banner } from "@/components/ui/banner";
import {
  circleAlertGlyph,
  infoGlyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";

import type { SaveStatus } from "../hooks/use-cause-save";
import type { CauseFeedbackWords } from "../lib/cause-feedback-words";
import type { StatesWords } from "../lib/worklist-words";

type CauseFeedbackBannerProps = {
  status: SaveStatus;
  superseded: boolean;
  own: CauseFeedbackWords;
  states: StatesWords;
};

export function CauseFeedbackBanner(props: CauseFeedbackBannerProps) {
  const { status, superseded, own, states } = props;
  const { banners } = own;
  const error = status.kind === "failed" ? status.error : null;
  if (superseded || error?.kind === "conflict") {
    return (
      <Banner compact tone="info" icon={infoGlyph}>
        <strong className="font-semibold">{banners.superseded}</strong>{" "}
        {banners.supersededLine}
      </Banner>
    );
  }
  if (!error) return null;
  if (error.kind === "permission") {
    const roles = error.requiredRoles.join(banners.rolesJoin);
    return (
      <Banner compact tone="warning" icon={triangleAlertGlyph} role="alert">
        <strong className="font-semibold">{banners.forbidden}</strong>{" "}
        {roles ? fillTemplate(banners.needsRoles, { roles }) : null}
      </Banner>
    );
  }
  if (error.kind === "rate_limited") {
    const seconds = error.retryAfter ?? 0;
    return (
      <Banner compact tone="warning" icon={triangleAlertGlyph} role="alert">
        {fillTemplate(banners.rateLimited, { seconds })}
      </Banner>
    );
  }
  return (
    <Banner compact tone="critical" icon={circleAlertGlyph} role="alert">
      <strong className="font-semibold">{banners.failed}</strong>{" "}
      {causeLine(error, states)} {banners.kept}
    </Banner>
  );
}
// O8's banners (O8 §8): a replaced issue, a refused role, a wait after too many requests, or a failed save that keeps the answer.
