import { useRouter } from "expo-router";
import { useState } from "react";

import type { VisitAction } from "../components/visit-action-bar";
import { untestedPoints } from "../lib/visit-rules";
import type { Visit } from "../schemas/visit";
import { useFinishVisit } from "./use-visit";

export function useVisitActions(visit: Visit | null) {
  const router = useRouter();
  const finish = useFinishVisit();
  const [asking, setAsking] = useState(false);
  const base = visit ? `/visits/${visit.id}` : "";
  const finishNow = async () => {
    setAsking(false);
    if (await finish()) router.back();
  };
  const onAction = (action: VisitAction) => {
    if (action === "start") return router.push(`${base}/tests`);
    if (action === "validate") return router.push(`${base}/validation`);
    if (visit && untestedPoints(visit).length > 0) return setAsking(true);
    void finishNow();
  };
  return {
    asking,
    onAction,
    finishNow: () => void finishNow(),
    keepTesting: () => setAsking(false),
    back: () => router.back(),
    radio: () => router.push(`${base}/radio`),
    openSession: (sessionId: string) =>
      router.push(`${base}/sessions/${sessionId}`),
    openSync: () => router.navigate("/sync"),
  };
}
// K3's actions: open K5, K7, K4, K6 and K8, and finish the visit, asking first when a point has no results.
