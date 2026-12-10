"use client";

import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";
import { Tabs } from "@/components/ui/tabs";

import type { SourceTab } from "../schemas/column-map-schema";

type ColumnMappingFrameProps = {
  label: string;
  tabs: readonly SourceTab[];
  sourceId: string;
  panel: ReactNode;
  onSource: (sourceId: string) => void;
};

export function ColumnMappingFrame(props: ColumnMappingFrameProps) {
  const { label, tabs, sourceId, panel } = props;
  const items = tabs.map((tab) => ({
    value: tab.id,
    label: tab.name,
    content: tab.id === sourceId ? panel : null,
  }));
  return (
    <Card padding="none" className="flex flex-col overflow-hidden">
      <Tabs
        label={label}
        items={items}
        value={sourceId}
        onValueChange={props.onSource}
        listClassName="overflow-x-auto ps-card-inline pe-4 pt-2"
      />
    </Card>
  );
}
// J8's mapping frame (J8 §4): E6's frame with one tab per source in J7's order, the shown source's panel under its tab.
