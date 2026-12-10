"use client";

import { Chip } from "@/components/ui/chip";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { downloadGlyph, plusGlyph, searchGlyph } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/segmented-control";

type WorklistToolbarProps = {
  words: {
    find: string;
    severity: string;
    removeSeverity: string;
    addFilter: string;
    rowHeight: string;
    comfortable: string;
    compact: string;
    download: string;
  };
};

const none = () => undefined;

export function WorklistToolbar({ words }: WorklistToolbarProps) {
  return (
    <div className="flex h-(--doc-tables-toolbar-height) items-center gap-2">
      <div className="w-(--doc-tables-find-width)">
        <Input
          icon={searchGlyph}
          type="search"
          placeholder={words.find}
          aria-label={words.find}
        />
      </div>
      <Chip active onRemove={none} removeLabel={words.removeSeverity}>
        {words.severity}
      </Chip>
      <Chip>
        <Icon glyph={plusGlyph} size="sm" />
        {words.addFilter}
      </Chip>
      <span className="flex-1" />
      <SegmentedControl
        aria-label={words.rowHeight}
        value="comfortable"
        onChange={none}
        options={[
          { value: "comfortable", label: words.comfortable },
          { value: "compact", label: words.compact },
        ]}
      />
      <IconButton icon={downloadGlyph} label={words.download} outline />
    </div>
  );
}
// The Tables board's worklist toolbar: find a cell, the filter chips, the row height switch and the Excel download.
