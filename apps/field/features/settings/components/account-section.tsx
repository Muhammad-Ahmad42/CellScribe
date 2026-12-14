import { Text } from "react-native";
import { useTranslations } from "use-intl";

import { Card } from "@/components/card";
import { ListRow } from "@/components/list-row";
import { Skeleton } from "@/components/skeleton";
import { useDeviceSession } from "@/lib/session/hooks";

import { useDetailsStatus } from "../hooks/use-settings";
import { AccountStatus } from "./account-status";

const ROLES = ["field_engineer"] as const;
type Role = (typeof ROLES)[number];

function isKnownRole(role: string): role is Role {
  return (ROLES as readonly string[]).includes(role);
}

export function AccountSection() {
  const t = useTranslations("settings.account");
  const session = useDeviceSession();
  const loading = useDetailsStatus() === "loading";
  const role = session?.person.role ?? "";
  return (
    <Card title={t("title")} flush>
      <AccountStatus />
      {loading || !session ? (
        <>
          <Skeleton row />
          <Skeleton row />
          <Skeleton row />
        </>
      ) : (
        <>
          <ListRow title={t("name")} value={session.person.name} />
          <ListRow title={t("workspace")} value={session.workspace.name} />
          <ListRow
            title={t("role")}
            value={isKnownRole(role) ? t(`roles.${role}`) : role}
          />
        </>
      )}
      <Text className="px-4 pb-2 text-meta text-text-muted">
        {t("nameHelp")}
      </Text>
    </Card>
  );
}
// K9's Account section, read only: name, workspace and role, as skeletons until the first answer.
