"use client";

import { parseAsString, useQueryState } from "nuqs";
import { useCallback } from "react";

export function useWorkspaceAccessQuery() {
  const [workspace, setWorkspace] = useQueryState(
    "workspace",
    parseAsString.withOptions({ history: "replace" }),
  );
  const choose = useCallback(
    (next: string | null) => void setWorkspace(next || null),
    [setWorkspace],
  );
  return { workspace: workspace || null, choose };
}
// I2's workspace filter in the address (I2 §7): ?workspace= read and replaced, so a shared link or I1's "Manage access" opens one.
