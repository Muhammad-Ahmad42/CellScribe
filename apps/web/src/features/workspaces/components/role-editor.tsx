"use client";

import { useEffect, useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { fillTemplate } from "@/lib/format";

import type { RoleCellProps } from "./role-cell";

export function RoleEditor(props: RoleCellProps) {
  const { words, row, roles, busy, onSave, onCancel } = props;
  const [role, setRole] = useState(row.role.key);
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.querySelector<HTMLElement>(`[id="${id}"]`)?.focus();
  }, [id]);
  const known = roles.some(({ key }) => key === row.role.key);
  const options = [...(known ? [] : [row.role]), ...roles].map(
    ({ key, label }) => ({ value: key, label }),
  );
  const named = { name: row.user.display_name, workspace: row.workspace.name };
  return (
    <div
      ref={box}
      className="flex flex-wrap items-center gap-2 max-tablet:flex-col max-tablet:items-stretch"
    >
      <VisuallyHidden>
        <label htmlFor={id}>{fillTemplate(words.roleFor, named)}</label>
      </VisuallyHidden>
      <Select
        id={id}
        className="min-w-0 grow pointer-coarse:h-control-touch"
        options={options}
        value={role}
        disabled={busy}
        onValueChange={setRole}
      />
      <Button
        kind="primary"
        size="sm"
        loading={busy}
        className="max-tablet:w-full"
        onClick={() => onSave(role)}
      >
        {words.save}
      </Button>
      <Button
        kind="tertiary"
        size="sm"
        disabled={busy}
        className="max-tablet:w-full"
        onClick={onCancel}
      >
        {words.cancel}
      </Button>
    </div>
  );
}
// I2's role editor (I2 §4, §12): a Select of the workspace's roles named for the person, then "Save role" and "Cancel"; focus starts on it.
