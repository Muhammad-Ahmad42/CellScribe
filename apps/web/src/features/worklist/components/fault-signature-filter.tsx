import { FilterBar } from "@/components/ui/filter-bar";
import { faultFamilyValues } from "@cellscribe/contracts";

import { FilterSelect } from "@/components/ui/filter-select";
import { pluralTemplate } from "@/lib/format";

import type { SignatureFamily } from "../lib/fault-signature-types";
import type { FaultSignatureWords } from "../lib/fault-signature-words";

const ALL = "all";

type FaultSignatureFilterProps = {
  words: FaultSignatureWords;
  family: SignatureFamily | null;
  count: number | null;
  onFamily: (family: SignatureFamily | null) => void;
};

export function FaultSignatureFilter(props: FaultSignatureFilterProps) {
  const { words, family, count, onFamily } = props;
  const { own } = words;
  const options = [
    { value: ALL, label: own.all },
    ...faultFamilyValues.map((value) => ({
      value,
      label: own.family[value],
    })),
  ];
  return (
    <FilterBar>
      <FilterSelect
        label={own.familyLabel}
        options={options}
        value={family ?? ALL}
        onValueChange={(value) =>
          onFamily(value === ALL ? null : (value as SignatureFamily))
        }
      />
      <p
        role="status"
        className="flex h-control items-center text-meta text-text-muted tabular-nums"
      >
        {count === null ? "" : pluralTemplate(own.showing, count)}
      </p>
    </FilterBar>
  );
}
// D7's filter row (D7 §4.2): the families as a dropdown bound to the address (P257), and the live "Showing {count} rules".
