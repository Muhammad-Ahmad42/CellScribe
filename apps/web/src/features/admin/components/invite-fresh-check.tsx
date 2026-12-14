"use client";

import {
  FreshCheckBanner,
  type FreshCheckWords,
} from "@/components/feedback/fresh-check-banner";
import { useVerifyAgain } from "@/components/feedback/use-verify-again";

export function InviteFreshCheck({ words }: { words: FreshCheckWords }) {
  return <FreshCheckBanner words={words} onVerify={useVerifyAgain()} />;
}
// O12's fresh-check banner: "Verify again" goes to sign-in and back, and the saved list is still there.
