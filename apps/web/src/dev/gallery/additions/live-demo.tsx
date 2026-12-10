"use client";

import { ConfirmDialog } from "@/components/overlays/confirm-dialog";
import { Dialog } from "@/components/overlays/dialog";
import { Drawer } from "@/components/overlays/drawer";
import { Menu } from "@/components/overlays/menu";
import { MenuItem } from "@/components/overlays/menu-item";
import { Button } from "@/components/ui/button";
import { downloadGlyph, fileTextGlyph, mailGlyph } from "@/components/ui/icons";

type LiveDemoProps = {
  words: Record<
    | "dialog"
    | "dialogTitle"
    | "dialogBody"
    | "close"
    | "done"
    | "confirm"
    | "confirmTitle"
    | "confirmBody"
    | "keep"
    | "delete"
    | "drawer"
    | "drawerTitle"
    | "drawerBody"
    | "menu"
    | "menuLabel"
    | "first"
    | "second"
    | "third",
    string
  >;
};

export function LiveDemo({ words }: LiveDemoProps) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Dialog
        trigger={<Button>{words.dialog}</Button>}
        title={words.dialogTitle}
        description={words.dialogBody}
        closeLabel={words.close}
        actions={<Button kind="primary">{words.done}</Button>}
      />
      <ConfirmDialog
        trigger={<Button>{words.confirm}</Button>}
        title={words.confirmTitle}
        body={words.confirmBody}
        keepLabel={words.keep}
        confirmLabel={words.delete}
        onConfirm={() => undefined}
      />
      <Drawer
        trigger={<Button>{words.drawer}</Button>}
        title={words.drawerTitle}
        description={words.drawerBody}
        closeLabel={words.close}
      >
        <p className="text-secondary">{words.drawerBody}</p>
      </Drawer>
      <Menu trigger={<Button>{words.menu}</Button>} label={words.menuLabel}>
        <MenuItem icon={fileTextGlyph}>{words.first}</MenuItem>
        <MenuItem icon={mailGlyph}>{words.second}</MenuItem>
        <MenuItem icon={downloadGlyph}>{words.third}</MenuItem>
      </Menu>
    </div>
  );
}
// The additions page's live overlays: a Dialog, a ConfirmDialog, a Drawer and a Menu, each opened by a Button.
