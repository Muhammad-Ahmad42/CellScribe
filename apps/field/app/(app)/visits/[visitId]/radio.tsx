import { useLocalSearchParams } from "expo-router";

import { RadioView } from "@/features/session/components/radio-view";

export default function RadioRoute() {
  const { visitId } = useLocalSearchParams<{ visitId: string }>();
  return <RadioView visitId={visitId} />;
}
// Route /(app)/visits/[visitId]/radio: K4 Radio view.
