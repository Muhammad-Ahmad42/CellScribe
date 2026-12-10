import { BannerGround } from "@/components/feedback/banner-ground";
import { Banner } from "@/components/ui/banner";
import { octagonAlertGlyph } from "@/components/ui/icons";

export function ProfileBanner({ message }: { message: string }) {
  return (
    <BannerGround>
      <Banner tone="critical" icon={octagonAlertGlyph} role="alert">
        {message}
      </Banner>
    </BannerGround>
  );
}
// J1's critical banner (J1 §8): a failed save, the refused account or the password page that won't open, on its panel (B48).
