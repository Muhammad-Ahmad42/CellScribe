"use client";

import { type ComponentProps, createElement } from "react";

import { WorkspaceButton } from "@/components/layout/workspace-button";
import { armTrigger } from "@/components/overlays/arm-trigger";
import { useArmedPart } from "@/components/overlays/use-armed-part";
import { createChunk } from "@/lib/chunks";
import { fillTemplate } from "@/lib/format";

import { useWorkspaceSwitcher } from "../hooks/use-workspace-switcher";
import type { WorkspaceSwitcherWords } from "../lib/switcher-words";
import type { WorkspaceSwitcher } from "./workspace-switcher";

const switcher = createChunk<ComponentProps<typeof WorkspaceSwitcher>>(
  async () => (await import("./workspace-switcher")).WorkspaceSwitcher,
);

type Form = "menu" | "sheet";

type WorkspaceSwitcherSlotProps = {
  words: WorkspaceSwitcherWords;
  failed: string;
};

export function WorkspaceSwitcherSlot(props: WorkspaceSwitcherSlotProps) {
  const { words, failed } = props;
  const { armed, arm, view } = useArmedPart<
    ComponentProps<typeof WorkspaceSwitcher>,
    Form
  >(switcher, failed);
  const state = useWorkspaceSwitcher();
  const name = state.current?.name ?? state.organisation?.name ?? "";
  const label = fillTemplate(words.trigger, { workspace: name });
  const light = (
    <>
      <WorkspaceButton
        name={name}
        label={label}
        className="hidden tablet:inline-flex"
        {...armTrigger(() => arm("menu"))}
      />
      <WorkspaceButton
        name={name}
        label={label}
        compact
        aria-haspopup="dialog"
        className="tablet:hidden"
        {...armTrigger(() => arm("sheet"))}
      />
    </>
  );
  if (!armed || !view) return light;
  return createElement(view, { words, defaultOpen: armed });
}
// O1 in the top bar (P147, B69): the workspace button and phone mark at once, the menu, search and sheet code on the first opening.
