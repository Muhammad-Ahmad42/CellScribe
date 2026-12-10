"use client";

import type { ReactNode } from "react";

import { Tabs } from "@/components/ui/tabs";
import type { Resource } from "@/lib/store";

import type { UsersTab } from "../lib/users-query";
import type { UsersPageWords } from "../lib/users-words";
import { UsersTabLabel } from "./users-tab-label";

type Counted = Pick<Resource<{ total: number }>, "status" | "data">;

type UsersTabsProps = {
  words: UsersPageWords["tabs"];
  tab: UsersTab;
  onTab: (value: string) => void;
  counts: Readonly<Record<UsersTab, Counted>>;
  hint: string;
  panels: Readonly<Record<UsersTab, ReactNode>>;
};

const waits = ({ status }: Counted) =>
  status === "idle" || status === "loading";

export function UsersTabs(props: UsersTabsProps) {
  const { words, tab, onTab, counts, panels } = props;
  const items = (["people", "invitations"] as const).map((value) => ({
    value,
    label: (
      <UsersTabLabel
        words={words}
        label={words[value]}
        count={counts[value].data?.total ?? null}
        waiting={waits(counts[value])}
      />
    ),
    content: (
      <div className="flex flex-col gap-4">
        <p className="text-meta text-text-muted">{props.hint}</p>
        {panels[value]}
      </div>
    ),
  }));
  return (
    <Tabs
      label={words.label}
      items={items}
      value={tab}
      onValueChange={onTab}
      activationMode="automatic"
      className="flex min-w-0 flex-col gap-3"
      listClassName="max-tablet:overflow-x-auto"
    />
  );
}
// J3's two tabs (J3 §4, §12): People and Invitations with their counts, the zone hint, and each panel, the selected one in the URL.
