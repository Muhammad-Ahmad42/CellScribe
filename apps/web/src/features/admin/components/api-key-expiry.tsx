import { triangleAlertGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

import { expiresText } from "../lib/api-keys-view";
import type { IntegrationsWords } from "../lib/integrations-words";
import type { ApiKey } from "../schemas/api-keys-schema";

type ApiKeyExpiryProps = {
  keyRow: ApiKey;
  zone: string;
  words: IntegrationsWords["keys"];
};

export function ApiKeyExpiry({ keyRow, zone, words }: ApiKeyExpiryProps) {
  return (
    <span className="flex flex-wrap items-center gap-2">
      {keyRow.state === "expired" ? (
        <Pill tone="warning" icon={triangleAlertGlyph}>
          {words.expired}
        </Pill>
      ) : null}
      <span className="tabular-nums">{expiresText(keyRow, zone, words)}</span>
    </span>
  );
}
// A key's expiry (J15 §8): "Expires 20 Feb 2027", or the warning Pill "Expired" with the date it passed.
