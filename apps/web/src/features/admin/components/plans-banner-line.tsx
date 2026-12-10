import { BannerGround } from "@/components/feedback/banner-ground";
import { Banner } from "@/components/ui/banner";
import { infoGlyph, triangleAlertGlyph } from "@/components/ui/icons";

type PlansBannerLineProps = {
  tone: "info" | "warning";
  lead: string;
  body: string;
};

export function PlansBannerLine({ tone, lead, body }: PlansBannerLineProps) {
  const icon = tone === "warning" ? triangleAlertGlyph : infoGlyph;
  return (
    <BannerGround>
      <Banner tone={tone} icon={icon} role="status">
        <strong className="font-semibold">{lead}</strong> {body}
      </Banner>
    </BannerGround>
  );
}
// One of J18's banners (J18 §8): a tinted status line with a bold lead-in and its icon, on a panel so it stays readable.
