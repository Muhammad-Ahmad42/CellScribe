"use client";

import { useMemo, useState } from "react";

import type { AppError } from "@/lib/errors";
import { useRead } from "@/lib/reads";
import { useScopedStore } from "@/lib/store";

import { invoicesSource, showMoreInvoices } from "../store/invoices-store";

type MoreState =
  { status: "idle" | "loading" } | { status: "error"; error: AppError };

export function useInvoices(organisationId: string, enabled: boolean) {
  const source = useMemo(
    () => invoicesSource(organisationId),
    [organisationId],
  );
  const view = useRead(source, enabled);
  const store = useScopedStore(source.key, source.create);
  const [more, setMore] = useState<MoreState>({ status: "idle" });
  const showMore = async (): Promise<void> => {
    setMore({ status: "loading" });
    const outcome = await showMoreInvoices(store, organisationId);
    setMore(
      outcome.ok
        ? { status: "idle" }
        : { status: "error", error: outcome.error },
    );
  };
  return { ...view, more, showMore };
}
// J18's read of the invoices (J18 §6): the first 50, and "Show more" adding the next page with its own failure.
