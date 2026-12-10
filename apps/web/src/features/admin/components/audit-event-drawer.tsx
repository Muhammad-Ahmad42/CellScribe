"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { Drawer } from "@/components/overlays/drawer";
import { Button } from "@/components/ui/button";
import { displayName, fillTemplate } from "@/lib/format";

import { useAuditEvent } from "../hooks/use-audit-event";
import { actorFilterOf } from "../lib/audit-kinds";
import type { AuditViewContext } from "../lib/audit-view";
import type { AuditWords } from "../lib/audit-words";
import { AuditEventContent } from "./audit-event-content";

export type AuditEventDrawerProps = {
  workspaceId: string;
  words: AuditWords;
  access: AccessWords;
  context: AuditViewContext;
  seq: number | null;
  onClose: () => void;
  onShowOnly: (actor: string) => void;
};

function focusHeading(event: Event) {
  const panel = event.target;
  if (!(panel instanceof HTMLElement)) return;
  const heading = panel.querySelector<HTMLElement>("h2, h3");
  if (!heading) return;
  event.preventDefault();
  heading.tabIndex = -1;
  heading.focus();
}

export function AuditEventDrawer(props: AuditEventDrawerProps) {
  const { workspaceId, words, seq, onClose } = props;
  const read = useAuditEvent(workspaceId, seq);
  const detail = read.resource.data;
  const actor = detail?.actor;
  const only = actor ? actorFilterOf(actor.kind, actor.id) : null;
  const footer =
    actor && only ? (
      <Button kind="tertiary" size="sm" onClick={() => props.onShowOnly(only)}>
        {fillTemplate(words.drawer.showOnly, {
          actor: displayName(actor.label),
        })}
      </Button>
    ) : undefined;
  return (
    <Drawer
      open={seq !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={fillTemplate(words.drawer.title, { seq: seq ?? 0 })}
      closeLabel={words.drawer.close}
      onOpenAutoFocus={focusHeading}
      footer={footer}
    >
      <AuditEventContent {...props} read={read} />
    </Drawer>
  );
}
// J14's event in the kit Drawer at every width (J14 §4.3; 02b §3): focus on its heading, Escape, Back or the scrim close it.
