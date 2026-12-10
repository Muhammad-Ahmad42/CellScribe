"use client";

import { useMemo } from "react";

import { MapPanel } from "@/components/data-viz/map-panel";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { circleAlertGlyph } from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";

import { sceneOf } from "../lib/session-scene";
import { mapLabels } from "../lib/session-text";
import type { SessionWords } from "../lib/session-words";
import type {
  FieldSession,
  SessionTrack,
} from "../schemas/field-session-schema";

type SessionMapViewProps = {
  session: FieldSession;
  track: SessionTrack | null;
  routeFailed: boolean;
  words: SessionWords;
  selectedId: string | null;
  onPick: (id: string) => void;
  onRetryRoute: () => void;
  onFailure: (kind: "tiles" | "webgl" | "chunk") => void;
};

export function SessionMapView(props: SessionMapViewProps) {
  const { session, track, routeFailed, words, selectedId, onPick } = props;
  const pointWord = words.places.point;
  const scene = useMemo(
    () => sceneOf(session, track, (n) => fillTemplate(pointWord, { n })),
    [session, track, pointWord],
  );
  const labels = useMemo(() => mapLabels(session, words), [session, words]);
  const attribution = useMemo(
    () => ({ text: words.map.attribution, href: words.map.attributionHref }),
    [words.map.attribution, words.map.attributionHref],
  );
  return (
    <>
      {routeFailed ? (
        <div className="px-4 pb-3">
          <Banner tone="critical" compact icon={circleAlertGlyph} role="alert">
            <span className="flex flex-wrap items-center gap-2">
              {words.map.routeFailed}
              <Button kind="tertiary" size="sm" onClick={props.onRetryRoute}>
                {words.map.retry}
              </Button>
            </span>
          </Banner>
        </div>
      ) : null}
      <MapPanel
        form="session"
        scene={scene}
        selectedId={selectedId}
        onSelect={onPick}
        labels={labels}
        attribution={attribution}
        onFailure={props.onFailure}
        className="aspect-4/3 max-tablet:aspect-square"
      />
    </>
  );
}
// The map of a session (K14 §4): MapPanel in its session form over a memoised scene, with the route's own failure above it.
