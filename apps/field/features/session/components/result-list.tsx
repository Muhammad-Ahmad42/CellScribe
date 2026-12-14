import { FileX } from "lucide-react-native";
import { FlatList, View } from "react-native";
import { useTranslations } from "use-intl";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

import type { SessionResult } from "../schemas/results";
import { MarkedPoints } from "./marked-points";
import { PointResultCard } from "./point-result-card";
import { ResultBanners } from "./result-banners";
import { SessionFixtureMenu } from "./session-fixture-menu";
import { SessionSummary } from "./session-summary";
import { SyncPill } from "./sync-pill";

type ResultListProps = {
  result: SessionResult;
  line: string;
  saved: boolean;
  canSave: boolean;
  onBack: () => void;
  onRunAgainAt: (pointId: string) => void;
  onOpenQueue: () => void;
};

export function ResultList({
  result,
  line,
  saved,
  canSave,
  onBack,
  onRunAgainAt,
  onOpenQueue,
}: ResultListProps) {
  const t = useTranslations("session");
  const ios = result.environment.platform === "ios";
  const header = (
    <View className="w-full gap-6 pb-6">
      <PageHeader
        title={t("result.title")}
        line={line}
        back={{ label: t("common.back"), onPress: onBack }}
      />
      <ResultBanners
        result={result}
        canSave={canSave}
        onOpenQueue={onOpenQueue}
      />
      <SessionSummary result={result} />
      {result.points.length === 0 ? (
        <EmptyState
          icon={FileX}
          title={t("result.noResultsTitle")}
          body={t("result.noResultsBody")}
        />
      ) : null}
    </View>
  );
  const footer = (
    <View className="w-full gap-6 pt-2">
      <MarkedPoints marked={result.marked} />
      {saved && result.sync ? <SyncPill state={result.sync.state} /> : null}
      <SessionFixtureMenu />
    </View>
  );
  return (
    <FlatList
      data={result.points}
      keyExtractor={(point) => point.id}
      renderItem={({ item }) => (
        <PointResultCard
          point={item}
          ios={ios}
          canRunAgain={canSave && !saved}
          onRunAgain={() => onRunAgainAt(item.id)}
        />
      )}
      ListHeaderComponent={header}
      ListFooterComponent={footer}
      contentContainerClassName="px-4 pb-6 pt-8"
    />
  );
}
// K6's scrolling body as one FlatList (06c §8.1): header, banner and summary above one card per point; marked points and sync below.
