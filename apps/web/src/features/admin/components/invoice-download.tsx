"use client";

import { ActionButton } from "@/components/ui/action-button";
import { fillTemplate } from "@/lib/format";

import type { PlansWords } from "../lib/plans-words";
import type { Invoice } from "../schemas/invoices-schema";

type InvoiceDownloadProps = {
  invoice: Invoice;
  allowed: boolean;
  reason: string | undefined;
  busy: boolean;
  words: PlansWords["invoices"];
  onDownload: (invoice: Invoice) => void;
};

export function InvoiceDownload(props: InvoiceDownloadProps) {
  const { invoice, allowed, reason, busy, words, onDownload } = props;
  return (
    <ActionButton
      size="sm"
      kind="tertiary"
      loading={busy}
      allowed={allowed}
      reason={reason}
      aria-label={fillTemplate(words.downloadName, { number: invoice.number })}
      onClick={() => onDownload(invoice)}
    >
      {words.download}
    </ActionButton>
  );
}
// J18's "Download" on one invoice (J18 §7): named with the invoice number, disabled with its reason without billing.manage.
