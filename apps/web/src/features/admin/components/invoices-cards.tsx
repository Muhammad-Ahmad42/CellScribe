import { formatInstantDayWithYear } from "@/lib/format";

import type { InvoiceActions } from "../lib/invoice-actions";
import { formatMoney } from "../lib/plans-view";
import type { PlansWords } from "../lib/plans-words";
import type { Invoice } from "../schemas/invoices-schema";
import { InvoiceDownload } from "./invoice-download";

type InvoicesCardsProps = {
  invoices: readonly Invoice[];
  zone: string;
  words: PlansWords["invoices"];
  actions: InvoiceActions;
};

export function InvoicesCards({
  invoices,
  zone,
  words,
  actions,
}: InvoicesCardsProps) {
  return (
    <ul
      aria-label={words.caption}
      className="flex flex-col gap-2 tablet:hidden"
    >
      {invoices.map((invoice) => (
        <li
          key={invoice.id}
          className="flex flex-col gap-1 rounded-md border border-border px-3 py-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium tabular-nums">{invoice.number}</span>
            <span className="tabular-nums">
              {formatMoney(invoice.amount, invoice.currency)}
            </span>
          </div>
          <span className="text-secondary text-text-muted tabular-nums">
            {formatInstantDayWithYear(invoice.issued_at, zone)}
          </span>
          <InvoiceDownload
            {...actions}
            {...{ invoice, words }}
            busy={actions.busy === invoice.id}
          />
        </li>
      ))}
    </ul>
  );
}
// J18's invoices on a phone (J18 §10): one card per invoice with its number and amount, its date and Download.
