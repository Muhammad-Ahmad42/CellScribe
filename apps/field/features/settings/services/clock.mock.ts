import { dataSource } from "@/lib/config/app-config";
import { clockFixtures } from "@/lib/mock/clock.fixtures";

export function now(): string {
  return dataSource === "mock"
    ? clockFixtures.referenceMorning
    : new Date().toISOString();
}
// The phone's clock: the reference morning on mock data, the real time otherwise.
