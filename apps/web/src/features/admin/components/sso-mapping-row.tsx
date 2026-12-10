"use client";

import { useId } from "react";

import { IconButton } from "@/components/ui/icon-button";
import { xGlyph } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { TableCell } from "@/components/ui/table-cell";
import { TableRow } from "@/components/ui/table-row";
import { fillTemplate } from "@/lib/format";

import type { SsoForm } from "../hooks/use-sso-form";
import { problemText } from "../lib/sso-text";
import type { SsoWords } from "../lib/sso-words";
import type { SsoSettings } from "../schemas/sso-schema";
import { SsoMappingCell } from "./sso-mapping-cell";
import { SsoMappingSelect } from "./sso-mapping-select";

type SsoMappingRowProps = {
  api: SsoForm;
  settings: SsoSettings;
  index: number;
  words: SsoWords;
  onRemove: (index: number) => void;
};

export function SsoMappingRow(props: SsoMappingRowProps) {
  const { api, settings, index, words, onRemove } = props;
  const text = words.mapping;
  const id = useId();
  const group = api.values.mappings[index]?.group.trim() ?? "";
  const named = { group: group || String(index + 1) };
  const message = api.form.formState.errors.mappings?.[index]?.group?.message;
  const error = problemText(message, words);
  const roles = settings.role_options.map((role) => ({
    value: role.key,
    label: role.label,
  }));
  const spaces = settings.workspace_options.map((space) => ({
    value: space.id,
    label: space.name,
  }));
  const select = { api, index, words };
  return (
    <TableRow className="max-tablet:block max-tablet:border-b max-tablet:border-border max-tablet:px-4 max-tablet:py-3">
      <SsoMappingCell
        label={fillTemplate(text.groupFor, { row: index + 1 })}
        htmlFor={id}
        error={error}
        errorId={`${id}-error`}
      >
        <Input
          id={id}
          {...api.form.register(`mappings.${index}.group`)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          autoComplete="off"
          spellCheck={false}
          translate="no"
          className="truncate font-mono"
        />
      </SsoMappingCell>
      <SsoMappingSelect
        {...select}
        name="role"
        options={roles}
        label={fillTemplate(text.roleFor, named)}
        placeholder={text.rolePlaceholder}
      />
      <SsoMappingSelect
        {...select}
        name="workspace_id"
        options={spaces}
        label={fillTemplate(text.workspaceFor, named)}
        placeholder={text.workspacePlaceholder}
      />
      <TableCell className="align-top max-tablet:block max-tablet:h-auto max-tablet:border-b-0 max-tablet:px-0 max-tablet:py-2 tablet:py-1">
        <IconButton
          icon={xGlyph}
          label={fillTemplate(group ? text.remove : text.removeEmpty, named)}
          onClick={() => onRemove(index)}
        />
      </TableCell>
    </TableRow>
  );
}
// One J5 mapping row (J5 §6.2, §10): the group, its Role and Workspace selects and its remove button; a card on phones.
