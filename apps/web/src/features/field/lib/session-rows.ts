import { fillTemplate, formatClock } from "@/lib/format";

import type {
  FieldSession,
  SessionPoint,
  SessionReading,
  SessionResult,
  SessionSample,
  SessionTest,
} from "../schemas/field-session-schema";
import { degrees, figure } from "./session-figures";
import type { SessionWords } from "./session-words";

export type Shown = { text: string | null; reason: string | null };

export type ReadingCells = Record<"serving" | "rsrp" | "rsrq" | "sinr", Shown>;

const has = (text: string): Shown => ({ text, reason: null });
const missing = (reason: string): Shown => ({ text: null, reason });

function measured(value: number | null, unit: string, words: SessionWords) {
  return value === null
    ? missing(words.reasons.notReported)
    : has(figure(value, unit));
}

export function placeOf(
  lat: number | null,
  lon: number | null,
  words: SessionWords,
): Shown {
  if (lat === null || lon === null) return missing(words.reasons.noFix);
  return has(`${degrees(lat)}, ${degrees(lon)}`);
}

function servingText(reading: SessionReading, words: SessionWords): Shown {
  const cell = reading.cell?.name ?? words.dash;
  const text = fillTemplate(words.places.serving, {
    cell,
    pci: reading.pci ?? words.dash,
    band: reading.band ?? words.dash,
  });
  return has(reading.pci === null && !reading.cell ? words.dash : text);
}

export function readingCells(
  reading: SessionReading | null,
  words: SessionWords,
): ReadingCells {
  if (!reading) {
    const none = missing(words.reasons.notUploaded);
    return { serving: none, rsrp: none, rsrq: none, sinr: none };
  }
  return {
    serving: servingText(reading, words),
    rsrp: measured(reading.rsrp_dbm, "dBm", words),
    rsrq: measured(reading.rsrq_db, "dB", words),
    sinr: measured(reading.sinr_db, "dB", words),
  };
}

export type PlaceRow = ReadingCells & {
  id: string;
  number: number | null;
  time: string;
  place: Shown;
  accuracy: Shown;
};

export function pointRow(
  point: SessionPoint,
  zone: string,
  words: SessionWords,
): PlaceRow {
  const accuracy =
    point.accuracy_m === null
      ? missing(words.reasons.noFix)
      : has(fillTemplate(words.places.accuracy, { metres: point.accuracy_m }));
  return {
    id: point.id,
    number: point.number,
    time: formatClock(point.at, zone),
    place: placeOf(point.lat, point.lon, words),
    accuracy,
    ...readingCells(point.serving, words),
  };
}

export function sampleRow(
  sample: SessionSample,
  zone: string,
  words: SessionWords,
): PlaceRow {
  return {
    id: sample.at,
    number: null,
    time: formatClock(sample.at, zone),
    place: placeOf(sample.lat, sample.lon, words),
    accuracy: missing(words.reasons.noFix),
    ...readingCells(sample.serving, words),
  };
}

export function resultShown(result: SessionResult, words: SessionWords): Shown {
  if (result.value !== null) return has(figure(result.value, result.unit));
  return missing(result.failure?.text ?? words.reasons.notUploaded);
}

export type PointResults = {
  id: string;
  number: number;
  time: string;
  tests: Record<SessionTest, Shown>;
  jitter: Shown;
  serving: string;
  rsrp: string;
};

const TESTS: readonly SessionTest[] = ["download", "upload", "latency", "web"];

export function pointResults(
  session: FieldSession,
  zone: string,
  words: SessionWords,
): PointResults[] {
  return session.points.map((point) => {
    const own = session.results.filter((each) => each.point_id === point.id);
    const find = (test: SessionTest) => own.find((each) => each.test === test);
    const tests = Object.fromEntries(
      TESTS.map((test) => {
        const found = find(test);
        return [
          test,
          found
            ? resultShown(found, words)
            : missing(words.reasons.notUploaded),
        ];
      }),
    ) as Record<SessionTest, Shown>;
    const latency = find("latency");
    const jitter =
      latency?.jitter_ms == null
        ? missing(latency?.failure?.text ?? words.reasons.notUploaded)
        : has(figure(latency.jitter_ms, "ms"));
    const cells = readingCells(point.serving, words);
    return {
      id: point.id,
      number: point.number,
      time: formatClock(point.at, zone),
      tests,
      jitter,
      serving: cells.serving.text ?? words.dash,
      rsrp: cells.rsrp.text ?? words.dash,
    };
  });
}

export type RouteResult = {
  id: string;
  test: string;
  time: string;
  place: Shown;
  result: Shown;
};

export function routeResults(
  session: FieldSession,
  zone: string,
  words: SessionWords,
): RouteResult[] {
  return session.results.map((result) => ({
    id: result.id,
    test: words.results.tests[result.test],
    time: formatClock(result.at, zone),
    place: placeOf(result.lat, result.lon, words),
    result: resultShown(result, words),
  }));
}
// K14's table rows from a session (K14 §8): each value as its text or a dash with its reason, in the workspace's zone.
