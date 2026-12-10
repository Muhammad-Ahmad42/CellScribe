"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { Drawer } from "@/components/overlays/drawer";
import { fillTemplate } from "@/lib/format";
import { useConfirmLeave } from "@/lib/unsaved";

import { useSitesEditor } from "../hooks/use-sites-editor";
import type { SitesWords } from "../lib/sites-words";
import type { CellRow, Group } from "../schemas/sites-schema";
import type { SitesListStore } from "../store/sites-store";
import { SitesEditorFields } from "./sites-editor-fields";
import { SitesEditorFooter } from "./sites-editor-footer";
import { SitesNeighbourList } from "./sites-neighbour-list";

export type SitesEditorDrawerProps = {
  workspaceId: string;
  words: SitesWords;
  access: AccessWords;
  store: SitesListStore;
  row: CellRow;
  groups: readonly Group[];
  onClose: () => void;
  onReload: () => void;
};

export function SitesEditorDrawer(props: SitesEditorDrawerProps) {
  const { workspaceId, words, row } = props;
  const editor = useSitesEditor({ ...props, onSaved: props.onClose });
  const confirmLeave = useConfirmLeave();
  const close = async () => {
    if (editor.busy) return;
    if (await confirmLeave("leave")) props.onClose();
  };
  const footer = (
    <SitesEditorFooter
      words={words}
      busy={editor.busy}
      conflict={editor.conflict}
      onSave={() => void editor.submit()}
      onCancel={() => void close()}
      onReload={props.onReload}
    />
  );
  return (
    <Drawer
      open
      onOpenChange={(next) => !next && void close()}
      onOpenAutoFocus={(event) => {
        event.preventDefault();
        editor.form.setFocus("site_code");
      }}
      title={fillTemplate(words.editor.title, { name: row.name })}
      closeLabel={words.editor.close}
      footer={footer}
      className="max-laptop:max-w-none"
    >
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(event) => void editor.submit(event)}
      >
        <SitesEditorFields
          form={editor.form}
          row={row}
          groups={props.groups}
          words={words}
        />
        <SitesNeighbourList
          {...{ workspaceId, words }}
          cellId={row.id}
          access={props.access}
        />
      </form>
    </Drawer>
  );
}
// J9's row editor in the kit Drawer (J9 §4.7, §7): focus on the site code, the fields and neighbours, and a close that keeps typed input.
