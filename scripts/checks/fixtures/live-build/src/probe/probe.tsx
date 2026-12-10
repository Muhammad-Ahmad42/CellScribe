"use client";

import { approvalsProbe } from "@/features/approvals/services";
import { eventsProbe } from "@/lib/realtime/services";
import { sessionProbe } from "@/lib/session/services";
import { DevLoader } from "@/probe/dev-loader";

export function Probe() {
  return (
    <main>
      {sessionProbe.side()} {eventsProbe.side()} {approvalsProbe.side()}
      <DevLoader />
    </main>
  );
}
// Reads each probe service through its services index, as a store would.
