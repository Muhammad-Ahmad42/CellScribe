"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import { FreshCheckBanner } from "@/components/feedback/fresh-check-banner";
import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { canIn, useCan, useMe } from "@/lib/session";

import { useAssignAdmin } from "../hooks/use-assign-admin";
import { useOrganisation } from "../hooks/use-organisation";
import { useOrganisationWorkspaces } from "../hooks/use-organisation-workspaces";
import type { OrganisationWorkspacesWords } from "../lib/organisation-workspaces-words";
import { rowView } from "../lib/workspace-row-view";
import { WorkspacesBanners } from "./workspaces-banners";
import { WorkspacesHeader } from "./workspaces-header";
import { WorkspacesPanel } from "./workspaces-panel";

export type WorkspacesPageProps = {
  organisationId: string;
  words: OrganisationWorkspacesWords;
  access: AccessWords;
};

function useRows(organisationId: string, words: OrganisationWorkspacesWords) {
  const me = useMe();
  const list = useOrganisationWorkspaces(organisationId);
  const context = {
    organisationId,
    canManageMembers: useCan("members.manage"),
    canOpenSettings: (workspaceId: string) =>
      canIn(me, "settings.read", { workspaceId }),
  };
  const items = list.resource.data?.items ?? [];
  const rows = items.map((item) => rowView(item, words, context));
  const name = me?.organisations.find(({ id }) => id === organisationId)?.name;
  return { list, items, rows, organisation: name ?? "" };
}

export function WorkspacesPage({
  organisationId,
  words,
  access,
}: WorkspacesPageProps) {
  const { list, items, rows, organisation } = useRows(organisationId, words);
  const kind = useOrganisation(organisationId).resource.data?.kind;
  const canCreate = useCan("workspaces.manage");
  const assign = useAssignAdmin(list.store, organisationId, words.assign);
  const { error } = list.resource;
  if (showsInPlace(error)) {
    const page = words.title;
    return <FailedInPlace workspaceId={null} {...{ page, error, access }} />;
  }
  const createHref = hrefFor(
    "onboarding.createWorkspace",
    { organisationId },
    { from: "workspaces" },
  );
  const missing = items.filter((item) => item.load_unavailable === "error");
  return (
    <>
      <WorkspacesHeader
        words={words}
        msp={kind === "msp"}
        createHref={createHref}
        canCreate={canCreate}
      />
      <WorkspacesBanners
        words={words}
        missingLoads={missing.length}
        withoutAdmin={items.filter((item) => item.admin_count === 0).length}
        onRetry={list.retry}
      />
      {assign.mfa ? (
        <FreshCheckBanner words={words.assign} onVerify={assign.verify} />
      ) : null}
      <WorkspacesPanel
        {...{ words, access, rows }}
        resource={list.resource}
        caption={fillTemplate(words.caption, { organisation })}
        emptyLine={fillTemplate(words.empty.line, { organisation })}
        create={{ href: createHref, allowed: canCreate }}
        more={list.more}
        busyId={assign.busyId}
        onRetry={list.retry}
        onMore={list.showMore}
        onAssign={assign.assign}
      />
    </>
  );
}
// I1 Workspaces (I1 §4): the header, the partial, no-admin and fresh-check banners, the table card; A8 or A9 in place on a 403 or 404.
