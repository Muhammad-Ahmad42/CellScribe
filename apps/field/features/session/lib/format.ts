import type { TestKind } from "../schemas/session";

const MINUS = "−";

export function signed(value: number): string {
  return value < 0 ? `${MINUS}${Math.abs(value)}` : String(value);
}

export function figure(kind: TestKind, value: number): string {
  if (kind === "latency") return String(Math.round(value));
  if (kind === "web") return value.toFixed(1);
  return value < 100 ? value.toFixed(1) : String(Math.round(value));
}

export const UNIT_OF: Record<TestKind, "Mbps" | "ms" | "s"> = {
  latency: "ms",
  download: "Mbps",
  upload: "Mbps",
  web: "s",
};

export function distance(metres: number): { value: string; unit: "m" | "km" } {
  if (metres < 1000) return { value: String(Math.round(metres)), unit: "m" };
  return { value: (metres / 1000).toFixed(1), unit: "km" };
}
// Figures for K4 to K6: a true minus sign, one decimal under 100 Mbps and none above, each test's unit, and metres or kilometres.
