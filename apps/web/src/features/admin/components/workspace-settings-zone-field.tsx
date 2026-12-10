"use client";

import { useId, useMemo } from "react";
import { Controller } from "react-hook-form";

import { Field } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { triangleAlertGlyph } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { now } from "@/lib/clock";
import { fillTemplate, zoneOffset, zoneOptions } from "@/lib/format";

import type { WorkspaceSettingsForm } from "../hooks/use-workspace-settings-form";
import type { WorkspaceSettingsWords } from "../lib/workspace-settings-words";
import { problemText } from "./workspace-settings-text-field";

type WorkspaceSettingsZoneFieldProps = {
  api: WorkspaceSettingsForm;
  editable: boolean;
  readOnly: boolean;
  reason: string | null;
  words: WorkspaceSettingsWords;
};

const joined = (...ids: (string | undefined)[]) =>
  ids.filter(Boolean).join(" ") || undefined;

export function WorkspaceSettingsZoneField(
  props: WorkspaceSettingsZoneFieldProps,
) {
  const { api, editable, readOnly, reason, words } = props;
  const text = words.details;
  const warningId = useId();
  const options = useMemo(() => zoneOptions(now()), []);
  const zone = api.values.time_zone;
  const label = `${zone} · ${zoneOffset(zone, now())}`;
  const warning = api.zoneChanged ? warningId : undefined;
  const message = api.form.formState.errors.time_zone?.message;
  const help = editable ? text.zoneHelp : (reason ?? text.zoneLocked);
  return (
    <div className="flex flex-col gap-field">
      <Field
        label={text.zone}
        help={help}
        error={problemText(message, words.problems)}
      >
        {(control) =>
          editable ? (
            <Controller
              control={api.form.control}
              name="time_zone"
              render={({ field }) => (
                <Select
                  {...control}
                  aria-describedby={joined(
                    control["aria-describedby"],
                    warning,
                  )}
                  options={options}
                  value={field.value}
                  placeholder={text.zonePlaceholder}
                  disabled={readOnly}
                  onValueChange={field.onChange}
                />
              )}
            />
          ) : (
            <Input {...control} value={label} readOnly />
          )
        }
      </Field>
      {api.zoneChanged ? (
        <p
          id={warningId}
          className="flex items-start gap-2 text-meta text-text"
        >
          <Icon
            glyph={triangleAlertGlyph}
            className="mt-icon-nudge shrink-0 text-warning"
          />
          {fillTemplate(text.zoneChanged, { zone })}
        </p>
      ) : null}
    </div>
  );
}
// J6's Time zone (J6 §6, §8): a typeahead select for the organisation admin, else read only with its reason, and the change's warning.
