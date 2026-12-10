import * as z from "@/lib/zod";

const word = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, word]));
  return z.object(shape as Record<K, typeof word>);
}

export const sitesWordsSchema = z.object({
  ...group(["title", "line", "import", "manageReason", "loading", "errorTitle"])
    .shape,
  search: group([
    "label",
    "placeholder",
    "rat",
    "region",
    "cluster",
    "all",
    "cellsOne",
    "cellsOther",
    "sitesOne",
    "sitesOther",
    "matchOne",
    "matchOther",
  ]),
  rat: group(["NR", "LTE", "UMTS", "GSM"]),
  table: group([
    "caption",
    "cell",
    "site",
    "group",
    "azimuth",
    "neighbours",
    "actions",
    "correct",
    "correctName",
  ]),
  values: group([
    "dash",
    "noBand",
    "noPci",
    "noAzimuth",
    "noSite",
    "noCoordinates",
    "notInGroup",
    "notInFile",
    "noSector",
    "azimuth",
    "neighboursOne",
    "neighboursOther",
    "noNeighbours",
    "sector",
    "separator",
  ]),
  partial: group(["leadOne", "leadOther", "line"]),
  empty: group(["title", "line"]),
  noMatch: group(["title", "titleFilters", "line", "clear"]),
  more: group(["show", "failed", "retry"]),
  importPanel: group([
    "title",
    "prompt",
    "choose",
    "inputLabel",
    "rule",
    "chosen",
    "start",
    "cancel",
    "reading",
    "doneTitle",
    "summary",
    "skippedOne",
    "skippedOther",
    "row",
    "close",
    "wrongType",
    "tooLarge",
    "failed",
  ]),
  toasts: group([
    "imported",
    "importFailed",
    "saved",
    "saveFailed",
    "retry",
    "rateLimited",
    "editorFailed",
  ]),
  editor: group([
    "title",
    "close",
    "readOnly",
    "name",
    "technology",
    "siteCode",
    "latitude",
    "longitude",
    "band",
    "pci",
    "eci",
    "nci",
    "arfcn",
    "azimuth",
    "sector",
    "region",
    "cluster",
    "noGroup",
    "firstSeen",
    "lastSeen",
    "save",
    "cancel",
    "conflict",
    "reload",
  ]),
  rules: group(["siteCode", "latitude", "longitude", "azimuth", "whole"]),
  neighbours: group(["title", "loading", "errorTitle", "none"]),
});

export type SitesWords = z.infer<typeof sitesWordsSchema>;

const treeSchema = z.object({
  network: z.object({ "sites-and-cells": sitesWordsSchema }),
});

export function sitesWords(messages: unknown): SitesWords {
  return treeSchema.parse(messages).network["sites-and-cells"];
}
// J9's words (J9 §4, §7, §8) from the network.sites-and-cells namespace, read on the server and checked by Zod.
