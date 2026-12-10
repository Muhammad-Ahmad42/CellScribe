import { Banner } from "@/components/ui/banner";
import { circleXGlyph, triangleAlertGlyph } from "@/components/ui/icons";
import { fillWords, type RejectStatus, type RejectText } from "@/lib/approvals";

type RejectBannerProps = {
  text: RejectText;
  status: RejectStatus;
  reasonsFailed?: boolean;
};

export function RejectBanner({
  text,
  status,
  reasonsFailed,
}: RejectBannerProps) {
  const failed = fillWords(text.failed, { object: text.object });
  if (status.kind === "failed" || status.kind === "rate_limited") {
    const cause =
      status.kind === "failed"
        ? text.causes[status.cause]
        : fillWords(text.rateLimited, { seconds: status.seconds });
    return (
      <Banner tone="critical" icon={circleXGlyph} role="alert">
        <strong className="font-semibold">{failed}</strong> {cause} {text.kept}
      </Banner>
    );
  }
  if (status.kind === "changed") {
    return (
      <Banner tone="warning" icon={triangleAlertGlyph} role="alert">
        <strong className="font-semibold">
          {fillWords(text.changed, { noun: text.noun })}
        </strong>{" "}
        {text.changedLine}
      </Banner>
    );
  }
  if (!reasonsFailed) return null;
  return (
    <Banner tone="critical" icon={circleXGlyph} role="alert">
      <strong className="font-semibold">{text.reasonsFailed}</strong>
    </Banner>
  );
}
// O7's banner slot (O7 §8): a failed or rate-limited rejection, an item that changed, or reasons that would not load.
