import { useLocalSearchParams } from "expo-router";

import { TestResultView } from "@/features/session/components/test-result-view";

export default function TestResultRoute() {
  const { visitId, sessionId } = useLocalSearchParams<{ visitId: string; sessionId: string }>();
  return <TestResultView visitId={visitId} sessionId={sessionId} />;
}
// Route /(app)/visits/[visitId]/sessions/[sessionId]: K6 Test result.
