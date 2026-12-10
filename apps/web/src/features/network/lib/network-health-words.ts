import * as z from "@/lib/zod";

const text = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, text]));
  return z.object(shape as Record<K, typeof text>);
}

const plural = group(["one", "other"]);
const stateCopy = group(["title", "line", "action"]);

const wordsSchema = z.object({
  ...group(["title", "line", "lineNone", "openForecast", "needsRole"]).shape,
  ...group(["groupLabel", "allGroups", "everyGroup", "viewLabel"]).shape,
  ...group(["viewSaid", "groupsSaid", "groupsError", "retry", "and"]).shape,
  ...group(["dash", "critical", "criticalDay", "belowOf", "worst"]).shape,
  views: group(["heatmap", "table", "map"]),
  groupSaid: plural,
  levels: group(["normal", "slight", "below", "far"]),
  gaps: group(["no_data", "outage", "no_normal_yet"]),
  rowSaid: z.object({
    ...group(["level", "critical", "gap", "allNormal", "allGap", "line"]).shape,
    otherNormal: plural,
  }),
  heatmap: z.object({
    ...group(["groupsTitle", "groupsLine", "cellsTitle", "cellsLine"]).shape,
    ...group(["showAll", "pickGroup", "openCell"]).shape,
    legend: group(["normal", "far", "critical", "missing"]),
    foot: z.object({
      ...group(["showing", "showingGroups", "more", "moreFailed", "retry"])
        .shape,
      moreSaid: plural,
    }),
  }),
  table: group(["captionGroups", "captionCells", "groupHead", "cellHead"]),
  map: z.object({
    ...group(["title", "states", "attribution", "sectorSaid"]).shape,
    legend: group(["critical", "major", "minor", "normal", "no_data"]),
    labels: group([
      "map",
      "zoomIn",
      "zoomOut",
      "panNorth",
      "panSouth",
      "panWest",
      "panEast",
      "fit",
      "start",
      "end",
      "gesture",
      "tilesFailed",
      "noWebgl",
      "unavailable",
      "retry",
    ]),
  }),
  sites: z.object({
    ...group(["title", "noCoordinates", "disclose", "previewIssue"]).shape,
    ...group(["previewLabel", "previewNeeds"]).shape,
    count: plural,
    cells: plural,
    siteSaid: plural,
    banner: z.object({ lead: plural, body: text, action: text }),
    foot: group(["showing", "more", "moreFailed", "retry"]),
  }),
  states: z.object({
    empty: stateCopy,
    noGroups: stateCopy,
    noMatch: stateCopy,
    groupGone: stateCopy,
    error: group(["heatmap", "sites"]),
  }),
  banners: z.object({
    stale: group(["lead", "body", "action"]),
    partial: group(["lead", "body", "action"]),
    needs: text,
  }),
});

export type NetworkHealthWords = z.infer<typeof wordsSchema>;

const treeSchema = z.object({
  network: z.object({ "network-health": wordsSchema }),
});

export function networkHealthWords(messages: unknown): NetworkHealthWords {
  return treeSchema.parse(messages).network["network-health"];
}
// D6's words (D6 §8) from the network.network-health namespace, read on the server and checked by Zod.
