"use client";

import { useEffect, useState } from "react";

import { type Chunk, useChunk } from "@/lib/chunks";
import { useToast } from "@/lib/toasts";

export function useArmedPart<P, A = true>(chunk: Chunk<P>, failed: string) {
  const [armed, setArmed] = useState<A | null>(null);
  const { view, error, retry } = useChunk(chunk, armed !== null);
  const { show } = useToast();
  useEffect(() => {
    if (error) show({ tone: "alert", message: failed });
  }, [error, show, failed]);
  const arm = (form: A) => {
    if (error) retry();
    setArmed(form);
  };
  return { armed: error ? null : armed, arm, view: error ? null : view };
}
// A part opened from a plain trigger (B69): its code loads on the first press; a failed load says so in a toast, the next press asks again.
