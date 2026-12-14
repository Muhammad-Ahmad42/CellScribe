import { useRouter } from "expo-router";
import { useMemo } from "react";

export function useSessionNavigation(visitId: string) {
  const router = useRouter();
  return useMemo(() => {
    const base = `/visits/${visitId}`;
    return {
      back: () => router.back(),
      visit: () => router.navigate(base),
      radio: () => router.push(`${base}/radio`),
      tests: (pointId?: string) =>
        router.push(
          pointId ? `${base}/tests?point=${pointId}` : `${base}/tests`,
        ),
      result: (sessionId: string) =>
        router.push(`${base}/sessions/${sessionId}`),
      sync: () => router.navigate("/sync"),
    };
  }, [router, visitId]);
}
// Where K4 to K6 lead: back, the visit, the radio view, the tests (optionally at a point), a session's results and the sync queue.
