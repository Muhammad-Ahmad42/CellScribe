"use client";

import { useState } from "react";

import { fillTemplate } from "@/lib/format";

import { monthName } from "../lib/plans-view";
import type { PlansWords } from "../lib/plans-words";
import { useCardUpdate } from "./use-card-update";
import { useInvoiceDownload } from "./use-invoice-download";
import { useInvoices } from "./use-invoices";
import { usePlans } from "./use-plans";
import { usePlansReturn } from "./use-plans-return";
import { usePlansWrites } from "./use-plans-writes";
import { useUsage } from "./use-usage";

export function usePlansPage(words: PlansWords) {
  const plans = usePlans();
  const { organisationId, store, enabled } = plans;
  const query = usePlansReturn({ store, words });
  const usage = useUsage(organisationId, enabled, query.period);
  const invoices = useInvoices(organisationId, enabled);
  const [heard, setHeard] = useState("");
  const context = { organisationId, store, words };
  const writes = usePlansWrites(context);
  const card = useCardUpdate(context);
  const download = useInvoiceDownload(organisationId, words, setHeard);
  const choosePeriod = (period: string) => {
    query.setPeriod(period);
    const month = monthName(period);
    setHeard(fillTemplate(words.usage.shown, { month }));
  };
  return {
    ...{ plans, usage, invoices, writes, card, download },
    notChanged: query.notChanged,
    heard,
    choosePeriod,
  };
}
// J18's page state (J18 §6, §7): the subscription, usage and invoices read apart, the writes, and the polite line for the status region.
