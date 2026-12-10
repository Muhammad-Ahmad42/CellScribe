"use client";

import { useEffect, useEffectEvent, useRef } from "react";

import type { AppError } from "@/lib/errors";

import type {
  Operations,
  OperationsPeriod,
} from "../schemas/operations-schema";

export type Held = { period: OperationsPeriod; data: Operations };
export type Failure = (
  error: AppError,
  held: Held,
  asked: OperationsPeriod,
) => void;

type Watch = {
  period: OperationsPeriod;
  failed: AppError | null;
  held: Held | null;
  onFailure: Failure;
};

export function useFailedPeriod({ period, failed, held, onFailure }: Watch) {
  const told = useRef(new Set<OperationsPeriod>());
  const tell = useEffectEvent(onFailure);
  useEffect(() => {
    if (!failed || !held || held.period === period) return;
    if (told.current.has(period)) return;
    told.current.add(period);
    tell(failed, held, period);
  }, [failed, held, period]);
  return (next: OperationsPeriod) => told.current.delete(next);
}
// Tells once when a period the manager asked for fails to load while another period's figures are on screen (H3 §7).
