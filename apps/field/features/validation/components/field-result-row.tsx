import { useTranslations } from "use-intl";

import { ListRow } from "@/components/list-row";

import { useValidationFormat } from "../hooks/use-validation-format";
import type { FieldPoint } from "../schemas/validation";

export function FieldResultRow({ point }: { point: FieldPoint }) {
  const t = useTranslations("validation");
  const format = useValidationFormat();
  const figure = (value: number | null) =>
    value === null ? t("sheet.none") : format.figure(value, point.unit);
  const change =
    point.difference === null
      ? t("sheet.none")
      : format.change(point.difference, point.unit);
  return (
    <ListRow
      title={`${point.name} · ${t(`points.tests.${point.test}`)}`}
      value={t("sheet.fieldValue", {
        before: figure(point.before),
        after: figure(point.after),
        change,
      })}
    />
  );
}
// One field result in the verdict sheet: before, after and the change exactly as the API gave them.
