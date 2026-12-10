import type { SavedFile } from "@/lib/files/save-file";

import type { InvoicePage } from "../schemas/invoices-schema";

export interface InvoicesService {
  list(
    organisationId: string,
    options: { limit: number; cursor: string | null; signal?: AbortSignal },
  ): Promise<InvoicePage>;
  download(organisationId: string, invoiceId: string): Promise<SavedFile>;
  subscribe?(listener: () => void): () => void;
}
// J18's invoices service (J18 §6): a page of invoices, newest first, and one invoice's file as the provider's PDF.
