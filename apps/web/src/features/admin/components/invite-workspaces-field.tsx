import { useId } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";

import type { MembershipOptions } from "../schemas/invitation-schema";
import { InviteFieldError } from "./invite-field-error";

type InviteWorkspacesFieldProps = {
  label: string;
  options: MembershipOptions | null;
  loading: boolean;
  chosen: readonly string[];
  disabled: boolean;
  error?: string;
  onChange: (chosen: string[]) => void;
};

export function InviteWorkspacesField(props: InviteWorkspacesFieldProps) {
  const { label, options, loading, chosen, disabled, error, onChange } = props;
  const messageId = `${useId()}-message`;
  const toggle = (id: string, on: boolean) =>
    onChange(on ? [...chosen, id] : chosen.filter((each) => each !== id));
  return (
    <fieldset
      aria-busy={loading || undefined}
      className="flex min-w-0 flex-col gap-field"
    >
      <legend className="mb-field text-label tracking-label text-text">
        {label}
      </legend>
      {loading ? (
        <>
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-6 w-3/5" />
        </>
      ) : (
        <div className="flex flex-wrap gap-x-3">
          {(options?.workspaces ?? []).map(({ id, name }, index) => (
            <Checkbox
              key={id}
              label={name}
              className="pointer-coarse:min-h-control-touch"
              checked={chosen.includes(id)}
              disabled={disabled}
              aria-invalid={error && index === 0 ? true : undefined}
              aria-describedby={error && index === 0 ? messageId : undefined}
              onChange={(event) => toggle(id, event.target.checked)}
            />
          ))}
        </div>
      )}
      {error ? <InviteFieldError id={messageId} message={error} /> : null}
    </fieldset>
  );
}
// O12's "Workspaces" (O12 §4): one native checkbox per workspace, wrapping; the first carries the group's error for its screen reader.
