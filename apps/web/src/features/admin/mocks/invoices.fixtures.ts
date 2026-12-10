import type { Invoice, InvoicePage } from "../schemas/invoices-schema";

const invoice = (n: number, issued: string, amount: number): Invoice => ({
  id: `019a9aa0-1a2b-7c3d-8e4f-${String(n).padStart(12, "0")}`,
  number: `INV-2026-${String(n).padStart(3, "0")}`,
  issued_at: issued,
  amount,
  currency: "USD",
});

export const invoicesSample: Invoice[] = [
  invoice(11, "2026-11-01T00:00:00Z", 478),
  invoice(10, "2026-10-01T00:00:00Z", 467.5),
  invoice(9, "2026-09-01T00:00:00Z", 450),
];

export const invoicesLong: Invoice[] = Array.from(
  { length: 60 },
  (_, index) => {
    const n = 60 - index;
    const month = String(((n + 2) % 12) + 1).padStart(2, "0");
    const year = 2022 + Math.floor((n + 2) / 12);
    return invoice(
      n,
      `${year}-${month}-01T00:00:00Z`,
      300 + ((n * 37) % 200) + 0.5,
    );
  },
);

export const invoicesEmpty: Invoice[] = [];

export const invoicePage = (rows: Invoice[]): InvoicePage => ({
  data: rows,
  next_cursor: null,
});

export const invoiceFileSample = "%PDF-1.4 sample invoice";
// The invoice fixtures of J18 (J18 §6): three invoices, none, and sixty for "Show more", with a stand-in file.
