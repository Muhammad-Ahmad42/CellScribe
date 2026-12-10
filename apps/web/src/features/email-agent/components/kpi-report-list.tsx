"use client";

import Link from "next/link";
import { type Control, useController } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { chevronRightGlyph } from "@/components/ui/icons";
import { Select } from "@/components/ui/select";
import { hrefFor } from "@/lib/navigation";
import { Gate } from "@/lib/permissions";

import type { AgentSettingsWords } from "../lib/agent-settings-words";
import type {
  AgentFormValues,
  AgentSettings,
} from "../schemas/agent-settings-schema";

type KpiReportListProps = {
  words: AgentSettingsWords["agent"];
  control: Control<AgentFormValues>;
  options: AgentSettings["list_options"];
  allowed: boolean;
  workspaceId: string;
};

export function KpiReportList(props: KpiReportListProps) {
  const { words, control, options, allowed, workspaceId } = props;
  const { field, fieldState } = useController({ control, name: "listId" });
  const error = fieldState.error ? words.listMissing : undefined;
  return (
    <div className="grid grid-fit-summary-grid">
      <div className="flex flex-col gap-1">
        <Field label={words.listLabel} help={words.listHelp} error={error}>
          {(attributes) => (
            <Select
              {...attributes}
              options={options.map(({ id, name }) => ({
                value: id,
                label: name,
              }))}
              value={field.value || undefined}
              onValueChange={field.onChange}
              disabled={!allowed}
            />
          )}
        </Field>
        <Gate capability="recipient_lists.read">
          <Button asChild kind="tertiary" size="sm" className="self-start">
            <Link href={hrefFor("settings.recipientLists", { workspaceId })}>
              {words.openLists}
              <Icon glyph={chevronRightGlyph} />
            </Link>
          </Button>
        </Gate>
      </div>
    </div>
  );
}
// The daily reply's list (J10 §8): the approved internal list, required, with Open recipient lists for those who may see them.
