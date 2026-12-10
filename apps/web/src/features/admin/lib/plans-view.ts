import {
  fillTemplate,
  formatDayWithYear,
  formatInstantDay,
  shiftDay,
  zonedDay,
} from "@/lib/format";

import type { PlansWords } from "./plans-words";
import type { Price, Subscription } from "../schemas/plans-schema";

export function formatMoney(amount: number, currency: string): string {
  return new Intl.NumberFormat("en", { style: "currency", currency }).format(
    amount,
  );
}

export function priceLine(price: Price | null, words: PlansWords["plan"]) {
  if (!price) return words.noPrice;
  const amount = formatMoney(price.amount, price.currency);
  const templates = {
    cell_month: words.perCellMonth,
    month: words.perMonth,
    year: words.perYear,
  };
  return fillTemplate(templates[price.per], { amount });
}

export function periodLine(
  period: Subscription["period"],
  zone: string,
  words: PlansWords["plan"],
): string {
  const last = shiftDay(zonedDay(period.end, zone), -1);
  return fillTemplate(words.periodRange, {
    start: formatInstantDay(period.start, zone),
    end: formatDayWithYear(last),
  });
}

export function monthName(period: string): string {
  const [year, month] = period.split("-").map(Number);
  const first = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, 1));
  return new Intl.DateTimeFormat("en", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(first);
}

export const dayAfterText = (day: string) =>
  formatDayWithYear(shiftDay(day, 1));

export const dash = "—";
// J18's view helpers (J18 §6): money with its currency code, the price and period lines, a month's name and the next day.
