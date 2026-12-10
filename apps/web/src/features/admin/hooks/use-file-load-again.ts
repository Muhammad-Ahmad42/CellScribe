"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useToast } from "@/lib/toasts";

import type { FileFormatsWords } from "../lib/file-formats-words";
import { loadFileAgain } from "../store/column-map-store";

type LastFile = { file_id: string; name: string };

export function useFileLoadAgain(workspaceId: string, words: FileFormatsWords) {
  const router = useRouter();
  const { show } = useToast();
  const [busy, setBusy] = useState(false);
  const { banners } = words;
  const opened = (loadId: string, file: string) => {
    const href = hrefFor("analyses.dataHealth", { workspaceId, loadId });
    const action = {
      label: banners.openHealth,
      onAct: () => router.push(href),
    };
    show({
      tone: "status",
      message: fillTemplate(banners.loading, { file }),
      action,
    });
  };
  const load = async (file: LastFile, key = crypto.randomUUID()) => {
    setBusy(true);
    try {
      const accepted = await loadFileAgain(workspaceId, file.file_id, key);
      opened(accepted.load_id, file.name);
    } catch {
      const retry = () => void load(file, key);
      const action = { label: words.test.retry, onAct: retry };
      const message = fillTemplate(banners.loadFailed, { file: file.name });
      show({ tone: "alert", message, action });
    } finally {
      setBusy(false);
    }
  };
  return { busy, load };
}
// J8's Load {file} (J8 §7, P78): the last failed file read again with the saved map, with a link to its data health or a Retry.
