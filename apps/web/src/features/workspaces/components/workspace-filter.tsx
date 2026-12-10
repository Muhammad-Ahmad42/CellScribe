"use client";

import { useId } from "react";

import { Select } from "@/components/ui/select";
import { fillTemplate, type ZoneClock, zoneOffset } from "@/lib/format";

import type { WorkspaceAccessWords } from "../lib/workspace-access-words";

const ALL = "all";

type WorkspaceFilterProps = {
  words: WorkspaceAccessWords;
  workspaces: readonly { id: string; name: string }[];
  value: string | null;
  clock: ZoneClock;
  onChoose: (workspace: string | null) => void;
};

export function WorkspaceFilter(props: WorkspaceFilterProps) {
  const { words, workspaces, value, clock, onChoose } = props;
  const id = useId();
  const options = [
    { value: ALL, label: words.filter.all },
    ...workspaces.map((each) => ({ value: each.id, label: each.name })),
  ];
  const hint = fillTemplate(words.page.zone, {
    zone: clock.zone,
    offset: zoneOffset(clock.zone, clock.now),
  });
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 max-tablet:flex-col max-tablet:items-stretch">
      <div className="flex flex-col gap-field max-tablet:w-full">
        <label htmlFor={id} className="text-label tracking-label text-text">
          {words.filter.label}
        </label>
        <Select
          id={id}
          className="w-auto max-tablet:w-full pointer-coarse:h-control-touch"
          options={options}
          value={value ?? ALL}
          onValueChange={(next) => onChoose(next === ALL ? null : next)}
        />
      </div>
      <span className="text-meta text-text-muted">{hint}</span>
    </div>
  );
}
// I2's filter row (I2 §4): the "Workspace" select, "All workspaces" first, and the zone its dates are read in.
