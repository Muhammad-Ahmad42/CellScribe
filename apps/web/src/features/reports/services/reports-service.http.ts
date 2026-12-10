import { appError } from "@/lib/errors";
import { displayName } from "@/lib/format";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import { reportCreatedSchema } from "../schemas/report-created-schema";
import { reportPageSchema, reportReadSchema } from "../schemas/report-schema";
import { reportSheetPageSchema } from "../schemas/report-sheet-schema";
import type { ReportsService } from "./reports-service";

const base = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}/reports`;

function broken(what: string): never {
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

const UNSAFE = /[\u0000-\u001f\u007f\\/]/g;

function fileName(disposition: unknown, format: string): string {
  const fallback = `report.${format}`;
  if (typeof disposition !== "string") return fallback;
  const sent = /filename="?([^";]+)"?/i.exec(disposition)?.[1] ?? "";
  const name = displayName(sent).replace(UNSAFE, "").trim();
  return name.toLowerCase().endsWith(`.${format}`) ? name : fallback;
}

export const reportsService: ReportsService = {
  async getLatestReport(workspaceId, options) {
    const response = await http.get<unknown>(base(workspaceId), {
      params: { limit: 1 },
      signal: options?.signal,
    });
    const parsed = reportPageSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("reports");
  },
  async listReports(workspaceId, filters, options) {
    const { kind, state, day, cursor, limit } = filters;
    const response = await http.get<unknown>(base(workspaceId), {
      params: { kind: kind?.join(","), state, day, cursor, limit },
      signal: options?.signal,
    });
    const parsed = reportPageSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("reports");
  },
  async getReport(workspaceId, reportId, options) {
    const response = await http.get<unknown>(
      `${base(workspaceId)}/${pathSegment(reportId)}`,
      { signal: options?.signal },
    );
    const parsed = reportReadSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("report");
  },
  async getSheet(workspaceId, reportId, sheetId, options) {
    const response = await http.get<unknown>(
      `${base(workspaceId)}/${pathSegment(reportId)}/sheets/${pathSegment(sheetId)}`,
      {
        params: { limit: options?.limit, cursor: options?.cursor },
        signal: options?.signal,
      },
    );
    const parsed = reportSheetPageSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("sheet");
  },
  async createReport(workspaceId, body, options) {
    const response = await http.post<unknown>(base(workspaceId), body, {
      headers: writeHeaders({ ...options, ifMatch: null }),
    });
    const parsed = reportCreatedSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("new report");
  },
  async downloadFile(workspaceId, reportId, format, options) {
    const theme = format === "pdf" ? options?.theme : undefined;
    const response = await http.get<Blob>(
      `${base(workspaceId)}/${pathSegment(reportId)}/file`,
      {
        params: { format, theme },
        responseType: "blob",
        signal: options?.signal,
      },
    );
    const disposition: unknown = response.headers["content-disposition"];
    return {
      name: fileName(disposition, format),
      blob: response.data,
    };
  },
};
// The live reports service: GET …/reports?limit=1, …/reports/{id} and …/reports/{id}/file?format=&theme= through lib/http, parsed with Zod.
