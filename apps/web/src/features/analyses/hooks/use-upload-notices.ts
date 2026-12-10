"use client";

import { useEffect, useRef, useState } from "react";

import { fillTemplate } from "@/lib/format";
import { useToast } from "@/lib/toasts";

import { failedToast, noticeLine } from "../lib/upload-notice-line";
import type { UploadProgressWords } from "../lib/upload-words";
import type { Notice } from "../store/upload-rows";
import type { UploadsActions, UploadsData } from "../store/uploads-state";

type NoticeOptions = {
  uploads: UploadsData & { actions: UploadsActions };
  words: UploadProgressWords;
  zone: string;
  onUploads: boolean;
};

export function useUploadNotices(options: NoticeOptions): string {
  const { uploads, words, zone, onUploads } = options;
  const { notices, rows, visible, actions } = uploads;
  const seen = useRef<number | null>(null);
  const [said, setSaid] = useState("");
  const { show } = useToast();
  useEffect(() => {
    const last = notices.at(-1)?.id ?? 0;
    const since = seen.current;
    seen.current = last;
    if (since === null) return;
    const fresh = notices.filter((notice) => notice.id > since);
    const lines = fresh.map((notice) => noticeLine(notice, rows, words, zone));
    const spoken = lines.filter((line): line is string => line !== null);
    if (spoken.length > 0) setSaid(spoken.join(" "));
    fresh.forEach((notice: Notice) => {
      if (notice.kind === "rateLimited") {
        const seconds = notice.seconds ?? 0;
        const message = fillTemplate(words.panel.rateLimited, { seconds });
        show({ tone: "alert", message, retryAfter: seconds });
      }
      const failed = visible ? null : failedToast(notice, words, zone);
      if (!failed) return;
      const label = words.panel.showUploads;
      const onAct = () => actions.show(onUploads);
      show({ tone: "alert", message: failed, action: { label, onAct } });
    });
  }, [notices, rows, visible, actions, words, zone, onUploads, show]);
  return said;
}
// O11's one announcer and its toasts (O11 §8, §12): each notice said once, a rate limit, and a file that failed while O11 was hidden.
