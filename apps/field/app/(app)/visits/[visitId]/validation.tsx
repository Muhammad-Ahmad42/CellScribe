import { useLocalSearchParams } from "expo-router";

import { ValidationScreen } from "@/features/validation/components/validation-screen";

export default function ValidationRoute() {
  const { visitId } = useLocalSearchParams<{ visitId: string }>();
  return <ValidationScreen visitId={visitId} />;
}
// Route /(app)/visits/[visitId]/validation: K7 Change validation.
