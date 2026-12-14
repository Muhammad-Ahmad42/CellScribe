import { appError } from "@/lib/errors";
import { http } from "@/lib/http";
import * as z from "@/lib/zod";

import type {
  InvitationAccepted,
  InvitationPreview,
  InvitationsService,
} from "./invitations-service";

const previewSchema = z.object({
  inviter_name: z.nullable(z.string()),
  organisation_name: z.string(),
  workspace_name: z.nullable(z.string()),
  role: z.nullable(z.string()),
  email: z.email(),
  account_exists: z.boolean(),
});

const acceptedSchema = z.object({
  joined: z.enum(["workspace", "organisation"]),
  organisation_id: z.uuid(),
  workspace_id: z.nullable(z.uuid()),
});

const broke = (what: string) =>
  appError("defect", { title: `The ${what} answer broke the contract.` });

async function preview(token: string): Promise<InvitationPreview> {
  const response = await http.post<unknown>("/v1/invitations/preview", {
    token,
  });
  const parsed = previewSchema.safeParse(response.data);
  if (!parsed.success) throw broke("invitation");
  return parsed.data;
}

async function accept(
  token: string,
  idempotencyKey: string,
): Promise<InvitationAccepted> {
  const response = await http.post<unknown>(
    "/v1/invitations/accept",
    { token },
    { headers: { "Idempotency-Key": idempotencyKey } },
  );
  const parsed = acceptedSchema.safeParse(response.data);
  if (!parsed.success) throw broke("join");
  return parsed.data;
}

const handedOver = () =>
  Promise.reject(
    appError("unavailable", {
      title: "Accounts are made by the identity provider's own page (06 Q12).",
      cause: "server",
    }),
  );

export const invitationsService: InvitationsService = {
  preview,
  accept,
  createAccount: handedOver,
};
// The live invitations service: preview and accept through lib/http with the token in the body; the account is Keycloak's later (P2).
