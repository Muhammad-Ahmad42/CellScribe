import { createParser, parseAsStringLiteral } from "nuqs";

const PERIOD = /^\d{4}-(0[1-9]|1[0-2])$/;

const parseAsPeriod = createParser({
  parse: (value) => (PERIOD.test(value) ? value : null),
  serialize: (value: string) => value,
});

export const PAYMENT_RETURNS = ["updated", "cancelled"] as const;

export const PLANS_QUERY = {
  period: parseAsPeriod,
  payment: parseAsStringLiteral(PAYMENT_RETURNS),
};

export type PaymentReturn = (typeof PAYMENT_RETURNS)[number];
// J18's address (J18 §1, §7): the month to show, checked, and the payment page's return mark, read once and removed.
