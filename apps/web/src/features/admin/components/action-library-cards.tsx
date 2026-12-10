"use client";

import { useState } from "react";

import { Card } from "@/components/ui/card";

import type { useActionLibraryEditor } from "../hooks/use-action-library-editor";
import { useLibraryActionRetire } from "../hooks/use-library-action-retire";
import { editId } from "../lib/action-library-ids";
import type { MetaContext } from "../lib/action-library-text";
import { causeCards, causeOptions } from "../lib/action-library-view";
import type { ActionLibraryWords } from "../lib/action-library-words";
import { blankValues, valuesOf } from "../schemas/library-action-form-schema";
import type { LibraryAction } from "../schemas/library-action-schema";
import type {
  ActionLibrary,
  ActionLibraryStore,
} from "../store/action-library-store";
import { ActionLibraryCauseCard } from "./action-library-cause-card";
import { LibraryActionForm } from "./library-action-form";
import { LibraryActionRetire, type Retiring } from "./library-action-retire";

type CardsProps = {
  workspaceId: string;
  library: ActionLibrary;
  family: string | null;
  store: ActionLibraryStore;
  words: ActionLibraryWords;
  context: MetaContext;
  canAdd: boolean;
  editor: ReturnType<typeof useActionLibraryEditor>;
  setConflict: (shown: boolean) => void;
};

export function ActionLibraryCards(props: CardsProps) {
  const { workspaceId, library, family, store, words, editor } = props;
  const { setConflict } = props;
  const [retiring, setRetiring] = useState<Retiring | null>(null);
  const retire = useLibraryActionRetire({
    store,
    workspaceId,
    words,
    setConflict,
  });
  const { editing } = editor;
  const causes = causeOptions(library);
  const shared = { store, workspaceId, words, causes, setConflict };
  const editForm = (action: LibraryAction) => (
    <LibraryActionForm
      {...shared}
      action={action}
      initial={valuesOf(action)}
      close={editor.close}
    />
  );
  return (
    <>
      {editing?.mode === "new" ? (
        <Card padding="screen">
          <LibraryActionForm
            {...shared}
            action={null}
            initial={blankValues(editing.cause)}
            close={editor.close}
          />
        </Card>
      ) : null}
      {causeCards(library, family).map((card) => (
        <ActionLibraryCauseCard
          key={card.key}
          card={card}
          context={props.context}
          canAdd={props.canAdd}
          busyId={retire.busyId}
          editingId={editing?.mode === "edit" ? editing.id : null}
          editForm={editForm}
          onAdd={(cause, opener) => editor.open({ mode: "new", cause, opener })}
          onEdit={(action) =>
            editor.open({
              mode: "edit",
              id: action.id,
              opener: editId(action.id),
            })
          }
          onRetire={(action, then) => setRetiring({ action, then })}
        />
      ))}
      <LibraryActionRetire
        retiring={retiring}
        words={words.retire}
        onConfirm={({ action, then }) => retire.retire(action, then)}
        onClose={() => setRetiring(null)}
      />
    </>
  );
}
// J13's body below the toolbar (J13 §4): the New action card, the cause cards with a row turned into its form, and O13 for Retire.
