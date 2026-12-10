import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { chevronLeftGlyph } from "@/components/ui/icons";
import { hrefFor } from "@/lib/navigation";

type UploadBackLinkProps = {
  workspaceId: string;
  from: "setup" | "new-analysis";
  labels: { setup: string; start: string };
};

export function UploadBackLink({
  workspaceId,
  from,
  labels,
}: UploadBackLinkProps) {
  const setup = from === "setup";
  const href = setup
    ? hrefFor("setup.checklist", { workspaceId })
    : hrefFor("analyses.start", { workspaceId });
  return (
    <Button asChild kind="tertiary" size="sm" className="-ms-3 self-start">
      <Link href={href}>
        <Icon glyph={chevronLeftGlyph} />
        {setup ? labels.setup : labels.start}
      </Link>
    </Button>
  );
}
// E3's way back in the crumb row (E3 §4, B5 · Q6): "Back to setup" to B5 or "Back to Start analysis" to E2, with a leading chevron.
