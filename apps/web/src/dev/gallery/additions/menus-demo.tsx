"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Menu } from "@/components/overlays/menu";
import { MenuLabel } from "@/components/overlays/menu-label";
import { MenuSwitchItem } from "@/components/overlays/menu-switch-item";
import { SearchMenu } from "@/components/overlays/search-menu";

type MenusDemoProps = {
  words: Record<
    | "search"
    | "list"
    | "box"
    | "placeholder"
    | "shown"
    | "none"
    | "switchTrigger"
    | "switchMenu"
    | "group"
    | "alerts"
    | "digest"
    | "chosen",
    string
  >;
  options: {
    value: string;
    label: string;
    detail?: string;
    current?: boolean;
  }[];
};

export function MenusDemo({ words, options }: MenusDemoProps) {
  const [alerts, setAlerts] = useState(true);
  const [digest, setDigest] = useState(false);
  const [chosen, setChosen] = useState("");
  return (
    <div className="flex flex-wrap items-start gap-4">
      <SearchMenu
        trigger={<Button>{words.search}</Button>}
        label={words.list}
        searchLabel={words.box}
        placeholder={words.placeholder}
        options={options}
        noMatch={() => words.none}
        shownStatus={() => words.shown}
        onChoose={setChosen}
      />
      <Menu
        trigger={<Button>{words.switchTrigger}</Button>}
        label={words.switchMenu}
      >
        <MenuLabel>{words.group}</MenuLabel>
        <MenuSwitchItem
          label={words.alerts}
          checked={alerts}
          onCheckedChange={setAlerts}
        />
        <MenuSwitchItem
          label={words.digest}
          checked={digest}
          onCheckedChange={setDigest}
        />
      </Menu>
      <output className="self-center text-meta text-text-muted">
        {chosen ? `${words.chosen} ${chosen}` : null}
      </output>
    </div>
  );
}
// Stateful SearchMenu and Menu switch items for the additions page, each opened by a Button.
