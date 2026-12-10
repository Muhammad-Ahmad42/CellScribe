import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";

import { pointResults, routeResults } from "../lib/session-rows";
import type { SessionWords } from "../lib/session-words";
import type { FieldSession } from "../schemas/field-session-schema";
import { SessionPointResults } from "./session-point-results";
import { SessionRouteResults } from "./session-route-results";

type SessionResultsCardProps = {
  session: FieldSession;
  zone: string;
  words: SessionWords;
  selectedId: string | null;
  onPick: (id: string) => void;
};

export function SessionResultsCard(props: SessionResultsCardProps) {
  const { session, zone, words, selectedId, onPick } = props;
  const quiet = session.results.length === 0;
  return (
    <Card asChild padding="none" className="flex flex-col overflow-hidden">
      <section aria-labelledby="session-results-title">
        <CardHead
          className="flex-wrap px-card-inline py-card-block"
          title={<span id="session-results-title">{words.results.title}</span>}
        >
          <span className="ms-2 me-auto text-meta text-text-muted">
            {words.results.mist}
          </span>
        </CardHead>
        {quiet ? (
          <p className="px-card-inline pb-card-block text-secondary text-text-muted">
            {words.results.empty}
          </p>
        ) : session.route ? (
          <SessionRouteResults
            rows={routeResults(session, zone, words)}
            words={words}
          />
        ) : (
          <SessionPointResults
            rows={pointResults(session, zone, words)}
            {...{ words, selectedId, onPick }}
          />
        )}
      </section>
    </Card>
  );
}
// K14's results card (K14 §4): the workspace's speed-test results by point, or by test along a route.
