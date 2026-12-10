"use client";

import {
  faultFamilyValues,
  pathsV1WorkspacesWsFaultSignaturesGetParametersQuerySortValues as sortValues,
} from "@cellscribe/contracts";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useState } from "react";

import type {
  SignatureFamily,
  SignaturePage,
  SignatureSort,
} from "../lib/fault-signature-types";
import { nextSort, type SignatureColumn } from "../lib/signature-sort";
import { DEFAULT_SORT } from "../store/fault-signature-stores";
import { useFaultSignatures } from "./use-fault-signatures";

const familyParser = parseAsStringLiteral(faultFamilyValues);
const sortParser = parseAsStringLiteral(sortValues).withDefault(DEFAULT_SORT);

function useHeld(page: SignaturePage | null): SignaturePage | null {
  const [held, setHeld] = useState(page);
  if (page && held !== page) setHeld(page);
  return page ?? held;
}

export function useFaultSignatureView(workspaceId: string, allowed: boolean) {
  const [family, setFamily] = useQueryState("family", familyParser);
  const [sort, setSort] = useQueryState("sort", sortParser);
  const [openId, setOpenId] = useState<string | null>(null);
  const [wantIssues, setWantIssues] = useState(false);
  const read = useFaultSignatures(workspaceId, { family, sort }, allowed);
  const page = useHeld(read.resource.data);
  return {
    family,
    sort,
    page,
    read,
    openId,
    wantIssues,
    chooseFamily: (next: SignatureFamily | null) => void setFamily(next),
    sortBy: (column: SignatureColumn) =>
      void setSort(nextSort(sort as SignatureSort, column)),
    toggle: (id: string) => {
      setWantIssues(false);
      setOpenId((was) => (was === id ? null : id));
    },
    openIssues: (id: string) => {
      setOpenId(id);
      setWantIssues(true);
    },
    issuesFocused: () => setWantIssues(false),
  };
}

export type FaultSignatureView = ReturnType<typeof useFaultSignatureView>;
// D7's page state: family and sort in the address, the rules held across a filter, and which rule's panel is open.
