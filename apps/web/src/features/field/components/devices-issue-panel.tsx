"use client";

import { useEffect, useRef } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { displayName } from "@/lib/format";

import { useDevicesMembers } from "../hooks/use-devices";
import type { DevicesIssueForm } from "../hooks/use-devices-issue-form";
import type { DevicesWords } from "../lib/devices-words";

type DevicesIssuePanelProps = {
  workspaceId: string;
  words: DevicesWords["panel"];
  access: AccessWords;
  issue: DevicesIssueForm;
  onClose: () => void;
};

export function DevicesIssuePanel(props: DevicesIssuePanelProps) {
  const { workspaceId, words, access, issue, onClose } = props;
  const members = useDevicesMembers(workspaceId, true);
  const { resource } = members;
  const root = useRef<HTMLFormElement | null>(null);
  useEffect(() => {
    root.current?.querySelector<HTMLElement>("[role=combobox]")?.focus();
  }, []);
  const options = (resource.data?.data ?? []).map(({ id, name }) => ({
    value: id,
    label: displayName(name),
  }));
  const broken = resource.status === "error";
  const none = resource.status === "empty";
  const error = issue.form.formState.errors.ownerId?.message;
  return (
    <Card
      asChild
      padding="screen"
      tone="tint"
      edge="primary"
      className="flex flex-col gap-4"
    >
      <form
        ref={root}
        aria-label={words.title}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          issue.submit();
        }}
      >
        {broken ? (
          <PartError
            nested
            title={words.peopleFailed}
            error={resource.error}
            access={access}
            onRetry={members.retry}
          />
        ) : (
          <Field
            label={words.ownerLabel}
            help={none ? words.noPeople : undefined}
            error={error}
          >
            {(control) => (
              <Select
                {...control}
                options={options}
                value={issue.ownerId}
                placeholder={words.ownerPlaceholder}
                disabled={none}
                onValueChange={issue.choose}
              />
            )}
          </Field>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" kind="primary" loading={issue.busy}>
            {words.submit}
          </Button>
          <Button kind="tertiary" disabled={issue.busy} onClick={onClose}>
            {words.cancel}
          </Button>
        </div>
      </form>
    </Card>
  );
}
// J16's code panel (J16 §4): the Owner select over the field engineers, "Issue code" and "Cancel", above the table.
