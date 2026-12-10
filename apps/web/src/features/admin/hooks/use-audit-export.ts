"use client";

import { useState } from "react";

import { asAppError } from "@/lib/errors";
import { saveFile } from "@/lib/files/save-file";
import { fillTemplate } from "@/lib/format";
import { useToast } from "@/lib/toasts";

import { exportToast } from "../lib/audit-check-toast";
import type { AuditWords } from "../lib/audit-words";
import type { AuditFilters } from "../schemas/audit-schema";
import { exportAuditEvents } from "../store/audit-store";

type ExportInput = {
  workspaceId: string;
  filters: AuditFilters;
  total: number;
  words: AuditWords;
};

export function useAuditExport(input: ExportInput) {
  const { workspaceId, filters, total, words } = input;
  const { show } = useToast();
  const [busy, setBusy] = useState(false);
  const [heard, setHeard] = useState("");
  const run = async () => {
    setBusy(true);
    setHeard("");
    try {
      saveFile(await exportAuditEvents(workspaceId, filters));
      const count = { count: total };
      show({
        tone: "status",
        message: fillTemplate(words.export.ready, count),
      });
      setHeard(fillTemplate(words.export.heard, count));
    } catch (failure) {
      show(exportToast(asAppError(failure), words, () => void run()));
    } finally {
      setBusy(false);
    }
  };
  return { busy, heard, run: () => void run() };
}
// J14's "Export the list" (J14 §7): the CSV of every matching event saved through lib/files, its toast and line, or its failure toast.
