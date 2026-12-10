import * as z from "@/lib/zod";

const text = z.string().check(z.minLength(1));

function group<K extends string>(keys: readonly K[]) {
  const shape = Object.fromEntries(keys.map((key) => [key, text]));
  return z.object(shape as Record<K, typeof text>);
}

const reportsSchema = z.object({
  latest: group([
    "title",
    "next",
    "today",
    "tomorrow",
    "dated",
    "noSchedule",
    "sent",
    "sentNoList",
    "preview",
    "error",
    "emptyTitle",
    "emptyLine",
    "emptyAction",
  ]),
  card: group([
    "title",
    "sentPill",
    "notSentPill",
    "notSentYet",
    "waitingPill",
    "to",
    "issues",
    "approved",
    "pending",
    "open",
    "none",
    "error",
  ]),
  status: group([
    "building",
    "buildingLine",
    "held",
    "failed",
    "failedShort",
    "dataChanged",
  ]),
  download: group([
    "excel",
    "pdf",
    "excelName",
    "pdfName",
    "excelDone",
    "pdfDone",
    "excelFailed",
    "pdfFailed",
  ]),
  export: group([
    "title",
    "close",
    "cancel",
    "format",
    "excel",
    "pdf",
    "look",
    "light",
    "dark",
    "downloadPdf",
    "downloadExcel",
    "buttonName",
    "preparingPdf",
    "preparingExcel",
    "failedPdf",
    "failedExcel",
    "tooLarge",
    "notFound",
    "forbidden",
    "rateLimited",
    "openFailed",
  ]),
});

export type ReportsWords = z.infer<typeof reportsSchema>;

export function reportsWords(raw: unknown): ReportsWords {
  return reportsSchema.parse(raw);
}
// The reports words of D1 and E6 (D1 §8, E6 §8), read once on the server from the reports namespace and checked by Zod.
