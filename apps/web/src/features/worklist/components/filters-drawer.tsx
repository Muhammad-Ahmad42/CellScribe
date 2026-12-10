"use client";

import { Drawer } from "@/components/overlays/drawer";
import { Sheet } from "@/components/overlays/sheet";

import { focusFilterField, useFiltersDraft } from "../hooks/use-filters-draft";
import { useMinWidth } from "../hooks/use-min-width";
import type { FilterPage } from "../lib/filter-chips";
import type { FilterName, FiltersWords } from "../lib/filters-words";
import type { IssueFiltersDraft } from "../schemas/issue-filters-schema";
import { FiltersFields } from "./filters-fields";
import { FiltersFoot } from "./filters-foot";

export type FiltersDrawerProps = {
  workspaceId: string;
  page: FilterPage;
  day: string | null;
  words: FiltersWords;
  filters: IssueFiltersDraft;
  focus: FilterName | null;
  onApply: (draft: IssueFiltersDraft) => void;
  onClose: () => void;
};

export function FiltersDrawer(props: FiltersDrawerProps) {
  const { page, words, filters, focus, onApply, onClose } = props;
  const phone = !useMinWidth("tablet");
  const draft = useFiltersDraft(filters, onApply);
  const { own } = words;
  const frame = {
    open: true,
    onOpenChange: (open: boolean) => !open && onClose(),
    onOpenAutoFocus: (event: Event) => focusFilterField(event, focus),
  };
  const foot = (
    <FiltersFoot
      words={words}
      phone={phone}
      onClear={draft.clear}
      onCancel={onClose}
      onApply={draft.submit}
    />
  );
  const fields = <FiltersFields {...props} control={draft.control} />;
  if (phone) {
    return (
      <Sheet {...frame} title={own.title} closeLabel={own.close}>
        <div className="flex flex-col gap-4">{fields}</div>
        {foot}
      </Sheet>
    );
  }
  return (
    <Drawer
      {...frame}
      title={own.title}
      description={page === "worklist" ? own.lineWorklist : own.lineNetwork}
      closeLabel={own.close}
      footer={foot}
    >
      {fields}
    </Drawer>
  );
}
// O15 Filters (O15 §4, §7): the drawer from 768, the phone sheet below, the draft in React Hook Form, Apply writes it, Cancel drops it.
