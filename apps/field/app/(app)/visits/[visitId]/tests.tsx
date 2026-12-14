import { useLocalSearchParams } from "expo-router";

import { RunTestsView } from "@/features/session/components/run-tests-view";

export default function RunTestsRoute() {
  const { visitId, point } = useLocalSearchParams<{ visitId: string; point?: string }>();
  return <RunTestsView visitId={visitId} pointId={point ?? null} />;
}
// Route /(app)/visits/[visitId]/tests: K5 Run tests, with ?point= to select a point.
