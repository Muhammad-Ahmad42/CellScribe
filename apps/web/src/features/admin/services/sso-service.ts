import type { WriteOptions } from "@/lib/store";

import type {
  SsoSettings,
  SsoSettingsUpdate,
  SsoTest,
  SsoTestRequest,
} from "../schemas/sso-schema";

export interface SsoRead {
  settings: SsoSettings;
  version: string | null;
}

export interface SsoService {
  get(
    organisationId: string,
    options?: { signal?: AbortSignal },
  ): Promise<SsoRead>;
  save(
    organisationId: string,
    body: SsoSettingsUpdate,
    options: WriteOptions,
  ): Promise<SsoRead>;
  test(
    organisationId: string,
    body: SsoTestRequest,
    options: WriteOptions,
  ): Promise<SsoTest>;
  subscribe?(listener: () => void): () => void;
}
// The single sign-on service (J5 §6): the read with its ETag, the PUT with If-Match, and the test POST; no read returns a secret.
