"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { EmptyState } from "@/components/feedback/empty-state";

import type {
  useSessionRoute,
  useSessionSamples,
} from "../hooks/use-field-session";
import { pointRow } from "../lib/session-rows";
import type { SessionWords } from "../lib/session-words";
import type { FieldSession } from "../schemas/field-session-schema";
import { SessionMapView } from "./session-map-view";
import { SessionPlaceCards } from "./session-place-cards";
import { SessionPlacesTable } from "./session-places-table";
import { SessionSamplesView } from "./session-samples-view";

export type SessionMapBodyProps = {
  session: FieldSession;
  zone: string;
  words: SessionWords;
  access: AccessWords;
  table: boolean;
  selectedId: string | null;
  onPick: (id: string) => void;
  onTable: (table: boolean) => void;
  route: ReturnType<typeof useSessionRoute>;
  samples: ReturnType<typeof useSessionSamples>;
};

export function SessionMapBody(props: SessionMapBodyProps) {
  const { session, zone, words, access, table, selectedId, onPick } = props;
  const { upload } = session;
  const nothing =
    upload.state === "receiving" &&
    upload.samples_received === 0 &&
    upload.results_received === 0;
  if (nothing) {
    return (
      <div className="p-4 pt-0">
        <EmptyState
          title={words.map.nothingTitle}
          description={words.map.nothingLine}
        />
      </div>
    );
  }
  if (table && session.route) {
    const shared = { zone, words, access, selectedId, onPick };
    return <SessionSamplesView read={props.samples} {...shared} />;
  }
  if (table) {
    const rows = session.points.map((point) => pointRow(point, zone, words));
    const shared = { rows, route: false, words, selectedId, onPick };
    return (
      <>
        <SessionPlacesTable {...shared} />
        <SessionPlaceCards {...shared} />
      </>
    );
  }
  const { resource } = props.route;
  return (
    <SessionMapView
      {...{ session, words, selectedId, onPick }}
      track={resource.data ?? null}
      routeFailed={resource.status === "error"}
      onRetryRoute={props.route.retry}
      onFailure={(kind) => {
        if (kind !== "tiles") props.onTable(true);
      }}
    />
  );
}
// The body of K14's map card: the empty state, a route's readings, the points' table, or the map, by what has arrived and the view.
