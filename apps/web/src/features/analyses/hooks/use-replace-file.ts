"use client";

import { type ChangeEvent, useState } from "react";

import { fillTemplate } from "@/lib/format";
import { useToast } from "@/lib/toasts";

import { checkFile } from "../lib/file-checks";
import type { LoadHealthWords } from "../lib/load-health-words";
import { useUploadsStore } from "./use-uploads";

type ReplaceOptions = {
  workspaceId: string;
  words: LoadHealthWords["replace"];
  fileName: string;
  loadId: string;
  inputId: string;
};

export function useReplaceFile(options: ReplaceOptions) {
  const { workspaceId, words, fileName, loadId, inputId } = options;
  const uploads = useUploadsStore(workspaceId);
  const { show } = useToast();
  const [picked, setPicked] = useState<File | null>(null);
  return {
    picked,
    choose() {
      document.getElementById(inputId)?.click();
    },
    pick(event: ChangeEvent<HTMLInputElement>) {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) return;
      const check = checkFile(file);
      if (check === "ready") return setPicked(file);
      const message = check === "too_large" ? words.tooLarge : words.wrongType;
      show({ tone: "alert", message });
    },
    confirm() {
      if (!picked) return;
      uploads.getState().replace(picked, { fileName, loadId });
      show({
        tone: "status",
        message: fillTemplate(words.started, { file: picked.name }),
      });
      setPicked(null);
    },
    cancel: () => setPicked(null),
  };
}
// E4's Replace for one file (E4 §7): the chooser, the browser's checks, then the confirmation, and the upload through the uploads store.
