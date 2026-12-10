"use client";

import { useEffect } from "react";
import { useStore } from "zustand";

import { useLiveEvent } from "@/lib/realtime";
import { useScopedStore } from "@/lib/store";

import { createSheetStore } from "../store/report-sheet-store";

export function useReportSheet(
  workspaceId: string,
  reportId: string,
  sheetId: string,
) {
  const store = useScopedStore(
    `reports.sheet:${workspaceId}:${reportId}:${sheetId}`,
    () => createSheetStore(workspaceId, reportId, sheetId),
  );
  const state = useStore(store);
  useEffect(() => {
    void store.getState().load();
  }, [store]);
  useLiveEvent(["report.ready"], () => void store.getState().reload());
  return state;
}
// A sheet's store for G2's panel: its first page loads once when the tab shows, and again only after report.ready (G2 §6).
