import type { IssueLabel } from "../schemas/question";

export interface IssueReadOptions {
  signal?: AbortSignal;
}

export interface IssuesService {
  getIssueLabel(
    workspaceId: string,
    issueId: string,
    options?: IssueReadOptions,
  ): Promise<IssueLabel>;
}
// D11's own issues service (P39): GET /issues/{id}, read only for the chip "About {cell} · {KPI} · {day}".
