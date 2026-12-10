import {
  circleXGlyph,
  type Glyph,
  infoGlyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";
import {
  fillTemplate,
  formatClock,
  formatInstantDay,
  type ZoneClock,
} from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import type { LoadHealth } from "../schemas/load-health-schema";
import { isBelowThreshold } from "./load-health-view";
import type { LoadHealthWords } from "./load-health-words";

export type BannerView = {
  key: string;
  tone: "warning" | "critical" | "info";
  icon: Glyph;
  lead: string;
  body: string;
  alert: boolean;
  action: { label: string; href: string } | null;
};

export type BannerAccess = { mayMap: boolean; mayRead: boolean };

type Context = {
  workspaceId: string;
  load: LoadHealth;
  clock: ZoneClock;
  words: LoadHealthWords["banners"];
  access: BannerAccess;
};

const base = { alert: false, action: null };

function partial({ load, words }: Context): BannerView[] {
  const mark = load.partial;
  if (!mark) return [];
  const values = { received: mark.files_loaded, expected: mark.files_expected };
  return [
    {
      ...base,
      key: "partial",
      tone: "warning",
      icon: triangleAlertGlyph,
      lead: fillTemplate(words.partialLead, values),
      body: words.partialBody,
    },
  ];
}

function below({ load, words }: Context): BannerView[] {
  if (!isBelowThreshold(load)) return [];
  const values = {
    score: load.health_score ?? 0,
    threshold: load.health_threshold ?? 0,
  };
  return [
    {
      ...base,
      key: "below",
      tone: "warning",
      icon: triangleAlertGlyph,
      lead: words.belowLead,
      body: fillTemplate(words.belowBody, values),
    },
  ];
}

function checking({ load, words }: Context): BannerView[] {
  if (load.state !== "checking") return [];
  const { checkingLead: lead, checkingBody: body } = words;
  return [
    { ...base, key: "checking", tone: "info", icon: infoGlyph, lead, body },
  ];
}

function failed({ workspaceId, load, words, access }: Context): BannerView[] {
  if (load.state !== "failed") return [];
  const bad = load.files.find((file) => file.state === "failed");
  const rows = bad?.rows_rejected;
  const href = hrefFor("settings.fileFormats", { workspaceId });
  return [
    {
      key: "failed",
      tone: "critical",
      icon: circleXGlyph,
      alert: true,
      lead: fillTemplate(words.failedLead, { file: bad?.file_name ?? "" }),
      body: rows
        ? fillTemplate(words.failedBody, { count: rows })
        : words.failedPlain,
      action: access.mayMap ? { label: words.openMapping, href } : null,
    },
  ];
}

function superseded(context: Context): BannerView[] {
  const { workspaceId, load, clock, words, access } = context;
  if (load.state !== "superseded") return [];
  const file = load.files.find((each) => each.replaced_at);
  const at = file?.replaced_at ?? new Date(clock.now).toISOString();
  const { superseded_by: loadId } = load;
  const href = loadId
    ? hrefFor("analyses.dataHealth", { workspaceId, loadId })
    : null;
  const values = {
    file: file?.replaced_by_name ?? "",
    date: formatInstantDay(at, clock.zone),
    time: formatClock(at, clock.zone),
  };
  return [
    {
      ...base,
      key: "superseded",
      tone: "info",
      icon: infoGlyph,
      lead: words.supersededLead,
      body: fillTemplate(words.supersededBody, values),
      action:
        href && access.mayRead ? { label: words.openCurrent, href } : null,
    },
  ];
}

export function bannersOf(context: Context): BannerView[] {
  return [
    ...partial(context),
    ...below(context),
    ...checking(context),
    ...failed(context),
    ...superseded(context),
  ];
}
// E4's banners as data (E4 §8): partial strip, below threshold, checking, failed, replaced, each with its words and its action by role.
