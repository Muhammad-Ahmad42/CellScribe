"use client";

import { useState } from "react";

import { useConfirmLeave } from "@/lib/unsaved";

import { leaveFor } from "../lib/leave-for";
import { startPasswordChange } from "../store/profile-store";

export const PROFILE_PATH = "/account/profile";

export function usePasswordChange() {
  const confirmLeave = useConfirmLeave();
  const [opening, setOpening] = useState(false);
  const [failed, setFailed] = useState(false);
  const start = async () => {
    if (opening || !(await confirmLeave("leave"))) return;
    setFailed(false);
    setOpening(true);
    try {
      leaveFor(await startPasswordChange(PROFILE_PATH));
    } catch {
      setOpening(false);
      setFailed(true);
    }
  };
  return { opening, failed, start: () => void start() };
}
// J1's "Change password" (J1 §7): the unsaved-changes guard first, then Keycloak's update-password page, or the banner when it won't open.
