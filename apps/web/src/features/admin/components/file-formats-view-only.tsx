import { ViewOnlyBanner } from "@/components/feedback/view-only-banner";
import { fillTemplate, formatEither } from "@/lib/format";

import type { FileFormatsWords } from "../lib/file-formats-words";

type FileFormatsViewOnlyProps = {
  roles: readonly string[];
  words: FileFormatsWords["viewOnly"];
};

export function FileFormatsViewOnly({
  roles,
  words,
}: FileFormatsViewOnlyProps) {
  const plural = roles.map((role) => fillTemplate(words.rolePlural, { role }));
  const named = formatEither(plural);
  return (
    <ViewOnlyBanner lead={words.lead}>
      {fillTemplate(words.body, { roles: named })}
    </ViewOnlyBanner>
  );
}
// J8's view-only line (J8 §8): "View only." with the roles the API names as holding the change, never a role compared here.
