"use client";

import { useState } from "react";

import { fillTemplate } from "@/lib/format";
import { useZoneClock } from "@/lib/reads";

import type { EnergyWords } from "../lib/energy-words";
import { useEnergyCandidates } from "./use-energy-candidates";
import { useEnergyQuery } from "./use-energy-query";
import { useEnergySend } from "./use-energy-send";

export function useEnergyScreen(workspaceId: string, words: EnergyWords) {
  const query = useEnergyQuery();
  const candidates = useEnergyCandidates(workspaceId, query.sort);
  const { zone } = useZoneClock(workspaceId);
  const [announcement, setAnnouncement] = useState("");
  const send = useEnergySend({
    workspaceId,
    words,
    onExists: candidates.refresh,
  });
  const rows = candidates.list?.rows ?? [];
  const chosen = rows.find((each) => each.id === query.candidate) ?? null;
  const choose = (id: string) => {
    const found = rows.find((each) => each.id === id);
    if (!found) return;
    const cellName = found.cell_name;
    setAnnouncement(fillTemplate(words.review.showing, { cellName }));
    query.choose(id);
  };
  return { query, candidates, zone, send, chosen, choose, announcement };
}

export type EnergyScreen = ReturnType<typeof useEnergyScreen>;
// D13's screen state (D13 §7, §12): the address, the candidates, the zone, the send, the reviewed one and its live line.
