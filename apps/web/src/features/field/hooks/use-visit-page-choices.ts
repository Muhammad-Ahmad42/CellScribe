"use client";

import { useState } from "react";

import { useTestPoints, useVisitFormChoices } from "./use-visit-choices";

export function useVisitChoices(workspaceId: string, changeId: string | null) {
  const [cells, setCells] = useState<number[]>([]);
  const { changes } = useVisitFormChoices(workspaceId, Boolean(changeId));
  const points = useTestPoints(workspaceId, changeId, cells);
  const list = changes.resource.data?.data ?? null;
  const change = list?.find(({ id }) => id === changeId) ?? null;
  const missing = list !== null && !change;
  const refused = points.resource.error?.status === 404;
  const closed = Boolean(changeId) && (missing || refused);
  return { cells, setCells, change, points, closed };
}
// K13's change on the address (K13 §4, §8): the change picked from those waiting, its points near the cells, and whether it is closed.
