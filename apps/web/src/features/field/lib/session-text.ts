import type { MapLabels } from "@/components/data-viz/map-panel";
import {
  displayName,
  fillTemplate,
  formatClock,
  formatInstantDayWithYear,
  formatShortDay,
  pluralTemplate,
} from "@/lib/format";

import type { FieldSession } from "../schemas/field-session-schema";
import { kilometres } from "./session-figures";
import type { SessionWords } from "./session-words";

export function whereText(session: FieldSession, words: SessionWords): string {
  if (session.route) {
    const km = kilometres(session.route.distance_m);
    return fillTemplate(words.whereRoute, { km });
  }
  return pluralTemplate(words.wherePoints, session.points.length);
}

export function titleText(session: FieldSession, words: SessionWords): string {
  const { code } = session.visit.site;
  const plan = displayName(session.test_plan.name);
  return fillTemplate(words.title, { code, plan });
}

export function crumbText(session: FieldSession, words: SessionWords): string {
  const day = formatShortDay(session.visit.day);
  return fillTemplate(words.crumbSession, {
    code: session.visit.site.code,
    day,
  });
}

export function metaText(
  session: FieldSession,
  zone: string,
  words: SessionWords,
): string {
  const { started_at: from, ended_at: to } = session;
  const values = {
    day: formatInstantDayWithYear(from, zone),
    from: formatClock(from, zone),
    to: to ? formatClock(to, zone) : "",
    zone,
    name: displayName(session.recorded_by.name),
    where: whereText(session, words),
  };
  return fillTemplate(to ? words.metaClosed : words.metaOpen, values);
}

export function routeMist(session: FieldSession, words: SessionWords): string {
  const route = session.route;
  if (!route) return pluralTemplate(words.map.points, session.points.length);
  return fillTemplate(words.map.route, {
    km: kilometres(route.distance_m),
    samples: pluralTemplate(words.map.samples, route.sample_count),
  });
}

export function mapLabels(
  session: FieldSession,
  words: SessionWords,
): MapLabels {
  const { labels } = words.map;
  const code = session.visit.site.code;
  const map = session.route
    ? fillTemplate(labels.mapRoute, {
        code,
        km: kilometres(session.route.distance_m),
      })
    : pluralTemplate(labels.mapPoints, session.points.length, { code });
  return { ...labels, map };
}

export function arrivingBody(
  session: FieldSession,
  zone: string,
  words: SessionWords,
): string {
  const { upload } = session;
  if (!upload.last_received_at) return words.arriving.bodyNone;
  return fillTemplate(words.arriving.body, {
    samples: pluralTemplate(words.arriving.samples, upload.samples_received),
    results: pluralTemplate(words.arriving.results, upload.results_received),
    time: formatClock(upload.last_received_at, zone),
  });
}
// K14's lines (K14 §8): the title, crumbs and meta, the map's labels and Mist, and the arriving banner's body, in the workspace's zone.
