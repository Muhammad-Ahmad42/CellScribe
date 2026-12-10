"use client";

import { parseAsString, useQueryState } from "nuqs";
import { useEffect, useRef, useState } from "react";

import { useToast } from "@/lib/toasts";

import { RETURN_STATUS } from "../lib/password-href";
import type { ProfileWords } from "../lib/profile-words";

export function usePasswordReturn(words: ProfileWords): boolean {
  const [status, setStatus] = useQueryState(RETURN_STATUS, parseAsString);
  const { show } = useToast();
  const handled = useRef(false);
  const [returned, setReturned] = useState(false);
  const message = words.toasts.passwordChanged;
  useEffect(() => {
    if (!status || handled.current) return;
    handled.current = true;
    if (status === "success") show({ tone: "status", message });
    setReturned(true);
    void setStatus(null, { history: "replace" });
  }, [status, setStatus, show, message]);
  return returned;
}
// J1's return from Keycloak (J1 §8): success shows its toast, cancelled nothing; the mark leaves the address.
