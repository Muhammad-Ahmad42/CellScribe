import { Pill } from "@/components/ui/pill";

import type { ApiKey } from "../schemas/api-keys-schema";

export function ApiKeyScopes({ scopes }: { scopes: ApiKey["scopes"] }) {
  return (
    <ul className="flex flex-wrap gap-1">
      {scopes.map((each) => (
        <li key={each.scope}>
          <Pill tone="outline">{each.label}</Pill>
        </li>
      ))}
    </ul>
  );
}
// A key's scopes as words in outline Pills (J15 §6.2): "Read issues", "Write tickets", "Read through MCP".
