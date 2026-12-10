import { type components, liveEventTypeValues } from "@cellscribe/contracts";
import { describe, expect, expectTypeOf, it } from "vitest";
import type { z } from "@/lib/zod";

import {
  EVENTS_FIXTURE_NAMES,
  eventsFixtures,
  screenEventsFixtures,
} from "../mocks/events.fixtures";
import {
  isLiveEventType,
  liveEventSchema,
  liveEventTypeSchema,
} from "./live-event-schema";

type Schemas = components["schemas"];

const UNKNOWN_TYPE = "case.updated";

const allEvents = [
  ...Object.values(eventsFixtures),
  ...Object.values(screenEventsFixtures),
].flatMap((step) => (step.kind === "event" ? [step.event] : []));

describe("the live event schema (06 §6.5, B7)", () => {
  it("infers exactly the generated LiveEvent type, both ways", () => {
    expectTypeOf<z.infer<typeof liveEventSchema>>().toEqualTypeOf<
      Schemas["LiveEvent"]
    >();
    expectTypeOf<z.infer<typeof liveEventTypeSchema>>().toEqualTypeOf<
      Schemas["LiveEventType"]
    >();
  });

  it("parses every event in the frame's and the screens' fixtures", () => {
    expect(allEvents).toHaveLength(13);
    for (const event of allEvents) {
      expect(liveEventSchema.safeParse(event).success, event.type).toBe(true);
    }
  });

  it("covers every contract event type in the fixtures", () => {
    const types = allEvents.map((event) => event.type);
    expect(new Set(types)).toEqual(new Set(liveEventTypeValues));
    expect(EVENTS_FIXTURE_NAMES).toContain("notificationRead");
  });

  it("refuses an event type the contract does not name, and content", () => {
    const unknown = {
      type: UNKNOWN_TYPE,
      resource_type: null,
      resource_id: null,
      version: null,
    };
    expect(liveEventTypeValues).not.toContain(UNKNOWN_TYPE);
    expect(liveEventSchema.safeParse(unknown).success).toBe(false);
    expect(liveEventTypeSchema.safeParse(UNKNOWN_TYPE).success).toBe(false);
    expect(isLiveEventType("reset")).toBe(true);
    expect(isLiveEventType(UNKNOWN_TYPE)).toBe(false);
  });
});
// Contract-shape test of live events: the Zod schema equals the generated type, every events fixture parses, unknown types refused.
