import { Banner } from "@/components/ui/banner";
import { circleAlertGlyph, triangleAlertGlyph } from "@/components/ui/icons";

type SetupBannerProps = { tone: "critical" | "warning"; message: string };

export function SetupBanner({ tone, message }: SetupBannerProps) {
  return (
    <Banner
      tone={tone}
      icon={tone === "warning" ? triangleAlertGlyph : circleAlertGlyph}
      role="alert"
    >
      {message}
    </Banner>
  );
}
// The banner slot of a setup card (A1's wrong-password place): a critical or warning line with role alert.
