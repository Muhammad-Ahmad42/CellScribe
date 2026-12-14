import { useLocalSearchParams } from "expo-router";

import { VisitScreen } from "@/features/visits/components/visit-screen";

export default function VisitRoute() {
  const { visitId } = useLocalSearchParams<{ visitId: string }>();
  return <VisitScreen visitId={visitId} />;
}
// Route /(app)/visits/[visitId] (the folder index): K3 Visit.
