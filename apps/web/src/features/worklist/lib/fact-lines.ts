import { fillTemplate, formatClock, formatInstantDay } from "@/lib/format";

import {
  calculationText,
  coverageText,
  formulaText,
  headlineText,
  normalText,
  periodText,
  scopeText,
} from "./fact-words";
import type { FigureSourceWords } from "./figure-source-words";
import type { Fact, FactLoad } from "./worklist-types";

export type FactLine = {
  id: string;
  term: string;
  value: string;
  mono?: boolean;
  name?: string;
  hint?: string;
};

type Own = FigureSourceWords;

const line = (id: string, term: string, value: string | null): FactLine[] =>
  value ? [{ id, term, value }] : [];

const stamp = (instant: string, zone: string, own: Own) =>
  fillTemplate(own.values.loaded, {
    day: formatInstantDay(instant, zone),
    time: formatClock(instant, zone),
  });

function alarmLines(fact: Fact, own: Own, zone: string): FactLine[] {
  const { name, site, raised_at: raised, cleared_at: cleared } = fact.alarm!;
  const day = formatInstantDay(raised, zone);
  const time = formatClock(raised, zone);
  const when = cleared
    ? fillTemplate(own.values.raisedCleared, {
        day,
        time,
        cleared: formatClock(cleared, zone),
      })
    : fillTemplate(own.values.raised, { day, time });
  const alarm = fillTemplate(own.values.alarmOn, { name, site });
  return [
    ...line("alarm", own.terms.alarm, alarm),
    ...line("raised", own.terms.raised, when),
  ];
}

function changeLines(fact: Fact, own: Own, zone: string): FactLine[] {
  const { title, registered_at: at } = fact.change!;
  return [
    ...line("change", own.terms.change, title),
    ...line("registered", own.terms.registered, stamp(at, zone, own)),
  ];
}

function baselineLines(fact: Fact, own: Own): FactLine[] {
  const [used = "", range = ""] = normalText(fact, own) ?? [];
  return [
    ...line("kpi", own.terms.kpi, formulaText(fact, own)),
    ...line("normal", own.terms.normal, used),
    ...line("range", own.terms.range, range),
    ...line("cell", own.terms.cell, scopeText(fact, own)),
  ];
}

function countLines(fact: Fact, own: Own, zone: string): FactLine[] {
  const counts = fillTemplate(own.values.counts, {
    episode: fact.scope.episode?.name ?? "",
    kpi: fact.kpi?.name ?? "",
  });
  return [
    ...line("counts", own.terms.counts, counts),
    ...line("where", own.terms.cellAndDay, periodText(fact, own, zone)),
  ];
}

function valueLines(fact: Fact, own: Own, zone: string): FactLine[] {
  const period = periodText(fact, own, zone);
  const scope = scopeText(fact, own);
  const aggregate = fact.kind === "aggregate";
  const hourly = fact.period.grain === "hour";
  const label = aggregate
    ? own.terms.cells
    : hourly
      ? own.terms.cellAndHour
      : own.terms.cellAndDay;
  const where = aggregate
    ? fillTemplate(own.values.cellsDays, { scope, period })
    : `${scope} · ${period}`;
  return [
    ...line("kpi", own.terms.kpi, formulaText(fact, own)),
    ...line("calc", own.terms.calculation, calculationText(fact)),
    ...line("where", label, where),
    ...line("cover", own.terms.coverage, coverageText(fact, own)),
  ];
}

function kindLines(fact: Fact, own: Own, zone: string): FactLine[] {
  const head = line("figure", own.terms.figure, headlineText(fact, own, zone));
  if (fact.alarm) return [...head, ...alarmLines(fact, own, zone)];
  if (fact.change) return [...head, ...changeLines(fact, own, zone)];
  if (fact.baseline) return [...head, ...baselineLines(fact, own)];
  if (fact.kind === "count") return [...head, ...countLines(fact, own, zone)];
  return [...head, ...valueLines(fact, own, zone)];
}

function fileLines(load: FactLoad | undefined, own: Own, zone: string) {
  if (!load) return [];
  const { file } = load;
  const hex = file.sha256;
  const arrived =
    file.via === "mailbox"
      ? fillTemplate(own.values.mailed, {
          mailbox: file.mailbox_name ?? "",
          id: file.message_id ?? "",
        })
      : fillTemplate(own.values.uploaded, {
          name: file.uploaded_by_name ?? "",
        });
  return [
    ...line("loaded", own.terms.loaded, stamp(load.loaded_at, zone, own)),
    {
      id: "hash",
      term: own.terms.fileHash,
      value: fillTemplate(own.values.sha, { hex }),
      mono: true,
      name: fillTemplate(own.values.hashName, { hex }),
    },
    { id: "arrived", term: own.terms.arrived, value: arrived },
  ];
}

function loadLines(fact: Fact, own: Own, zone: string): FactLine[] {
  const { loads, packet } = fact;
  const current =
    loads.find((load) => load.state === "current") ?? loads.at(-1);
  const sources = loads.map((load) => {
    const replaced = load.state === "superseded";
    return {
      id: `source-${load.id}`,
      term: own.terms.source,
      value: fillTemplate(
        replaced ? own.values.sourceReplaced : own.values.source,
        { file: load.file.name, load: load.id.slice(0, 8) },
      ),
    };
  });
  const sealed: FactLine[] = packet
    ? [
        {
          id: "packet",
          term: own.terms.packet,
          value: fillTemplate(own.values.sha, { hex: packet.sha256 }),
          mono: true,
          hint: own.values.packetNote,
        },
      ]
    : [];
  return [...sources, ...fileLines(current, own, zone), ...sealed];
}

export function factLines(fact: Fact, own: Own, zone: string): FactLine[] {
  return [...kindLines(fact, own, zone), ...loadLines(fact, own, zone)];
}
// O5's facts list (O5 §4.1): the rows of the fact's description by kind, then its loads, the file it came from and its facts packet.
