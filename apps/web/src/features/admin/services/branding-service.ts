import type { WriteOptions } from "@/lib/store";

import type { Branding, BrandingUpdate } from "../schemas/branding-schema";

export interface BrandingRead {
  branding: Branding;
  version: string | null;
}

export interface ChosenLogo {
  file: File;
  width: number;
  height: number;
}

export interface BrandingService {
  get(
    workspaceId: string,
    options?: { signal?: AbortSignal },
  ): Promise<BrandingRead>;
  saveName(
    workspaceId: string,
    body: BrandingUpdate,
    options: WriteOptions,
  ): Promise<BrandingRead>;
  uploadLogo(
    workspaceId: string,
    logo: ChosenLogo,
    options: WriteOptions,
  ): Promise<BrandingRead>;
  removeLogo(workspaceId: string, options: WriteOptions): Promise<BrandingRead>;
  subscribe?(listener: () => void): () => void;
}
// The branding service (J20 §6): the read with its ETag, the name's PATCH, the logo's POST and DELETE, each write with If-Match.
