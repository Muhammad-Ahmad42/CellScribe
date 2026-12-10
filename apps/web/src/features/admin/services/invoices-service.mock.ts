import { onMockControlsChanged, runMock } from "@/lib/mock";

import { mockInvoiceFile, mockInvoices } from "../mocks/invoices-mock-state";
import { invoicePage, invoicesEmpty } from "../mocks/invoices.fixtures";
import { PLANS_SOURCE } from "../mocks/plans-mock-access";
import type { InvoicesService } from "./invoices-service";

export const invoicesService: InvoicesService = {
  list: (_organisationId, { limit, cursor }) =>
    runMock(PLANS_SOURCE, () => mockInvoices(limit, cursor), {
      empty: invoicePage(invoicesEmpty),
    }),
  download: (_organisationId, invoiceId) =>
    runMock(PLANS_SOURCE, () => mockInvoiceFile(invoiceId)),
  subscribe: (listener) => onMockControlsChanged(listener),
};
// The mock invoices service: pages of invoices under the admin scenario, none, sixty, and a file that saves as a small PDF.
