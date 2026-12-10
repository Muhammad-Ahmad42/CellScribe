"use client";

import { useId } from "react";

import { Dialog } from "@/components/overlays/dialog";
import { mergeClasses } from "@/lib/styling/variants";

import {
  type InvitePeopleProps,
  useInvitePeople,
} from "../hooks/use-invite-people";
import { InviteActions } from "./invite-actions";
import { InviteBanner } from "./invite-banner";
import { InvitePeopleFoot } from "./invite-people-foot";
import { InvitePersonRow } from "./invite-person-row";

export function InvitePeopleDialog(props: InvitePeopleProps) {
  const { words, onClose } = props;
  const { read, api, rows, send, addButton, counts } = useInvitePeople(props);
  const bannerId = useId();
  const refused = read.error !== null || send.banner?.stop === "forbidden";
  const status = send.busy
    ? words.sending
    : read.loading
      ? words.loading
      : rows.announced;
  return (
    <Dialog
      open
      phone="body"
      onOpenChange={(next) => !next && !send.busy && onClose()}
      onEscapeKeyDown={(event) => send.busy && event.preventDefault()}
      onOpenAutoFocus={(event) => {
        event.preventDefault();
        requestAnimationFrame(() => api.form.setFocus("people.0.email"));
      }}
      title={words.title}
      description={words.line}
      closeLabel={words.close}
      actions={
        <div className="flex w-full flex-col gap-4">
          <InviteBanner
            id={bannerId}
            words={words}
            send={send.banner}
            optionsError={read.error}
            onRetry={read.retry}
          />
          <InviteActions
            words={words}
            busy={send.busy}
            idle={!send.busy && !send.waiting && !refused && !read.loading}
            describedBy={refused || send.waiting ? bannerId : undefined}
            count={counts.invitations}
            onCancel={onClose}
            onSend={() => void send.submit()}
          />
        </div>
      }
    >
      <div
        className={mergeClasses(
          "relative -m-1 flex flex-col overflow-y-auto p-1",
          send.banner || read.error ? "min-h-0" : "min-h-dialog-body-min",
        )}
      >
        {api.array.fields.map((field, index) => (
          <InvitePersonRow
            key={field.id}
            index={index}
            form={api.form}
            words={words}
            options={read.options}
            loading={read.loading}
            busy={send.busy}
            removable={api.array.fields.length > 1}
            onRemove={rows.remove}
          />
        ))}
      </div>
      <InvitePeopleFoot
        {...{ words, status, ...counts }}
        addRef={addButton}
        full={rows.full}
        busy={send.busy}
        onAdd={rows.add}
      />
    </Dialog>
  );
}
// O12 Invite people (O12 §4): a form dialog of 460 over the plain scrim; closing it keeps the draft, and a send clears it.
