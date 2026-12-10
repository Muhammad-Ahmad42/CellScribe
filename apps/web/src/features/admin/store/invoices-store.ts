import type { SavedFile } from "@/lib/files/save-file";
import type { ReadSource } from "@/lib/reads";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import type { Invoice } from "../schemas/invoices-schema";
import { type InvoicesService, invoicesService } from "../services";

export const INVOICES_PAGE_SIZE = 50;

export interface InvoiceList {
  items: Invoice[];
  nextCursor: string | null;
}

export type InvoicesStore = ResourceStore<InvoiceList>;

export const invoicesStoreKey = (organisationId: string) =>
  `admin.invoices:${organisationId}`;

export function invoicesSource(
  organisationId: string,
  service: InvoicesService = invoicesService,
): ReadSource<InvoiceList> {
  return {
    key: invoicesStoreKey(organisationId),
    events: ["reset"],
    create: () =>
      createResourceStore<InvoiceList>(
        async ({ signal }) => {
          const page = await service.list(organisationId, {
            limit: INVOICES_PAGE_SIZE,
            cursor: null,
            signal,
          });
          return { data: { items: page.data, nextCursor: page.next_cursor } };
        },
        { isEmpty: () => false, invalidatedBy: service.subscribe },
      ),
  };
}

export function showMoreInvoices(
  store: InvoicesStore,
  organisationId: string,
  service: InvoicesService = invoicesService,
) {
  const list = store.getState().resource.data;
  const cursor = list?.nextCursor ?? null;
  return store.getState().write(
    `more:${cursor}`,
    async () => {
      const page = await service.list(organisationId, {
        limit: INVOICES_PAGE_SIZE,
        cursor,
      });
      const held = store.getState().resource.data;
      if (!held) return null;
      const items = [...held.items, ...page.data];
      return { data: { items, nextCursor: page.next_cursor } };
    },
    { version: null },
  );
}

export function downloadInvoice(
  organisationId: string,
  invoice: Invoice,
  service: InvoicesService = invoicesService,
): Promise<SavedFile> {
  return service.download(organisationId, invoice.id);
}
// J18's invoices in the organisation's registry (J18 §6): a page of 50, the next page added to the end, and one invoice's file.
