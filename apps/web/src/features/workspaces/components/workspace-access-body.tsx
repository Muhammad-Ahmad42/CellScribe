"use client";

import type { RefObject } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { FreshCheckBanner } from "@/components/feedback/fresh-check-banner";
import { fillTemplate } from "@/lib/format";

import type { WorkspaceAccess } from "../hooks/use-workspace-access";
import type { WorkspaceAccessWords } from "../lib/workspace-access-words";
import { AccessChangedBanner } from "./access-changed-banner";
import { AccessWorking } from "./access-working";
import { RemoveAccess } from "./remove-access";
import { WorkspaceAccessPanel } from "./workspace-access-panel";
import { WorkspaceFilter } from "./workspace-filter";

type WorkspaceAccessBodyProps = {
  words: WorkspaceAccessWords;
  access: AccessWords;
  panel: RefObject<HTMLDivElement | null>;
  state: Omit<WorkspaceAccess, "add" | "addButton" | "panel">;
  onAdd: () => void;
};

export function WorkspaceAccessBody(props: WorkspaceAccessBodyProps) {
  const { words, access, panel, state, onAdd } = props;
  const { query, context, chosen, read, writes, rows, announce } = state;
  const organisation = context.organisationName;
  const caption = chosen
    ? fillTemplate(words.table.captionOne, { workspace: chosen.name })
    : fillTemplate(words.table.caption, { organisation });
  const { zone } = context.clock;
  const { dialog } = rows;
  return (
    <>
      <WorkspaceFilter
        words={words}
        workspaces={state.known ?? []}
        value={query.workspace}
        clock={context.clock}
        onChoose={query.choose}
      />
      {writes.changed ? <AccessChangedBanner words={words.page} /> : null}
      {writes.mfa ? (
        <FreshCheckBanner words={words.page} onVerify={writes.verify} />
      ) : null}
      <div ref={panel} tabIndex={-1} className="flex flex-col outline-none">
        <span role="status" className="sr-only">
          {announce.message}
        </span>
        <WorkspaceAccessPanel
          {...{ words, access, read, caption, organisation, zone, onAdd }}
          views={rows.views}
          events={rows.events}
          workspace={chosen?.name ?? null}
          onShowAll={() => query.choose(null)}
          onMore={announce.showMore}
        />
      </div>
      <AccessWorking words={words.working} busy={writes.busy} />
      <RemoveAccess
        {...{ zone, words: words.remove }}
        row={dialog.row}
        own={dialog.row?.user.id === context.userId}
        onConfirm={dialog.confirm}
        onClose={dialog.close}
      />
    </>
  );
}
// I2's body (I2 §4): the filter row, the changed-since and fresh-check banners, the memberships, the working status and O13.
