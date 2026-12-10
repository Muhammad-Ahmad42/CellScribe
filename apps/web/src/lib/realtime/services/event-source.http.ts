import { appError, reportError } from "@/lib/errors";
import * as z from "@/lib/zod";

import { liveEventSchema } from "../schemas/live-event-schema";
import type { LiveEventSource, StreamHandlers } from "./event-source";

const workspaceIdSchema = z.uuid();

export function streamPath(
  workspaceId: string,
  lastEventId?: string | null,
): string | null {
  if (!workspaceIdSchema.safeParse(workspaceId).success) return null;
  const path = `/api/v1/workspaces/${workspaceId}/events`;
  if (!lastEventId) return path;
  return `${path}?${new URLSearchParams({ last_event_id: lastEventId })}`;
}

function readMessage(message: MessageEvent<unknown>, handlers: StreamHandlers) {
  if (typeof message.data !== "string") return;
  let body: unknown;
  try {
    body = JSON.parse(message.data);
  } catch {
    return;
  }
  const parsed = liveEventSchema.safeParse(body);
  if (parsed.success) {
    handlers.onEvent(parsed.data, message.lastEventId || undefined);
  }
}

export const eventSource: LiveEventSource = {
  open(workspaceId, handlers, options = {}) {
    const path = streamPath(workspaceId, options.lastEventId);
    if (!path) {
      reportError(
        appError("defect", {
          title: "Refused a stream for a workspace ID that is not a UUID.",
        }),
      );
      return () => undefined;
    }
    const source = new EventSource(path);
    source.onopen = () => handlers.onOpen();
    source.onmessage = (message) => readMessage(message, handlers);
    source.onerror = () => {
      if (source.readyState === EventSource.CLOSED) handlers.onClose();
      else handlers.onDrop();
    };
    return () => source.close();
  },
};
// The live event source: an EventSource on the forwarder's stream (L9) for a UUID workspace, reopened from last_event_id.
