import type { FetchContext, WriteOptions } from "@/lib/store";

import type { LicenceRead } from "../schemas/licence-schema";

export interface LicenceService {
  get(organisationId: string, context?: FetchContext): Promise<LicenceRead>;
  install(
    organisationId: string,
    file: File,
    options: WriteOptions,
  ): Promise<LicenceRead>;
}
// The licence service (J19 §6): the read of the licence in force, and the multipart install of a new file with its Idempotency-Key.
