import { FilterSelect } from "@/components/ui/filter-select";

import { AUDIT_KINDS } from "../lib/audit-kinds";
import type { AuditWords } from "../lib/audit-words";
import type { AuditKind } from "../schemas/audit-schema";

type AuditKindChipsProps = {
  words: AuditWords;
  kind: AuditKind | null;
  onKind: (kind: AuditKind | null) => void;
};

export function AuditKindChips({ words, kind, onKind }: AuditKindChipsProps) {
  const options = [
    { value: "all", label: words.events.all },
    ...AUDIT_KINDS.map((value) => ({ value, label: words.kinds[value] })),
  ];
  const choose = (value: string) =>
    onKind(AUDIT_KINDS.find((each) => each === value) ?? null);
  return (
    <FilterSelect
      label={words.events.kindGroup}
      options={options}
      value={kind ?? "all"}
      onValueChange={choose}
      className="max-tablet:w-full"
    />
  );
}
// J14's kind filter as a "Kind" dropdown (J14 §4.2, P83, P257): "All" and the seven kinds, one chosen at a time.
