import { useEffect } from "react";
import { useTranslations } from "use-intl";

import { useHasCapability } from "@/lib/session/hooks";

import { SYNC_STEPS, type SessionResult } from "../schemas/results";
import { useTell } from "./use-session";
import { useSessionFormat } from "./use-session-format";
import {
  useLoadResult,
  useResultStatus,
  useSaveResult,
  useSavedNotice,
  useSaving,
  useSessionResult,
} from "./use-session-result";
import { useSessionNavigation } from "./use-session-navigation";
import { useSessionVariant } from "./use-variant";

function useSubtitle(result: SessionResult | null): string {
  const t = useTranslations("session.result.state");
  const format = useSessionFormat();
  const session = result?.session;
  if (!session) return "";
  if (session.state === "synced" && session.synced_at)
    return t("synced", { time: format.time(session.synced_at) });
  return session.state === "saved" || session.state === "synced"
    ? t("saved")
    : t("unsaved");
}

function useSaidSync(result: SessionResult | null) {
  const t = useTranslations("session.said");
  const notices = useSavedNotice();
  const sync = result?.sync?.state;
  const key =
    sync === "uploading" ? "uploading" : sync === "synced" ? "synced" : "saved";
  return {
    text: notices > 0 && sync ? t(key) : null,
    stamp: notices * 10 + (sync ? SYNC_STEPS.indexOf(sync) : 0),
  };
}

export function useResultScreen(visitId: string, sessionId: string) {
  const status = useResultStatus();
  const result = useSessionResult();
  const load = useLoadResult();
  const save = useSaveResult();
  const tell = useTell();
  const variant = useSessionVariant();
  const nav = useSessionNavigation(visitId);
  const capable = useHasCapability("field_sessions.record");
  useEffect(() => void load(sessionId), [load, sessionId, variant]);
  const saved =
    result?.session.state === "saved" || result?.session.state === "synced";
  const saveNow = async () => {
    const ok = await save();
    tell(
      ok
        ? { key: "saved", tone: "status" }
        : { key: "saveFailed", tone: "alert" },
    );
    return ok;
  };
  return {
    status,
    result,
    saved,
    saving: useSaving(),
    line: useSubtitle(result),
    nav,
    canSave: capable && result?.environment.access !== "viewOnly",
    save: () => void saveNow(),
    leave: () => (saved ? nav.back() : void saveNow().then(() => nav.back())),
    said: useSaidSync(result),
  };
}
// K6's view model: read the session's results, save them (also on leaving), the subtitle, permissions and what the live region says.
