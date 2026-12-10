"use client";

import { useMemo, useState } from "react";

import { useRead } from "@/lib/reads";
import type { Resource } from "@/lib/store";

import type {
  Operations,
  OperationsPeriod,
} from "../schemas/operations-schema";
import { operationsSource } from "../store/operations-store";
import { type Failure, type Held, useFailedPeriod } from "./use-failed-period";

type Attempts = Partial<Record<OperationsPeriod, number>>;

export type OperationsRead = {
  resource: Resource<Operations>;
  shown: Operations | null;
  pending: boolean;
  retry: () => void;
  choose: (period: OperationsPeriod) => void;
};

export function useOperations(
  workspaceId: string,
  period: OperationsPeriod,
  setPeriod: (period: OperationsPeriod) => void,
  onFailure: Failure,
): OperationsRead {
  const [attempts, setAttempts] = useState<Attempts>({});
  const source = useMemo(
    () => operationsSource(workspaceId, period, attempts[period] ?? 0),
    [workspaceId, period, attempts],
  );
  const read = useRead(source);
  const { status, data, error } = read.resource;
  const [held, setHeld] = useState<Held | null>(null);
  if (data && (status === "ready" || status === "empty")) {
    if (held?.data !== data) setHeld({ period, data });
  }
  const forget = useFailedPeriod({
    period,
    failed: status === "error" ? error : null,
    held,
    onFailure,
  });
  const loading = status === "idle" || status === "loading";
  const shown = data && status !== "error" ? data : (held?.data ?? null);
  const choose = (next: OperationsPeriod) => {
    if (forget(next)) {
      setAttempts((now) => ({ ...now, [next]: (now[next] ?? 0) + 1 }));
    }
    setPeriod(next);
  };
  return {
    resource: read.resource,
    shown,
    pending: loading && shown !== null,
    retry: read.retry,
    choose,
  };
}
// H3's operations for one period: the last answer stays on screen, marked busy, while a new period loads, and a failed change is told once.
