const counts = new Intl.NumberFormat("en");
const MAX_DIGITS = 2;

const BARE_UNITS = new Set(["%"]);

const fixed = new Map<number, Intl.NumberFormat>();

function figureFormat(digits: number | undefined): Intl.NumberFormat {
  const key = digits ?? -1;
  let held = fixed.get(key);
  if (!held) {
    held = new Intl.NumberFormat(
      "en",
      digits === undefined
        ? { maximumFractionDigits: MAX_DIGITS }
        : { minimumFractionDigits: digits, maximumFractionDigits: digits },
    );
    fixed.set(key, held);
  }
  return held;
}

export function formatCount(value: number): string {
  return counts.format(value);
}

export function fractionDigits(value: number): number {
  const text = figureFormat(undefined).format(value);
  const point = text.indexOf(".");
  return point < 0 ? 0 : text.length - point - 1;
}

export function formatNumber(value: number, digits?: number): string {
  return figureFormat(digits).format(value);
}

export function formatFigure(
  value: number,
  unit: string,
  digits?: number,
): string {
  const shown = formatNumber(value, digits);
  return BARE_UNITS.has(unit) ? `${shown}${unit}` : `${shown} ${unit}`;
}

export function isWordUnit(unit: string): boolean {
  return !BARE_UNITS.has(unit);
}
// Counts and figures with their units (06 §12): "4,812", "51.5%", "41 Mbps", a comparison at its value's digits ("99.0%").
