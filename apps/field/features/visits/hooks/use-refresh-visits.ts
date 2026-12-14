import { useCallback, useState } from "react";

import { OFFLINE_TYPE } from "@/lib/http/problem";
import { useSyncNow } from "@/lib/sync/hooks";

import { useReloadToday, useSetTodayNotice } from "./use-today-visits";

export function useRefreshVisits() {
  const syncNow = useSyncNow();
  const reload = useReloadToday();
  const setNotice = useSetTodayNotice();
  const [refreshing, setRefreshing] = useState(false);
  const refresh = useCallback(async () => {
    setRefreshing(true);
    const problem = await syncNow();
    setRefreshing(false);
    if (!problem) return reload();
    if (problem.type === OFFLINE_TYPE) return setNotice({ kind: "offline" });
    if (problem.status === 429)
      return setNotice({
        kind: "rateLimited",
        seconds: problem.retry_after ?? 60,
      });
    setNotice({ kind: "refreshFailed", cause: `${problem.title}.` });
  }, [reload, setNotice, syncNow]);
  return { refreshing, refresh };
}
// Pull to refresh on K2: one sync through lib/sync, then the local visits read again, or the toast that says why not.
