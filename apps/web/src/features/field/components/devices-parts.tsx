"use client";

import type { ZoneClock } from "@/lib/format";

import type { DevicesWrites } from "../hooks/use-devices-writes";
import type { DeviceView } from "../lib/devices-view";
import type { DevicesWords } from "../lib/devices-words";
import { DevicesCodePart } from "./devices-code-part";
import { DevicesRevokePart } from "./devices-revoke-part";

type DevicesPartsProps = {
  words: DevicesWords;
  clock: ZoneClock;
  writes: DevicesWrites;
  revoking: DeviceView | null;
};

export function DevicesParts({
  words,
  clock,
  writes,
  revoking,
}: DevicesPartsProps) {
  const revoke = () => {
    if (!revoking) return;
    void writes.revoke(revoking.device, revoking.owner, revoking.model);
  };
  return (
    <>
      <DevicesCodePart
        words={words.code}
        issued={writes.issued}
        clock={clock}
        onClose={writes.closeCode}
      />
      <DevicesRevokePart
        words={words.revokeDialog}
        view={revoking}
        onConfirm={revoke}
        onClose={() => revoking && writes.closeRevoke(revoking.id)}
      />
    </>
  );
}
// The parts J16 opens (B69): the one-time code dialog and O13, each loaded as it opens.
