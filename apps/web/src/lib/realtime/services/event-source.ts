import type { LiveEvent } from "../schemas/live-event-schema";

export interface StreamHandlers {
  onEvent(event: LiveEvent, eventId?: string): void;
  onOpen(): void;
  onDrop(): void;
  onClose(): void;
}

export interface OpenOptions {
  lastEventId?: string | null;
}

export interface LiveEventSource {
  open(
    workspaceId: string,
    handlers: StreamHandlers,
    options?: OpenOptions,
  ): () => void;
}
// The realtime adapter's interface (06 §6.5): open a workspace's stream from a last event ID; hear its events, openings, drops, close.
