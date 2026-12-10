"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { fillTemplate } from "@/lib/format";
import { useScopedStore } from "@/lib/store";
import { useToast } from "@/lib/toasts";

import {
  LOAD_START_KEY,
  opensAfterStart,
  startRequestOf,
} from "../lib/load-health-start";
import type { LoadHealthWords } from "../lib/load-health-words";
import type { LoadHealth } from "../schemas/load-health-schema";
import {
  createStartAnalysisStore,
  startAnalysis,
} from "../store/start-analysis-store";

type StartOptions = {
  workspaceId: string;
  load: LoadHealth | null;
  excluded: readonly number[];
  words: LoadHealthWords["banners"];
};

export function useDataHealthStart(options: StartOptions) {
  const { workspaceId, load, excluded, words } = options;
  const store = useScopedStore(LOAD_START_KEY, createStartAnalysisStore);
  const router = useRouter();
  const { show } = useToast();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const pressed = useRef(false);
  async function start() {
    if (pressed.current || !load) return;
    pressed.current = true;
    setBusy(true);
    setFailure(null);
    const request = startRequestOf(load, excluded);
    const outcome = await startAnalysis(store, workspaceId, request);
    if (outcome.ok && outcome.data) {
      return router.push(opensAfterStart(workspaceId, outcome.data));
    }
    pressed.current = false;
    setBusy(false);
    if (outcome.ok) return;
    const { error } = outcome;
    if (error.kind !== "rate_limited") return setFailure(words.startFailed);
    const seconds = error.retryAfter ?? 0;
    show({
      tone: "alert",
      message: fillTemplate(words.rateLimited, { seconds }),
      retryAfter: seconds,
    });
  }
  return { busy, failure, start };
}
// E4's Continue (E4 §7): one start under one key for a press and its retries; a 5xx shows a banner and a 429 a toast.
