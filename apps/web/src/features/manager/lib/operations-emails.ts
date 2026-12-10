import { fillTemplate, formatCount } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import type { EmailCounts } from "../schemas/operations-schema";
import type { OperationsWords } from "./operations-words";

export type TypeRow = {
  type: string;
  name: string;
  count: string;
  own: string;
  approved: string;
  line: string;
  href: string | null;
  linkName: string | null;
};

export function typeRows(
  emails: EmailCounts,
  words: OperationsWords,
  access: { workspaceId: string; canOpen: boolean },
): TypeRow[] {
  return emails.by_type.map((row) => {
    const name = words.emails.types[row.email_type];
    const count = formatCount(row.count);
    const own = formatCount(row.sent_on_its_own);
    const approved = formatCount(row.approved_then_sent);
    const open = access.canOpen && row.count > 0;
    return {
      type: row.email_type,
      name,
      count,
      own,
      approved,
      line: fillTemplate(words.emails.listLine, { count, own, approved }),
      href: open
        ? hrefFor(
            "emailAgent.emails",
            { workspaceId: access.workspaceId },
            { type: row.email_type },
          )
        : null,
      linkName: open
        ? fillTemplate(words.emails.linkName, { type: name, count })
        : null,
    };
  });
}
// H3's seven email type rows in F2's order (H3 §7, §8): the word, its counts and a link to F2 for the type.
