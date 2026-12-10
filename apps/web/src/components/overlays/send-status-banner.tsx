import { Banner } from "@/components/ui/banner";
import { circleXGlyph, triangleAlertGlyph } from "@/components/ui/icons";
import { fillWords, type RejectStatus, type SendText } from "@/lib/approvals";

type SendStatusBannerProps = {
  status: RejectStatus;
  words: SendText;
};

export function SendStatusBanner({ status, words }: SendStatusBannerProps) {
  if (status.kind === "changed") {
    return (
      <Banner tone="warning" icon={triangleAlertGlyph} role="alert">
        <strong className="font-semibold">{words.changed}</strong>{" "}
        {words.changedLine}
      </Banner>
    );
  }
  if (status.kind !== "failed" && status.kind !== "rate_limited") return null;
  const cause =
    status.kind === "failed"
      ? words.causes[status.cause]
      : fillWords(words.rateLimited, { seconds: status.seconds });
  return (
    <Banner tone="critical" icon={circleXGlyph} role="alert">
      <strong className="font-semibold">{words.failed}</strong> {cause}{" "}
      {words.nothingSent}
    </Banner>
  );
}
// O6's banner under the warning one (O6 §8): a failed or rate-limited decision with "Nothing was sent.", or a message that changed.
