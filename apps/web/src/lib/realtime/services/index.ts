export { eventSource } from "@/lib/realtime/services/event-source.mock";
export type {
  LiveEventSource,
  StreamHandlers,
} from "@/lib/realtime/services/event-source";
// Picks the event source the build names (06 §7): the mock here, swapped for its .http twin by the live build's alias.
