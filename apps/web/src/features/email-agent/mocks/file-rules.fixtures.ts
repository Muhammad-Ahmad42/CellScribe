import type { FileRules } from "../schemas/file-rules-schema";

const defaults: FileRules = {
  rules: [
    {
      media_type:
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      label: "Excel workbook",
      extension: ".xlsx",
      allowed: true,
      max_bytes: 25000000,
    },
    {
      media_type: "text/csv",
      label: "CSV file",
      extension: ".csv",
      allowed: true,
      max_bytes: 25000000,
    },
    {
      media_type: "application/zip",
      label: "Zip archive",
      extension: ".zip",
      allowed: true,
      max_bytes: 25000000,
    },
  ],
  archive_limits: { max_depth: 2, max_files: 50, max_ratio: 100 },
  version: 2,
  allowed_actions: ["edit"],
  withheld_actions: [],
};

export const fileRulesFixtures = { defaults };
// Mock only: the gate's attachment rules (J10 §6): XLSX, CSV and ZIP allowed at 25 MB, archives 2 deep, 50 files, 100 times.
