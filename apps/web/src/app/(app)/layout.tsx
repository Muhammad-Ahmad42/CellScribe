import type { ReactNode } from "react";

import { SessionGate } from "@/components/layout/session-gate";

export default function SignedInLayout({ children }: { children: ReactNode }) {
  return <SessionGate>{children}</SessionGate>;
}
// The signed-in pages' layout (06 §3.1): the session gate, which opens A1 after signing out.
