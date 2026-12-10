import { FilterBar } from "@/components/ui/filter-bar";
import { FilterSelect } from "@/components/ui/filter-select";
import {
  fillTemplate,
  formatClock,
  formatInstantDayWithYear,
} from "@/lib/format";

import type { FileFormatsWords } from "../lib/file-formats-words";
import type { ColumnMap } from "../schemas/column-map-schema";

type ColumnMappingToolbarProps = {
  titleId: string;
  map: ColumnMap;
  zone: string;
  counts: { all: number; unmapped: number };
  unmappedOnly: boolean;
  words: FileFormatsWords["mapping"];
  onShow: (value: string) => void;
};

function hintOf(
  map: ColumnMap,
  zone: string,
  words: FileFormatsWords["mapping"],
) {
  const received = map.last_file?.received_at ?? "";
  const values = {
    date: formatInstantDayWithYear(received, zone),
    time: formatClock(received, zone),
    pack: map.vendor_pack?.label ?? "",
    version: map.version,
  };
  return fillTemplate(map.vendor_pack ? words.hint : words.hintNoPack, values);
}

export function ColumnMappingToolbar(props: ColumnMappingToolbarProps) {
  const { titleId, map, zone, counts, unmappedOnly, words } = props;
  const options = [
    { value: "all", label: fillTemplate(words.all, { count: counts.all }) },
    {
      value: "unmapped",
      label: fillTemplate(words.unmapped, { count: counts.unmapped }),
    },
  ];
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 ps-card-inline pe-4 pt-card-head-start pb-3">
      <span className="flex min-w-0 flex-col">
        <h2 id={titleId} className="text-card-heading wrap-anywhere">
          {fillTemplate(words.title, { file: map.last_file?.name ?? "" })}
        </h2>
        <span className="text-meta text-text-muted tabular-nums">
          {hintOf(map, zone, words)}
        </span>
      </span>
      <FilterBar>
        <FilterSelect
          label={words.show}
          options={options}
          value={unmappedOnly ? "unmapped" : "all"}
          onValueChange={props.onShow}
        />
      </FilterBar>
    </div>
  );
}
// J8's mapping toolbar (J8 §4): "Columns in {file}", when it came and how it is read, and the All and Not mapped dropdown (P257).
