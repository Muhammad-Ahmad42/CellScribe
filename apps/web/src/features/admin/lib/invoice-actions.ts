import type { Invoice } from "../schemas/invoices-schema";

export type InvoiceActions = {
  allowed: boolean;
  reason: string | undefined;
  busy: string | null;
  onDownload: (invoice: Invoice) => void;
};
// What J18's invoice rows share (J18 §7): whether Download is allowed and why not, which invoice is downloading, and the click.
