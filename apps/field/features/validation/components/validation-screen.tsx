import { useRouter } from "expo-router";
import { CircleAlert, Link2Off } from "lucide-react-native";
import { useEffect } from "react";
import { useTranslations } from "use-intl";

import { EmptyState } from "@/components/empty-state";
import { Screen } from "@/components/screen";

import {
  useLoadValidation,
  useValidationData,
  useValidationStatus,
} from "../hooks/use-validation";
import { ChangeValidationView } from "./change-validation-view";
import { ValidationSkeleton } from "./validation-skeleton";

export function ValidationScreen({ visitId }: { visitId: string }) {
  const t = useTranslations("validation");
  const tc = useTranslations("common");
  const router = useRouter();
  const status = useValidationStatus();
  const data = useValidationData();
  const load = useLoadValidation();
  useEffect(() => {
    void load(visitId);
  }, [load, visitId]);
  const retry = () => void load(visitId);
  if (status === "error") {
    const again = { label: tc("tryAgain"), onPress: retry };
    return (
      <Screen>
        <EmptyState
          icon={CircleAlert}
          title={t("states.errorTitle")}
          body={t("states.errorBody")}
          action={again}
        />
      </Screen>
    );
  }
  if (!data || status !== "ready") {
    return (
      <Screen>
        <ValidationSkeleton />
      </Screen>
    );
  }
  if (!data.change) {
    const back = { label: t("actions.back"), onPress: () => router.back() };
    return (
      <Screen>
        <EmptyState
          icon={Link2Off}
          title={t("states.notLinkedTitle")}
          action={back}
        />
      </Screen>
    );
  }
  return (
    <Screen scroll={false}>
      <ChangeValidationView data={data} onRetry={retry} />
    </Screen>
  );
}
// K7's frame: reads the visit's validation, then shows loading, the unlinked visit, the error, or the screen itself.
