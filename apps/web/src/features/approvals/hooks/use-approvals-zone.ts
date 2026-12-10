"use client";

import { fillWords } from "@/lib/approvals";
import { zoneOffset } from "@/lib/format";
import { useWorkspace } from "@/lib/session";

import { useApprovalsWorkspace } from "./use-approvals-workspace";

const FALLBACK_ZONE = "UTC";

export function useApprovalsZone(template: string, now: number) {
  const workspace = useWorkspace(useApprovalsWorkspace() ?? "");
  const zone = workspace?.time_zone ?? FALLBACK_ZONE;
  const zoneName = fillWords(template, { zone, offset: zoneOffset(zone, now) });
  return { zone, zoneName };
}
// The workspace's time zone for approval times (06 §12, P59), and the words that name it: "Times in Asia/Riyadh (UTC+03:00)".
