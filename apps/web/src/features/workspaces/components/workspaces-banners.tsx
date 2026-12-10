import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { triangleAlertGlyph } from "@/components/ui/icons";
import { pluralTemplate } from "@/lib/format";

import type { OrganisationWorkspacesWords } from "../lib/organisation-workspaces-words";

type WorkspacesBannersProps = {
  words: OrganisationWorkspacesWords;
  missingLoads: number;
  withoutAdmin: number;
  onRetry: () => void;
};

export function WorkspacesBanners(props: WorkspacesBannersProps) {
  const { words, missingLoads, withoutAdmin, onRetry } = props;
  const { partial, noAdminBanner } = words;
  return (
    <>
      {missingLoads > 0 ? (
        <Banner tone="warning" icon={triangleAlertGlyph} data-banner="partial">
          <span className="flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong className="font-semibold">
                {pluralTemplate(partial.lead, missingLoads)}
              </strong>{" "}
              {partial.body}
            </span>
            <Button kind="tertiary" size="sm" onClick={onRetry}>
              {partial.retry}
            </Button>
          </span>
        </Banner>
      ) : null}
      {withoutAdmin > 0 ? (
        <Banner tone="warning" icon={triangleAlertGlyph} data-banner="no-admin">
          <strong className="font-semibold">
            {pluralTemplate(noAdminBanner.lead, withoutAdmin)}
          </strong>{" "}
          {pluralTemplate(noAdminBanner.body, withoutAdmin)}
        </Banner>
      ) : null}
    </>
  );
}
// I1's banner slot (I1 §8): the partial banner with Retry when loads could not be read, and the banner for workspaces with no admin.
