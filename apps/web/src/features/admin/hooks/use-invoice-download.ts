"use client";

import { useState } from "react";

import { asAppError } from "@/lib/errors";
import { saveFile } from "@/lib/files/save-file";
import { fillTemplate } from "@/lib/format";
import { useToast } from "@/lib/toasts";

import { plansFailureToast } from "../lib/plans-failure";
import type { PlansWords } from "../lib/plans-words";
import type { Invoice } from "../schemas/invoices-schema";
import { downloadInvoice } from "../store/invoices-store";

type Say = (message: string) => void;

export function useInvoiceDownload(
  organisationId: string,
  words: PlansWords,
  say: Say,
) {
  const { show } = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const run = async (invoice: Invoice): Promise<void> => {
    setBusy(invoice.id);
    try {
      saveFile(await downloadInvoice(organisationId, invoice));
      say(fillTemplate(words.invoices.downloaded, { number: invoice.number }));
    } catch (failure) {
      const retry = () => void run(invoice);
      const message = words.toasts.downloadFailed;
      show(
        plansFailureToast(asAppError(failure), message, words.toasts, retry),
      );
    } finally {
      setBusy(null);
    }
  };
  return { busy, download: (invoice: Invoice) => void run(invoice) };
}
// J18's "Download" on an invoice row (J18 §7): the file saved through lib/files and announced, or an alert toast with Retry.
