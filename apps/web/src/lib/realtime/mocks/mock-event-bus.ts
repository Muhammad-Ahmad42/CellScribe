import type { LiveEvent, LiveEventType } from "../schemas/live-event-schema";
import {
  type EventsFixture,
  eventsFixtures,
  type MockStreamStep,
} from "./events.fixtures";

type StepListener = (step: MockStreamStep) => void;

const listeners = new Set<StepListener>();
const played: LiveEvent[] = [];

export function subscribeMockStream(listener: StepListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function play(step: MockStreamStep) {
  if (step.kind === "event") played.push(structuredClone(step.event));
  for (const listener of [...listeners]) listener(structuredClone(step));
}

export function emitMockEvent(name: EventsFixture) {
  play(eventsFixtures[name]);
}

export function emitMockLiveEvent(event: LiveEvent) {
  play({ kind: "event", event });
}

export function playedMockEvents(type: LiveEventType): readonly LiveEvent[] {
  return played.filter((event) => event.type === type);
}
// Mock only: plays an events fixture, or an event a mock write raises, on every open mock stream, and keeps what was played.
