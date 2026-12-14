import { CircleCheck } from "lucide-react-native";
import { useTranslations } from "use-intl";

import { EmptyState } from "@/components/empty-state";

export function SyncEmpty() {
  const t = useTranslations("sync.empty");
  return <EmptyState icon={CircleCheck} title={t("title")} body={t("body")} />;
}
// K8's empty state: nothing waits on the phone.
