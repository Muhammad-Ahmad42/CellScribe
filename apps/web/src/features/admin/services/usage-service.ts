import type { UsageReport } from "../schemas/usage-schema";

export interface UsageService {
  get(
    organisationId: string,
    options: { period: string | null; signal?: AbortSignal },
  ): Promise<UsageReport>;
  subscribe?(listener: () => void): () => void;
}
// J18's usage service (J18 §6): one month's metered usage by workspace; no period asks for the latest month.
