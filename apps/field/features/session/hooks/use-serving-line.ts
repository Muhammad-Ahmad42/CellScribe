import { useTranslations } from "use-intl";

import type { RadioReading } from "../schemas/radio";

export function useServingLine(
  reading: RadioReading | null,
): string | undefined {
  const t = useTranslations("session");
  if (!reading) return undefined;
  const serving = reading.serving;
  if (!serving) return t("radio.servingNone");
  const mode = t(`common.modes.${reading.mode}`);
  if (serving.name) return t("radio.serving", { cell: serving.name, mode });
  return t("radio.servingPci", { pci: serving.pci, band: serving.band, mode });
}
// The serving line of K4 and K5's header: "Serving: NR_0412_2 · SA", "Serving: PCI 112 · B3 · NSA" or "Serving: none".
