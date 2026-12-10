"use client";

import { useEffect } from "react";

export const FOOT_SHEET_ATTRIBUTE = "data-foot-sheet";

function shiftOpenSheets(by: number) {
  const root = document.documentElement;
  const open = Number(root.getAttribute(FOOT_SHEET_ATTRIBUTE) ?? 0) + by;
  if (open > 0) root.setAttribute(FOOT_SHEET_ATTRIBUTE, String(open));
  else root.removeAttribute(FOOT_SHEET_ATTRIBUTE);
}

export function FootSheetMark() {
  useEffect(() => {
    shiftOpenSheets(1);
    return () => shiftOpenSheets(-1);
  }, []);
  return null;
}
// Marks the page root while a sheet from the foot is open (C1 AC28), so the Demo data badge moves clear of the sheet's rows.
