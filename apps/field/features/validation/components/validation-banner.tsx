import type { ReactNode } from "react";
import { Text } from "react-native";
import { useTranslations } from "use-intl";

import { Banner } from "@/components/banner";

import { useValidationFormat } from "../hooks/use-validation-format";
import type { ValidationBanner as BannerKind } from "../lib/validation-view";
import type { Validation } from "../schemas/validation";

const bold = (chunks: ReactNode) => (
  <Text className="font-semibold">{chunks}</Text>
);

type ValidationBannerProps = { kind: BannerKind | null; data: Validation };

export function ValidationBanner({ kind, data }: ValidationBannerProps) {
  const t = useTranslations("validation.banners");
  const format = useValidationFormat();
  if (!kind) return null;
  const end = data.change ? format.dayTime(data.change.after_window_end) : "";
  const model = data.baseline?.phone.model ?? "";
  return (
    <Banner tone={kind === "anotherServer" ? "warning" : "info"}>
      {t.rich(kind, { b: bold, end, model })}
    </Banner>
  );
}
// K7's banner slot: one banner at a time, from offline down to a baseline taken on another phone.
