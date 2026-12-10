"use client";

import { useEffect, useRef } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { FreshCheckBanner } from "@/components/feedback/fresh-check-banner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { fillTemplate } from "@/lib/format";
import { useConfirmLeave } from "@/lib/unsaved";

import { useAccessForm } from "../hooks/use-access-form";
import { useAddMember } from "../hooks/use-add-member";
import type { WorkspaceAccessWords } from "../lib/workspace-access-words";
import type { Membership } from "../schemas/workspace-access-schema";
import type { MembershipListStore } from "../store/memberships-store";
import { AddMemberBanner } from "./add-member-banner";
import { AddMemberFields } from "./add-member-fields";
import { AddMemberInvite } from "./add-member-invite";

export type AddMemberFormProps = {
  organisationId: string;
  organisation: string;
  workspace: string | null;
  canInvite: boolean;
  store: MembershipListStore;
  words: WorkspaceAccessWords;
  access: AccessWords;
  onClose: (added: Membership | null) => void;
};

const FIRST_CHOICE =
  '[role="combobox"]:not([disabled]), button:not([disabled])';

export function AddMemberForm(props: AddMemberFormProps) {
  const { organisationId, organisation, words, onClose } = props;
  const access = useAccessForm(organisationId, props.workspace, words.form);
  const add = useAddMember({ ...props, access, onAdded: onClose });
  const confirmLeave = useConfirmLeave();
  const box = useRef<HTMLFormElement>(null);
  const focused = useRef(false);
  const ready = access.options.resource.status !== "loading";
  useEffect(() => {
    if (!ready || focused.current) return;
    focused.current = true;
    box.current?.querySelector<HTMLElement>(FIRST_CHOICE)?.focus();
  }, [ready]);
  const cancel = async () => {
    if (access.form.formState.isDirty && !(await confirmLeave("leave"))) return;
    onClose(null);
  };
  const person = add.nameOf(access.form.getValues("personId"));
  return (
    <Card asChild className="flex flex-col gap-card-tight">
      <form
        ref={box}
        aria-label={words.form.label}
        noValidate
        onSubmit={access.form.handleSubmit(add.submit)}
      >
        <AddMemberBanner
          words={words.form}
          access={props.access}
          choices={access}
          failed={add.failed}
        />
        {add.mfa ? (
          <FreshCheckBanner words={words.page} onVerify={add.verify} />
        ) : null}
        <AddMemberFields
          words={words.form}
          access={access}
          organisation={organisation}
          busy={add.busy}
        />
        {props.canInvite ? (
          <AddMemberInvite words={words.form} organisationId={organisationId} />
        ) : null}
        <div className="flex flex-wrap items-center gap-2 max-tablet:flex-col max-tablet:items-stretch">
          <Button kind="primary" type="submit" loading={add.busy}>
            {words.form.submit}
          </Button>
          <Button
            kind="tertiary"
            disabled={add.busy}
            onClick={() => void cancel()}
          >
            {words.form.cancel}
          </Button>
        </div>
        <span role="status" className="sr-only">
          {add.busy ? fillTemplate(words.working.adding, { name: person }) : ""}
        </span>
      </form>
    </Card>
  );
}
// I2's add form (I2 §4, §7): its banner, the three fields, the link to Users, then "Add to workspace" and "Cancel" behind the guard.
