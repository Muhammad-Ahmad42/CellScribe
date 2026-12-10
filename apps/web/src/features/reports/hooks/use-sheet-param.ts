"use client";

import { parseAsString, useQueryState } from "nuqs";
import { useEffect } from "react";

type SheetParam = { id: string }[];

export function useSheetParam(sheets: SheetParam) {
  const [param, setParam] = useQueryState("sheet", parseAsString);
  const first = sheets[0]?.id ?? null;
  const known = param !== null && sheets.some((sheet) => sheet.id === param);
  const active = known ? param : first;
  useEffect(() => {
    if (param !== null && !known && first !== null) {
      void setParam(null, { history: "replace" });
    }
  }, [param, known, first, setParam]);
  const select = (id: string) =>
    void setParam(id === first ? null : id, { history: "replace" });
  return { active, select };
}
// G2's ?sheet= (G2 §1, §7): the sheet shown, the first when absent or unknown (replacing the entry), a change replacing the history entry.
