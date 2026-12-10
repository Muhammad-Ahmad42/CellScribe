import { formatFigure, formatNumber } from "@/lib/format";

const MINUS = "−";

const DIGITS: Record<string, number> = {
  dBm: 0,
  dB: 1,
  Mbps: 1,
  ms: 0,
  s: 1,
  m: 0,
};

export function figure(value: number, unit: string): string {
  const shown = formatFigure(Math.abs(value), unit, DIGITS[unit] ?? 1);
  return value < 0 ? `${MINUS}${shown}` : shown;
}

export function signedFigure(value: number, unit: string): string {
  const sign = value > 0 ? "+" : value < 0 ? MINUS : "";
  const digits = DIGITS[unit] ?? 1;
  return `${sign}${formatNumber(Math.abs(value), digits)} ${unit}`;
}

export function degrees(value: number): string {
  const shown = formatNumber(Math.abs(value), 4);
  return value < 0 ? `${MINUS}${shown}` : shown;
}

export function kilometres(metres: number): string {
  return formatNumber(metres / 1000, 1);
}
// K14's figures (06 §12): a reading with its unit and a true minus, a signed change, a coordinate to four places, a length in km.
