"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import type { RejectWords } from "@/lib/approvals";
import type { WriteOutcome } from "@/lib/store";

import type { LineContext } from "../lib/recipient-list-lines";
import type { ListCreate } from "../schemas/recipient-list-admin-schema";
import {
  createBody,
  createValues,
} from "../schemas/recipient-list-change-schema";
import { RecipientListByChange } from "./recipient-list-by-change";
import { RecipientListEditor } from "./recipient-list-editor";
import { RecipientListOpen } from "./recipient-list-open";

export type RecipientListDrawerProps = {
  workspaceId: string;
  listId: string | null;
  changeId: string | null;
  creating: boolean;
  showKind: boolean;
  context: LineContext;
  reject: RejectWords;
  access: AccessWords;
  create: (
    body: ListCreate,
  ) => Promise<{ outcome: WriteOutcome<unknown>; created: string | null }>;
  onChanged: () => void;
  onCreated: (listId: string) => void;
  onClose: () => void;
};

export function RecipientListDrawer(props: RecipientListDrawerProps) {
  const { listId, changeId, context } = props;
  const { words } = context;
  if (props.creating) {
    return (
      <RecipientListEditor
        title={words.form.createHead}
        initial={createValues()}
        original={null}
        words={words}
        showKind={props.showKind}
        send={async (values) => {
          const body = createBody(values);
          const answer = await props.create(body);
          const name = body.name;
          return { outcome: answer.outcome, name, listId: answer.created };
        }}
        onSent={(created) =>
          created ? props.onCreated(created) : props.onClose()
        }
        onCancel={props.onClose}
        onClose={props.onClose}
      />
    );
  }
  if (listId)
    return (
      <RecipientListOpen
        key={listId}
        {...props}
        listId={listId}
        closedId={null}
      />
    );
  if (changeId)
    return (
      <RecipientListByChange key={changeId} {...props} changeId={changeId} />
    );
  return null;
}
// J11's drawer (J11 §4 items 6 and 7): the create form, one list from ?list=, or the list of the change ?change= names.
