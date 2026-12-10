"use client";

import { approvalSubjectTypeValues } from "@cellscribe/contracts";
import { parseAsStringLiteral, useQueryStates } from "nuqs";
import { useCallback } from "react";

import { useAccess } from "@/lib/session";

import { APPROVAL_TYPES } from "../lib/approval-types";
import type {
  ApprovalSubjectType,
  ApprovalView,
} from "../schemas/approval-schema";

export const TAB_VALUES = [
  "waiting-for-you",
  "waiting-for-others",
  "decided-today",
] as const;
export type TabValue = (typeof TAB_VALUES)[number];

const QUERY = {
  tab: parseAsStringLiteral(TAB_VALUES.slice(1)),
  type: parseAsStringLiteral(approvalSubjectTypeValues),
};

export const VIEW_OF: Readonly<Record<TabValue, ApprovalView>> = {
  "waiting-for-you": "waiting_for_you",
  "waiting-for-others": "waiting_for_others",
  "decided-today": "decided_today",
};

function useReleasedType(type: ApprovalSubjectType | null) {
  const flag = type ? APPROVAL_TYPES[type].flag : null;
  return useAccess({ flag: flag ?? undefined }) ? type : null;
}

export function useApprovalView() {
  const [query, setQuery] = useQueryStates(QUERY, { history: "replace" });
  const tab: TabValue = query.tab ?? "waiting-for-you";
  const released = useReleasedType(query.type);
  const type = tab === "waiting-for-you" ? released : null;
  const chooseTab = useCallback(
    (next: string) => {
      const value = TAB_VALUES.find((each) => each === next);
      if (!value) return;
      void setQuery({
        tab: value === "waiting-for-you" ? null : value,
        type: null,
      });
    },
    [setQuery],
  );
  const chooseType = useCallback(
    (next: ApprovalSubjectType | null) => void setQuery({ type: next }),
    [setQuery],
  );
  return { tab, type, chooseTab, chooseType };
}
// E7's tab and type in the URL (E7 §1, §7): every type the contract names, an unknown value or an unreleased type read as the default.
