"use client";

import { useSyncExternalStore } from "react";
import { useStore } from "zustand";

import {
  DEFAULT_CONTROLS,
  getMockControls,
  type MockControls,
  subscribeMockControls,
} from "@/lib/mock/controls";
import {
  type ReportedError,
  reportedErrors,
  subscribeReportedErrors,
} from "@/lib/errors";

import { toolbarView, type ToolbarView } from "./toolbar-state";

const serverControls = () => DEFAULT_CONTROLS;
const noReports = (): readonly ReportedError[] => [];

export function useMockControls(): MockControls {
  return useSyncExternalStore(
    subscribeMockControls,
    getMockControls,
    serverControls,
  );
}

export function useReportedErrors(): readonly ReportedError[] {
  return useSyncExternalStore(
    subscribeReportedErrors,
    reportedErrors,
    noReports,
  );
}

export function useToolbarView<T>(select: (view: ToolbarView) => T): T {
  return useStore(toolbarView, select);
}

// The toolbar's reads: the mock controls, the reported errors and its own view, each through an external store subscription.
