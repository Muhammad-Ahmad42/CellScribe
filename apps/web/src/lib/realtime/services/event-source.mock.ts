import { scenarioFor } from "@/lib/mock/controls";

import { subscribeMockStream } from "../mocks/mock-event-bus";
import type { LiveEventSource } from "./event-source";

export const eventSource: LiveEventSource = {
  open(_workspaceId, handlers) {
    if (scenarioFor("events") === "error") return () => undefined;
    let open = true;
    queueMicrotask(() => {
      if (open) handlers.onOpen();
    });
    const stop = subscribeMockStream((step) => {
      if (step.kind === "drop") handlers.onDrop();
      else if (step.kind === "restore") handlers.onOpen();
      else handlers.onEvent(step.event);
    });
    return () => {
      open = false;
      stop();
    };
  },
};
// The mock event source (06 §6.5): connects at once and plays what emitMockEvent sends; the error scenario never connects.
