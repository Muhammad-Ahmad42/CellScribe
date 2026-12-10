import { appError } from "@/lib/errors";

import type {
  WorkspaceCreate,
  WorkspaceCreated,
} from "../schemas/organisation-schema";

export const workspaceCreateRequest: WorkspaceCreate = {
  name: "North region",
  operator_name: "Sample Telecom",
  region: "North",
  time_zone: "Asia/Riyadh",
  mailbox_local_part: "kpi-reports",
};

export const workspaceCreated: WorkspaceCreated = {
  workspace: { id: "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10" },
  mailbox: { address: "kpi-reports@mail.cellscribe.example" },
};

const TRACE = "4bf92f3577b34da6a3ce929d0e0e4736";

export const mailboxAddressTaken = appError("conflict", {
  status: 409,
  type: "/problems/mailbox-address-taken",
  title: "Mailbox address in use",
  traceId: TRACE,
  fields: { mailbox_local_part: ["That address is taken. Try another."] },
});

export const workspaceInvalid = appError("validation", {
  status: 422,
  title: "Invalid input",
  traceId: TRACE,
  fields: {
    name: ["Use 2 to 80 characters"],
    region: ["Enter the region this workspace covers"],
  },
});

export const organisationInvalid = appError("validation", {
  status: 422,
  title: "Invalid input",
  traceId: TRACE,
  fields: { name: ["Use at least 2 characters"] },
});

export const organisationChanged = appError("conflict", {
  status: 412,
  title: "Changed elsewhere",
  traceId: TRACE,
});
// The workspace fixtures of B3 (B3 §6) and the problems B2 and B3 are refused with: 409, 422 and 412.
