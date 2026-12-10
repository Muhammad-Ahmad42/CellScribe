"use client";

import {
  type ArrivalNotice,
  lastWorkspaceCookie,
  replaceDocument,
  START_PATH,
} from "@/lib/navigation";

export function useEnterApp() {
  return (notice: ArrivalNotice, workspaceId?: string) => {
    if (workspaceId) document.cookie = lastWorkspaceCookie(workspaceId);
    replaceDocument(`${START_PATH}?notice=${notice}`);
  };
}
// Opens the start page after a join or a new password (A2 §7, A5 §7) by a full load, as the person may have changed; it says which.
