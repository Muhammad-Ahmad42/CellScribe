"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { circleStopGlyph, rotateCwGlyph, xGlyph } from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import type { RowAction } from "../lib/upload-view";
import type { UploadRowWords } from "../lib/upload-words";

export type RowHandlers = {
  onRemove: (key: string) => void;
  onStop: (key: string) => void;
  onRetry: (key: string) => void;
};

type UploadRowActionProps = RowHandlers & {
  action: RowAction;
  rowKey: string;
  name: string;
  workspaceId: string;
  from: string | null;
  words: UploadRowWords;
};

type LinkPart = { href: string; label: string; template: string } | null;

function linkOf(
  action: RowAction,
  { workspaceId, from, words }: UploadRowActionProps,
): LinkPart {
  if (action.kind === "health") {
    const params = { workspaceId, loadId: action.loadId };
    const href = hrefFor("analyses.dataHealth", params, from ? { from } : {});
    return { href, label: words.checkHealth, template: words.checkHealthName };
  }
  if (action.kind !== "mapping") return null;
  const href = hrefFor("settings.fileFormats", { workspaceId });
  return { href, label: words.mapping, template: words.mappingName };
}

export function UploadRowAction(props: UploadRowActionProps) {
  const { action, rowKey, name, words } = props;
  const reads = useCan("loads.read");
  const sources = useCan("sources.read");
  const named = (template: string) => fillTemplate(template, { name });
  const link = linkOf(action, props);
  if (link) {
    const allowed = action.kind === "health" ? reads : sources;
    if (!allowed) return null;
    return (
      <Button asChild kind="tertiary" size="sm" className="-me-3">
        <Link href={link.href} aria-label={named(link.template)}>
          {link.label}
        </Link>
      </Button>
    );
  }
  if (action.kind === "retry") {
    return (
      <Button
        size="sm"
        icon={rotateCwGlyph}
        aria-label={named(words.retryName)}
        onClick={() => props.onRetry(rowKey)}
      >
        {words.retry}
      </Button>
    );
  }
  const stop = action.kind === "stop";
  return (
    <IconButton
      size="sm"
      icon={stop ? circleStopGlyph : xGlyph}
      label={named(stop ? words.stop : words.remove)}
      onClick={() => (stop ? props.onStop(rowKey) : props.onRemove(rowKey))}
    />
  );
}
// A row's one action (E3 §7, O11 §7): Remove, Stop or Retry named with the file, or the link to E4 or J8 for the file's load.
