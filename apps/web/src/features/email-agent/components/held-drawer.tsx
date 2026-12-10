"use client";

import { Drawer } from "@/components/overlays/drawer";

import { HeldPanelBody, type HeldPanelProps } from "./held-panel-body";

type HeldDrawerProps = HeldPanelProps & { onClose: () => void };

export function HeldDrawer(props: HeldDrawerProps) {
  const { words, selected, onClose } = props;
  return (
    <Drawer
      open={selected !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={words.panel.title}
      closeLabel={words.panel.close}
    >
      <HeldPanelBody {...props} />
    </Drawer>
  );
}
// F7's detail below 1280 (F7 §4, §10): the kit Drawer from the inline end, opened by a selection, closed by its button, Escape or Back.
