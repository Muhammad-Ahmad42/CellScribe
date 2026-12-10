import { appError } from "@/lib/errors";
import { displayName } from "@/lib/format";
import { http, pathSegment } from "@/lib/http";

import {
  type InvoicePage,
  invoicePageSchema,
} from "../schemas/invoices-schema";
import type { InvoicesService } from "./invoices-service";

const base = (organisationId: string) =>
  `/v1/organisations/${pathSegment(organisationId)}/invoices`;

const UNSAFE = /[\u0000-\u001f\u007f\\/]/g;
const FALLBACK = "invoice.pdf";

function fileName(disposition: unknown): string {
  if (typeof disposition !== "string") return FALLBACK;
  const sent = /filename="?([^";]+)"?/i.exec(disposition)?.[1] ?? "";
  const name = displayName(sent).replace(UNSAFE, "").trim();
  return name.toLowerCase().endsWith(".pdf") ? name : FALLBACK;
}

export const invoicesService: InvoicesService = {
  async list(organisationId, { limit, cursor, signal }) {
    const response = await http.get<unknown>(base(organisationId), {
      params: { limit, cursor: cursor ?? undefined },
      signal,
    });
    if (invoicePageSchema.safeParse(response.data).success) {
      return response.data as InvoicePage;
    }
    throw appError("defect", {
      title: "The invoices answer broke the contract.",
    });
  },
  async download(organisationId, invoiceId) {
    const response = await http.get<Blob>(
      `${base(organisationId)}/${pathSegment(invoiceId)}/download`,
      { responseType: "blob" },
    );
    const disposition: unknown = response.headers["content-disposition"];
    const blob = new Blob([response.data], { type: "application/pdf" });
    return { name: fileName(disposition), blob };
  },
};
// The live invoices service: GET a page of invoices and one invoice's PDF through lib/http, the list checked with Zod.
