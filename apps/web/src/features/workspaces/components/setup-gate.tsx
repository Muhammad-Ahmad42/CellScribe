"use client";

import type { ReactNode } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { RouteGate } from "@/components/layout/route-gate";
import type { NavId } from "@/config/navigation";
import { useSessionActions, useSessionStatus } from "@/lib/session";

type SetupGateProps = {
  id: NavId;
  page: string;
  access: AccessWords;
  errorTitle: string;
  skeleton: ReactNode;
  children: ReactNode;
};

export function SetupGate({
  id,
  page,
  access,
  errorTitle,
  skeleton,
  children,
}: SetupGateProps) {
  const { status, error } = useSessionStatus();
  const { retry } = useSessionActions();
  if (status === "loading") return skeleton;
  if (status === "error") {
    return (
      <PartError
        heading
        className="w-full max-w-sign-in-card"
        title={errorTitle}
        error={error}
        access={access}
        onRetry={() => void retry()}
      />
    );
  }
  return (
    <RouteGate id={id} page={page} words={access}>
      {children}
    </RouteGate>
  );
}
// The gate of B1 to B3 (B1 §8): its own loading card and error while /v1/me loads or fails, then the route guard's A8 or A9 in place.
