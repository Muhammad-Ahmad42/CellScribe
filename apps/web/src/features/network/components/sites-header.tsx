import { PageHeader } from "@/components/layout/page-header";
import { ActionButton } from "@/components/ui/action-button";
import { uploadGlyph } from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";

import type { SitesWords } from "../lib/sites-words";

type SitesHeaderProps = {
  words: SitesWords;
  zone: string;
  allowed: boolean;
  reason: string | undefined;
  onImport: () => void;
};

export const SITES_IMPORT_ID = "sites-import";

export function SitesHeader(props: SitesHeaderProps) {
  const { words, zone } = props;
  const action = (
    <ActionButton
      id={SITES_IMPORT_ID}
      kind="primary"
      icon={uploadGlyph}
      className="max-tablet:w-full"
      allowed={props.allowed}
      reason={props.reason}
      onClick={props.onImport}
    >
      {words.import}
    </ActionButton>
  );
  return (
    <PageHeader
      title={words.title}
      description={fillTemplate(words.line, { zone })}
      actions={action}
    />
  );
}
// J9's header (J9 §4.3): "Sites and cells", its line naming the workspace's zone, and "Import sites and cells", disabled with its reason.
