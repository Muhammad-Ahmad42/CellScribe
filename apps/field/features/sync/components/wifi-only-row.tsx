import { useTranslations } from "use-intl";

import { Card } from "@/components/card";
import { Switch } from "@/components/switch";

type WifiOnlyRowProps = {
  value: boolean;
  onChange: (value: boolean) => void;
};

export function WifiOnlyRow({ value, onChange }: WifiOnlyRowProps) {
  const t = useTranslations("sync.settings");
  return (
    <Card title={t("heading")}>
      <Switch
        label={t("wifiOnly")}
        help={t("wifiHelp")}
        value={value}
        onChange={onChange}
      />
    </Card>
  );
}
// The "Upload on Wi-Fi only" setting on K8, the same value K9 shows, as the kit Switch with its help under the label.
