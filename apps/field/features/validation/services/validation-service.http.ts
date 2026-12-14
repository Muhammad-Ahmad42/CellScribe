import { http } from "@/lib/http/client";

import { verdictSchema, type Verdict } from "../schemas/validation";

export async function readVerdict(
  workspaceId: string,
  verificationId: string,
): Promise<Verdict> {
  const response = await http.get<unknown>(
    `/v1/workspaces/${workspaceId}/verifications/${verificationId}`,
  );
  return verdictSchema.parse(response.data);
}
// The verdict read on the contract's path, parsed at the edge; a field engineer's access is K7-Q1, so nothing calls it yet.
