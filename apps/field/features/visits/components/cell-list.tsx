import { Platform, Text } from "react-native";
import { useTranslations } from "use-intl";

import { Card } from "@/components/card";

import type { VisitCell } from "../schemas/visit";
import { CellRow } from "./cell-row";

type CellListProps = { cells: VisitCell[] };

export function CellList({ cells }: CellListProps) {
  const t = useTranslations("visits");
  return (
    <Card title={t("cells.title")} flush>
      {cells.map((cell) => (
        <CellRow key={cell.id} cell={cell} />
      ))}
      {Platform.OS === "ios" ? (
        <Text className="px-4 pb-2 text-secondary text-text-muted">
          {t("visit.iosRadio")}
        </Text>
      ) : null}
    </Card>
  );
}
// K3's cells card: each cell's name, sector and band, its open issue with a severity pill and line, and the iOS radio note.
