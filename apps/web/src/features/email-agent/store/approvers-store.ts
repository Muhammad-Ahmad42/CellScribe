import type { ReadSource } from "@/lib/reads";
import {
  createResourceStore,
  type ResourceStore,
  type WriteOptions,
} from "@/lib/store";

import type {
  ApproverCandidate,
  Approvers,
  ApproversUpdate,
} from "../schemas/approvers-schema";
import { approversService } from "../services";
import { versionedSource } from "./agent-settings-store";

export const approversSource = (workspaceId: string) =>
  versionedSource(
    "approvers",
    workspaceId,
    approversService.get,
    approversService.subscribe,
  );

export function candidatesSource(
  workspaceId: string,
  subject: string,
): ReadSource<ApproverCandidate[]> {
  return {
    key: `email-agent.approver-candidates:${workspaceId}:${subject}`,
    events: ["reset"],
    create: () =>
      createResourceStore<ApproverCandidate[]>(
        async ({ signal }) => ({
          data: await approversService.candidates(workspaceId, subject, {
            signal,
          }),
        }),
        { invalidatedBy: approversService.subscribe },
      ),
  };
}

export function saveApprovers(
  store: ResourceStore<Approvers>,
  workspaceId: string,
  body: ApproversUpdate,
) {
  return store
    .getState()
    .write(
      "save",
      (options: WriteOptions) =>
        approversService.replace(workspaceId, body, options),
      { body },
    );
}
// J10's approvers store: the groups with their ETag, who may be named per type, and the whole form saved keyed with If-Match.
