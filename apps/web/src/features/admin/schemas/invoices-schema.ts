import type { components } from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type Invoice = components["schemas"]["Invoice"];
export type InvoicePage = components["schemas"]["InvoicePage"];

const text = () => z.string().check(z.minLength(1));

export const invoicePageSchema = z.object({
  data: z.array(
    z.object({
      id: text(),
      number: text(),
      issued_at: text(),
      amount: z.number(),
      currency: text(),
    }),
  ),
  next_cursor: z.nullable(text()),
});
// J18's invoices page from the contract (J18 §6): number, date, amount and currency, with the cursor for the next page.
