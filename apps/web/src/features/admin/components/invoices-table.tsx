import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";
import { formatInstantDayWithYear } from "@/lib/format";

import type { InvoiceActions } from "../lib/invoice-actions";
import { formatMoney } from "../lib/plans-view";
import type { PlansWords } from "../lib/plans-words";
import type { Invoice } from "../schemas/invoices-schema";
import { InvoiceDownload } from "./invoice-download";

type InvoicesTableProps = {
  invoices: readonly Invoice[];
  zone: string;
  words: PlansWords["invoices"];
  actions: InvoiceActions;
};

export function InvoicesTable({
  invoices,
  zone,
  words,
  actions,
}: InvoicesTableProps) {
  const head = (
    <>
      <TableHeadCell>{words.number}</TableHeadCell>
      <TableHeadCell>{words.date}</TableHeadCell>
      <TableHeadCell numeric>{words.amount}</TableHeadCell>
      <TableHeadCell>
        <span className="sr-only">{words.download}</span>
      </TableHeadCell>
    </>
  );
  return (
    <div className="min-w-0 overflow-hidden rounded-md border border-border max-tablet:hidden">
      <Table head={head} caption={words.caption} framed={false} scroll={false}>
        {invoices.map((invoice) => (
          <TableRow key={invoice.id}>
            <TableCell header className="tabular-nums">
              {invoice.number}
            </TableCell>
            <TableCell className="tabular-nums">
              {formatInstantDayWithYear(invoice.issued_at, zone)}
            </TableCell>
            <TableCell numeric>
              {formatMoney(invoice.amount, invoice.currency)}
            </TableCell>
            <TableCell className="text-end">
              <InvoiceDownload
                {...actions}
                {...{ invoice, words }}
                busy={actions.busy === invoice.id}
              />
            </TableCell>
          </TableRow>
        ))}
      </Table>
    </div>
  );
}
// J18's invoices table (J18 §4): the number, the date, the amount with its currency and a Download button; cards stand in on a phone.
