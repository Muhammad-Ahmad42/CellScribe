import type { LiveStatusTracker } from "./live-status";
import type { LiveEvent } from "./schemas/live-event-schema";
import type { LiveEventSource, StreamHandlers } from "./services/event-source";
import { REOPEN_BACKOFF_MS, type Timers } from "./timers";

export interface ConnectionParts {
  source: LiveEventSource;
  workspaceId: string;
  timers: Timers;
  status: LiveStatusTracker;
  push(event: LiveEvent): void;
  onClosed?: () => Promise<boolean>;
}

interface Connection extends ConnectionParts {
  close: (() => void) | null;
  lastEventId: string | null;
  attempt: number;
  handle: unknown;
  stopped: boolean;
}

function later(connection: Connection, run: () => void) {
  const last = REOPEN_BACKOFF_MS.length - 1;
  const delay = REOPEN_BACKOFF_MS[Math.min(connection.attempt, last)] ?? 0;
  connection.attempt += 1;
  connection.handle = connection.timers.setTimeout(() => {
    connection.handle = null;
    run();
  }, delay);
}

async function recover(connection: Connection) {
  const healthy = (await connection.onClosed?.()) ?? true;
  if (connection.stopped) return;
  later(connection, () =>
    healthy ? openStream(connection) : void recover(connection),
  );
}

function handlersFor(connection: Connection): StreamHandlers {
  return {
    onEvent(event, eventId) {
      if (event.type === "reset") connection.lastEventId = null;
      else if (eventId) connection.lastEventId = eventId;
      connection.push(event);
    },
    onOpen() {
      connection.attempt = 0;
      connection.status.connected();
    },
    onDrop: connection.status.disconnected,
    onClose() {
      connection.close?.();
      connection.close = null;
      connection.status.disconnected();
      void recover(connection);
    },
  };
}

function openStream(connection: Connection) {
  if (connection.stopped) return;
  const { lastEventId } = connection;
  connection.close = connection.source.open(
    connection.workspaceId,
    handlersFor(connection),
    { lastEventId },
  );
}

export function openConnection(parts: ConnectionParts): () => void {
  const connection: Connection = {
    ...parts,
    close: null,
    lastEventId: null,
    attempt: 0,
    handle: null,
    stopped: false,
  };
  parts.status.disconnected();
  openStream(connection);
  return () => {
    connection.stopped = true;
    if (connection.handle !== null)
      parts.timers.clearTimeout(connection.handle);
    connection.close?.();
  };
}
// One workspace stream: opens it, and after a close for good checks the session and reopens from the last event ID with a backoff.
