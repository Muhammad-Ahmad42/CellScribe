"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { ActionButton } from "@/components/ui/action-button";

import type { ListViewControls } from "../hooks/use-recipient-list-view";
import type { LineContext } from "../lib/recipient-list-lines";
import type { ListChange } from "../schemas/recipient-list-admin-schema";
import { RecipientListDrawerFailure } from "./recipient-list-drawer-failure";
import { RecipientListDrawerSkeleton } from "./recipient-list-drawer-skeleton";
import { RecipientListShell } from "./recipient-list-shell";
import { RecipientListView } from "./recipient-list-view";

type RecipientListOpenViewProps = {
  workspaceId: string;
  view: ListViewControls;
  closedId: string | null;
  context: LineContext;
  access: AccessWords;
  busy: "approve" | "withdraw" | null;
  onEdit: () => void;
  onApprove: (change: ListChange) => void;
  onReject: (change: ListChange) => void;
  onWithdraw: (change: ListChange) => void;
  onClose: () => void;
};

export function RecipientListOpenView(props: RecipientListOpenViewProps) {
  const { view, context, onClose } = props;
  const { words } = context;
  const { status, data, error } = view.resource;
  const detail = data?.detail;
  const kind =
    detail?.audience === "external" ? words.card.external : words.card.internal;
  const withheld = detail?.withheld_actions.find(
    (each) => each.action === "edit",
  );
  const footer = detail ? (
    <ActionButton
      allowed={detail.allowed_actions.includes("edit")}
      reason={withheld?.reason}
      onClick={props.onEdit}
    >
      {words.drawer.edit}
    </ActionButton>
  ) : undefined;
  return (
    <RecipientListShell
      title={detail?.name ?? words.drawer.loading}
      description={detail ? kind : undefined}
      closeLabel={words.drawer.close}
      footer={footer}
      busy={props.busy !== null}
      onClose={onClose}
    >
      {data ? (
        <RecipientListView {...props} data={data} />
      ) : status === "error" ? (
        <RecipientListDrawerFailure
          error={error}
          change={false}
          words={words.drawer}
          access={props.access}
          onRetry={view.retry}
          onShowLists={onClose}
        />
      ) : (
        <RecipientListDrawerSkeleton label={words.drawer.loading} />
      )}
    </RecipientListShell>
  );
}
// One list's drawer in view (J11 §4 item 6, §8): its name and kind, the body or its loading or failure, and "Edit the list" in the foot.
