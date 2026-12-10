import { appError } from "@/lib/errors";
import { http, pathSegment } from "@/lib/http";

import { emailSchema } from "../schemas/email-schema";
import { emailSummarySchema } from "../schemas/email-summary-schema";
import { emailPageSchema } from "../schemas/emails-schema";
import type { EmailsService } from "./emails-service";

type Parser<T> = {
  safeParse(data: unknown): { success: true; data: T } | { success: false };
};

const base = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}/emails`;

function parsed<T>(schema: Parser<T>, data: unknown, what: string): T {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

export const emailsService: EmailsService = {
  async listEmails(workspaceId, filters, options) {
    const response = await http.get<unknown>(base(workspaceId), {
      params: filters,
      signal: options?.signal,
    });
    return parsed(emailPageSchema, response.data, "emails list");
  },
  async getEmail(workspaceId, emailId, options) {
    const response = await http.get<unknown>(
      `${base(workspaceId)}/${pathSegment(emailId)}`,
      { signal: options?.signal },
    );
    return parsed(emailSchema, response.data, "email");
  },
  async getSummary(workspaceId, day, options) {
    const response = await http.get<unknown>(`${base(workspaceId)}/summary`, {
      params: { day },
      signal: options?.signal,
    });
    return parsed(emailSummarySchema, response.data, "email summary");
  },
};
// The live emails service: GET …/emails, …/emails/{id} and …/emails/summary through lib/http, each answer parsed with Zod.
