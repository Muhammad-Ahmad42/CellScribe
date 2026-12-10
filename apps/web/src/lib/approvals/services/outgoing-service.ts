import type { OutgoingMessage } from "../schemas/outgoing-schema";

export interface OutgoingService {
  getOutgoing(
    workspaceId: string,
    approvalId: string,
    options?: { signal?: AbortSignal },
  ): Promise<OutgoingMessage>;
  subscribe?(listener: () => void): () => void;
}
// The outgoing message service (O6 §6): an approval's message exactly as it will be sent, and the mock's change signal.
