"use client";

import { dismissReasonValues } from "@cellscribe/contracts";
import type { ReactNode } from "react";

import { Menu } from "@/components/overlays/menu";
import { MenuItem } from "@/components/overlays/menu-item";
import { MenuLabel } from "@/components/overlays/menu-label";

import type { DismissReason } from "../lib/worklist-page-types";
import type { TriageMenuWords } from "../lib/worklist-page-words";

type WorklistDismissMenuProps = {
  trigger: ReactNode;
  words: TriageMenuWords;
  onPick: (reason: DismissReason) => void;
};

export function WorklistDismissMenu(props: WorklistDismissMenuProps) {
  const { trigger, words, onPick } = props;
  return (
    <Menu trigger={trigger} label={words.dismissAs}>
      <MenuLabel>{words.dismissAs}</MenuLabel>
      {dismissReasonValues.map((reason) => (
        <MenuItem key={reason} onSelect={() => onPick(reason)}>
          {words.reasons[reason]}
        </MenuItem>
      ))}
    </Menu>
  );
}
// D2's Dismiss menu (D2 §7, Q1 (a)): "Dismiss as" with Known outage, Planned work and Data error, offered only when the API allows it.
