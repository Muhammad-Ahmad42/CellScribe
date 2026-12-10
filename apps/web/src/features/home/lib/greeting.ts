import { fillTemplate, zonedHour } from "@/lib/format";

import type { HomeWords } from "./home-words";

const MORNING_FROM = 5;
const AFTERNOON_FROM = 12;
const EVENING_FROM = 18;

export function greetingPart(hour: number): keyof HomeWords["greeting"] {
  if (hour >= MORNING_FROM && hour < AFTERNOON_FROM) return "morning";
  if (hour >= AFTERNOON_FROM && hour < EVENING_FROM) return "afternoon";
  return "evening";
}

export function firstName(displayName: string | undefined): string {
  return displayName?.trim().split(/\s+/)[0] ?? "";
}

export function greetingOf(
  displayName: string | undefined,
  clock: { zone: string; now: number },
  words: HomeWords["greeting"],
): string {
  const part = greetingPart(zonedHour(clock.now, clock.zone));
  return fillTemplate(words[part], { name: firstName(displayName) });
}
export type GreetingParts = { before: string; name: string; after: string };

export function greetingParts(
  displayName: string | undefined,
  clock: { zone: string; now: number },
  words: HomeWords["greeting"],
): GreetingParts {
  const name = firstName(displayName);
  const template = words[greetingPart(zonedHour(clock.now, clock.zone))];
  const [before = "", after = ""] = template.split("{name}");
  return { before, name, after };
}
// D1's greeting (D1 §6): morning from 05:00, afternoon from 12:00, evening from 18:00 by the workspace's hour, with the first name.
