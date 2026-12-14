import { Text } from "react-native";
import { useTranslations } from "use-intl";

import { Card } from "@/components/card";
import { Reading } from "@/components/reading";
import { Skeleton } from "@/components/skeleton";

import { useSessionFormat } from "../hooks/use-session-format";
import type { CardState } from "../lib/run-view";
import type { RunningTest } from "../store/test-run-store";
import { TestProgress } from "./test-progress";

type CurrentTestCardProps = {
  card: CardState;
  running: RunningTest | null;
  cycle: number | null;
  pointNumber: number;
  points: number;
};

const LINE = "text-body-mobile text-text";
const STRONG = "text-section-heading text-text";

export function CurrentTestCard({
  card,
  running,
  cycle,
  pointNumber,
  points,
}: CurrentTestCardProps) {
  const t = useTranslations("session.tests");
  const format = useSessionFormat();
  const far = (metres: number) => {
    const d = format.distance(metres);
    return `${d.value} ${d.unit}`;
  };
  if (card.kind === "running" && running) {
    const test = t(`names.${running.kind}`);
    const value = format.figure(running.kind, running.live_value);
    return (
      <Card>
        <Text className={STRONG}>
          {cycle
            ? t("routeRunning", { n: cycle, test })
            : t("running", { test })}
        </Text>
        <Reading
          label={test}
          value={value}
          unit={format.unit(running.kind)}
          missingLabel={"—"}
        />
        <TestProgress
          kind={running.kind}
          elapsed={running.elapsed_s}
          duration={running.duration_s}
        />
        {cycle ? null : (
          <Text className="text-secondary text-text-muted">
            {t("position", {
              i: running.index,
              n: running.total,
              k: pointNumber,
              m: points,
            })}
          </Text>
        )}
      </Card>
    );
  }
  return (
    <Card>
      {card.kind === "starting" ? <Skeleton shape="h-6 w-1/2" /> : null}
      {card.kind === "starting" || card.kind === "idle" ? (
        <Text className={LINE}>{t("starting")}</Text>
      ) : null}
      {card.kind === "saved" ? (
        <Text className={LINE}>{t("savedLine")}</Text>
      ) : null}
      {card.kind === "routeReady" ? (
        <Text className={LINE}>{t("routeReady")}</Text>
      ) : null}
      {card.kind === "noPoints" ? (
        <Text className={LINE}>{t("noPoints")}</Text>
      ) : null}
      {card.kind === "allDone" ? (
        <Text className={LINE}>{t("allDone", { m: card.m })}</Text>
      ) : null}
      {card.kind === "pointDone" ? (
        <Text className={LINE}>
          {t("pointDone", {
            k: card.k,
            next: card.next,
            distance: far(card.distance_m),
          })}
        </Text>
      ) : null}
      {card.kind === "ready" ? (
        <Text className={STRONG}>{t("pointOf", { k: card.k, m: card.m })}</Text>
      ) : null}
      {card.kind === "ready" ? (
        <Text className={LINE}>
          {t("readyLine", { distance: far(card.distance_m) })}
        </Text>
      ) : null}
      {card.kind === "halted" ? (
        <Text className={STRONG}>{t("pointOf", { k: card.k, m: points })}</Text>
      ) : null}
      {card.kind === "halted" && card.lost && card.signalBack ? (
        <Text className={LINE}>{t("signalBack")}</Text>
      ) : null}
    </Card>
  );
}
// K5's current test card: the running test with its live value and progress, or the line for starting, ready, a point done or all done.
