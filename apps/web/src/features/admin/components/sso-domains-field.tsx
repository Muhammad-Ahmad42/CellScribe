"use client";

import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Tag } from "@/components/ui/tag";

import type { SsoForm } from "../hooks/use-sso-form";
import { problemText } from "../lib/sso-text";
import type { SsoWords } from "../lib/sso-words";
import { domainsOf } from "../schemas/sso-rules";

type SsoDomainsFieldProps = { api: SsoForm; words: SsoWords };

export function SsoDomainsField({ api, words }: SsoDomainsFieldProps) {
  const text = words.connection;
  const domains = domainsOf(api.values.domains);
  const error = problemText(api.form.formState.errors.domains?.message, words);
  return (
    <div className="flex flex-col gap-2">
      <Field label={text.domains} help={text.domainsHelp} error={error}>
        {(control) => (
          <Input
            {...control}
            {...api.form.register("domains")}
            placeholder={text.domainsPlaceholder}
            autoComplete="off"
            spellCheck={false}
          />
        )}
      </Field>
      {domains.length ? (
        <ul aria-label={text.domainsList} className="flex flex-wrap gap-2">
          {domains.map((domain) => (
            <li key={domain}>
              <Tag translate="no">{domain}</Tag>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
// J5's email domains (J5 §6.1, J5-Q1): one field of domains with commas between, and each one shown as a tag below it.
