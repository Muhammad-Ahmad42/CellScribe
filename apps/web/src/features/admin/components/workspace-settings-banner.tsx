import { Banner } from "@/components/ui/banner";
import { circleXGlyph, triangleAlertGlyph } from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";

import type { ShownBanner } from "../hooks/use-workspace-settings-verdict";
import type { WorkspaceSettingsWords } from "../lib/workspace-settings-words";

type WorkspaceSettingsBannerProps = {
  banner: ShownBanner | null;
  words: WorkspaceSettingsWords;
};

export function WorkspaceSettingsBanner({
  banner,
  words,
}: WorkspaceSettingsBannerProps) {
  if (!banner) return null;
  const text = words.banners;
  if (banner.banner === "saveFailed" || banner.banner === "forbidden") {
    return (
      <Banner tone="critical" icon={circleXGlyph} role="alert">
        {text[banner.banner]}
      </Banner>
    );
  }
  const conflict = banner.banner === "conflict";
  const parts = banner.saved.map((part) => words.parts[part]).join(", ");
  return (
    <Banner tone="warning" icon={triangleAlertGlyph} role="alert">
      <strong className="font-semibold">
        {conflict ? text.conflictLead : text.partialLead}
      </strong>{" "}
      {conflict ? text.conflict : fillTemplate(text.partial, { parts })}
    </Banner>
  );
}
// J6's save banners (J6 §8): the conflict and partial-save warnings, and the critical lines for a failed or refused save.
