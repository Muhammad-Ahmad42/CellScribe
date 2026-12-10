"use client";

import { useEffect, useState } from "react";

import type { AppError } from "@/lib/errors";

const MS = 1000;

export function useRetryWait(error: AppError | null): boolean {
  const seconds =
    error?.kind === "rate_limited" ? Math.max(error.retryAfter ?? 0, 0) : 0;
  const [waited, setWaited] = useState<AppError | null>(null);
  useEffect(() => {
    if (!error || seconds === 0) return;
    const timer = setTimeout(() => setWaited(error), seconds * MS);
    return () => clearTimeout(timer);
  }, [error, seconds]);
  return seconds > 0 && waited !== error;
}
// Whether Retry must still wait after a 429 (C1 §8, 06 §6.2): true until the error's retryAfter seconds have passed, then false.
