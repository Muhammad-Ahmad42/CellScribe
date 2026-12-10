import Link from "next/link";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { chevronLeftGlyph } from "@/components/ui/icons";
import { hrefFor } from "@/lib/navigation";

import type { FileFormatsWords } from "../lib/file-formats-words";

type FileFormatsHeaderProps = {
  workspaceId: string;
  fromSetup: boolean;
  words: FileFormatsWords;
};

export function FileFormatsHeader(props: FileFormatsHeaderProps) {
  const { workspaceId, fromSetup, words } = props;
  const crumbs = fromSetup ? (
    <Button asChild kind="tertiary" size="sm" className="-ms-3 self-start">
      <Link href={hrefFor("setup.checklist", { workspaceId })}>
        <Icon glyph={chevronLeftGlyph} />
        {words.backToSetup}
      </Link>
    </Button>
  ) : undefined;
  return (
    <PageHeader title={words.title} description={words.line} crumbs={crumbs} />
  );
}
// J8's page header (J8 §4): "Back to setup" in the crumb row when opened from B5, the title and its line.
