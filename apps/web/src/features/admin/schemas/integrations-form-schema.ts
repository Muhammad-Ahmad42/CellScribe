import { fillTemplate } from "@/lib/format";
import * as z from "@/lib/zod";

import type { IntegrationsWords } from "../lib/integrations-words";
import type {
  IntegrationCreate,
  IntegrationKind,
  IntegrationKindOption,
} from "./integrations-schema";

export const NAME_MAX = 120;

export interface ConnectValues {
  kind: string;
  name: string;
  address: string;
  account: string;
  client_id: string;
  channel: string;
  secret: string;
}

export const CONNECT_DEFAULTS: ConnectValues = {
  kind: "",
  name: "",
  address: "",
  account: "",
  client_id: "",
  channel: "",
  secret: "",
};

type FieldKey = "address" | "account" | "client_id" | "channel" | "secret";

export function connectFormSchema(
  words: IntegrationsWords["connect"],
  options: readonly IntegrationKindOption[],
) {
  return z
    .object({
      kind: z.string().check(z.minLength(1, words.kindMissing)),
      name: z.string().check(
        z.refine((value) => value.trim().length > 0, words.nameMissing),
        z.refine((value) => value.trim().length <= NAME_MAX, words.nameLong),
      ),
      address: z.string(),
      account: z.string(),
      client_id: z.string(),
      channel: z.string(),
      secret: z.string(),
    })
    .check(
      z.superRefine((values, context) => {
        const option = options.find((each) => each.kind === values.kind);
        for (const field of option?.fields ?? []) {
          if (values[field.key as FieldKey].trim().length > 0) continue;
          context.addIssue({
            code: "custom",
            path: [field.key],
            message: fillTemplate(words.fieldMissing, {
              field: field.label.toLocaleLowerCase(),
            }),
          });
        }
      }),
    );
}

export function toConnectRequest(
  values: ConnectValues,
  option: IntegrationKindOption,
): IntegrationCreate {
  const used = (key: FieldKey) =>
    option.fields.some((field) => field.key === key)
      ? values[key].trim()
      : null;
  return {
    kind: option.kind as IntegrationKind,
    name: values.name.trim(),
    address: used("address"),
    account: used("account"),
    client_id: used("client_id"),
    channel: used("channel"),
    secret: used("secret"),
  };
}
// J15's connect form (J15 §6.1, §8): a kind, a name and the fields that kind lists, each required; unused fields are sent as null.
