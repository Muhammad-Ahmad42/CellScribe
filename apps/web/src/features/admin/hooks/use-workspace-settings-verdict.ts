"use client";

import { useState } from "react";

import { fillTemplate } from "@/lib/format";
import { useToast } from "@/lib/toasts";

import type { SaveVerdict } from "../lib/workspace-settings-save-flow";
import type { WorkspaceSettingsWords } from "../lib/workspace-settings-words";
import type { WorkspaceSettingsValues } from "../schemas/workspace-settings-form-schema";
import type { WorkspaceSettingsForm } from "./use-workspace-settings-form";

export type ShownBanner = Extract<SaveVerdict, { kind: "banner" }>;

type FieldPath = keyof WorkspaceSettingsValues;

function placeFields(
  api: WorkspaceSettingsForm,
  fields: { path: string; message: string }[],
) {
  for (const { path, message } of fields) {
    api.form.setError(path as FieldPath, { message });
  }
  const first = fields[0]?.path;
  if (first) requestAnimationFrame(() => api.form.setFocus(first as FieldPath));
}

export function useWorkspaceSettingsVerdict(
  api: WorkspaceSettingsForm,
  words: WorkspaceSettingsWords,
) {
  const { show } = useToast();
  const [banner, setBanner] = useState<ShownBanner | null>(null);
  const place = (
    verdict: SaveVerdict,
    latest: WorkspaceSettingsValues | null,
  ) => {
    if (verdict.kind === "saved") {
      if (latest) api.form.reset(latest);
      show({ tone: "status", message: words.saved });
    } else if (verdict.kind === "toast") {
      const { seconds } = verdict;
      const message = fillTemplate(words.rateLimited, { seconds });
      show({ tone: "alert", message, retryAfter: seconds });
    } else if (verdict.kind === "banner") {
      setBanner(verdict);
    } else {
      placeFields(api, verdict.fields);
    }
  };
  const clear = () =>
    setBanner((held) => (held?.banner === "forbidden" ? held : null));
  return { banner, place, clear };
}
// Places J6's save verdict (J6 §8): the saved toast, the 429 toast, a banner kept until the next save, or messages under the fields.
