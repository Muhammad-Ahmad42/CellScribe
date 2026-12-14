import { useRouter } from "expo-router";
import { useState } from "react";

import type { ValidationAction } from "../lib/validation-view";
import type { ValidationRun } from "../schemas/validation";

export function useValidationActions(visitId: string) {
  const router = useRouter();
  const [sheetOpen, setSheetOpen] = useState(false);
  const back = () => router.back();
  const onAction = (action: ValidationAction) => {
    if (action === "view") return setSheetOpen(true);
    if (action === "back") return back();
    router.push(`/visits/${visitId}/tests`);
  };
  const openRun = (run: ValidationRun) =>
    router.push(
      run.state === "recording"
        ? `/visits/${visitId}/tests`
        : `/visits/${visitId}/sessions/${run.session_id}`,
    );
  return {
    back,
    onAction,
    openRun,
    sheetOpen,
    closeSheet: () => setSheetOpen(false),
  };
}
// K7's navigation: K5 to run the validation, K6 or K5 for your run, back to K3, and the verdict sheet's open state.
