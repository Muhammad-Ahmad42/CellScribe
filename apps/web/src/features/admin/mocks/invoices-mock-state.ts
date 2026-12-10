import type { InvoicePage } from "../schemas/invoices-schema";
import { canBill, plansProblems, plansVariant } from "./plans-mock-access";
import {
  invoiceFileSample,
  invoicePage,
  invoicesEmpty,
  invoicesLong,
  invoicesSample,
} from "./invoices.fixtures";

const rows = () =>
  plansVariant() === "plansInvoicesLong" ? invoicesLong : invoicesSample;

export function mockInvoices(
  limit: number,
  cursor: string | null,
): InvoicePage {
  if (plansVariant() === "plansInvoicesError") {
    throw structuredClone(plansProblems.unavailable);
  }
  const all = plansVariant() === "plansInvoicesEmpty" ? invoicesEmpty : rows();
  const start = cursor ? Number(cursor) : 0;
  const end = start + limit;
  const page = invoicePage(all.slice(start, end));
  return { ...page, next_cursor: end < all.length ? String(end) : null };
}

export function mockInvoiceFile(invoiceId: string) {
  if (plansVariant() === "plansDownloadError") {
    throw structuredClone(plansProblems.unavailable);
  }
  if (!canBill()) throw structuredClone(plansProblems.forbidden);
  const found = rows().find((each) => each.id === invoiceId);
  const name = `${found?.number ?? "invoice"}.pdf`;
  return {
    name,
    blob: new Blob([invoiceFileSample], { type: "application/pdf" }),
  };
}
// Mock only: J18's invoices paged by offset, none, sixty, and the invoice file as a small PDF stand-in.
