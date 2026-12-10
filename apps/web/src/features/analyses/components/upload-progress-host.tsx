"use client";

import { AnimatePresence } from "motion/react";
import { createElement } from "react";

import { useOpenedPart } from "@/components/overlays/use-opened-part";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { createChunk } from "@/lib/chunks";
import { useZoneClock } from "@/lib/reads";
import { useCan } from "@/lib/session";

import { useUploadEvents } from "../hooks/use-upload-events";
import { useUploadNotices } from "../hooks/use-upload-notices";
import { useUploadPlace } from "../hooks/use-upload-place";
import { useUploads } from "../hooks/use-uploads";
import type { UploadProgressWords } from "../lib/upload-words";
import { sendingAny } from "../store/uploads-store";
import type { UploadProgressPanelProps } from "./upload-progress-panel";

export type UploadProgressHostProps = {
  workspaceId: string;
  words: UploadProgressWords;
};

const panel = createChunk<UploadProgressPanelProps>(async () => {
  const { UploadProgressPanel } = await import("./upload-progress-panel");
  return UploadProgressPanel;
});

export function UploadProgressHost({
  workspaceId,
  words,
}: UploadProgressHostProps) {
  const uploads = useUploads(workspaceId);
  const { actions, rows, choice } = uploads;
  const { zone } = useZoneClock(workspaceId);
  const { onUploads, expanded } = useUploadPlace(choice);
  const open = useCan("files.upload") && uploads.visible;
  useUploadEvents(actions, sendingAny(rows));
  const said = useUploadNotices({ uploads, words, zone, onUploads });
  const view = useOpenedPart(panel, {
    open,
    failed: words.panel.openFailed,
    onFailed: actions.close,
  });
  const close = () => {
    actions.close();
    document.getElementById("main")?.focus();
  };
  const props: UploadProgressPanelProps = {
    workspaceId,
    rows,
    zone,
    words,
    expanded,
    onUploads,
    onExpandedChange: (next) => actions.choose({ expanded: next, onUploads }),
    onClose: close,
    onClear: actions.clearFinished,
    onStop: actions.stop,
    onRetry: actions.retry,
  };
  return (
    <>
      <VisuallyHidden role="status">{said}</VisuallyHidden>
      <AnimatePresence>
        {open && view ? createElement(view, { ...props, key: "panel" }) : null}
      </AnimatePresence>
    </>
  );
}
// O11's host in the workspace layout (O11 §5, §12): the announcer, the files' events, and the panel with its exit motion.
