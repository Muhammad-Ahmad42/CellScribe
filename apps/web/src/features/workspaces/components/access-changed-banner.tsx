import { Banner } from "@/components/ui/banner";
import { triangleAlertGlyph } from "@/components/ui/icons";

import type { WorkspaceAccessWords } from "../lib/workspace-access-words";

type AccessChangedBannerProps = { words: WorkspaceAccessWords["page"] };

export function AccessChangedBanner({ words }: AccessChangedBannerProps) {
  return (
    <Banner tone="warning" icon={triangleAlertGlyph} role="status">
      <strong className="font-semibold">{words.changed}</strong>{" "}
      {words.changedLine}
    </Banner>
  );
}
// I2's changed-since banner (I2 §8): a role change met a newer version, so the list was read again before anything else is changed.
