import { http } from "@/lib/http/client";

import { fieldConfigSchema, type FieldConfig } from "../schemas/field-config";

export async function readFieldConfig(server: string): Promise<FieldConfig> {
  const response = await http.get<unknown>("/v1/public/field-config", {
    baseURL: server,
  });
  return fieldConfigSchema.parse(response.data);
}
// The public field settings from the server itself, before anyone signs in (getFieldConfig, 06c §5.4).
