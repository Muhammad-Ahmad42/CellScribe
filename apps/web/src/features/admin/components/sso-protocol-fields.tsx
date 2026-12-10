"use client";

import { Controller } from "react-hook-form";

import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

import type { SsoForm } from "../hooks/use-sso-form";
import { problemText } from "../lib/sso-text";
import type { SsoWords } from "../lib/sso-words";
import { SsoSecretField } from "./sso-secret-field";

type SsoProtocolFieldsProps = {
  api: SsoForm;
  secretSet: boolean;
  words: SsoWords;
};

export function SsoProtocolFields(props: SsoProtocolFieldsProps) {
  const { api, secretSet, words } = props;
  const text = words.connection;
  const oidc = api.values.protocol === "oidc";
  const { errors } = api.form.formState;
  const options = [
    { value: "oidc", label: "OIDC" },
    { value: "saml", label: "SAML" },
  ];
  return (
    <>
      <Field label={text.protocol}>
        {(control) => (
          <Controller
            control={api.form.control}
            name="protocol"
            render={({ field }) => (
              <Select
                {...control}
                options={options}
                value={field.value}
                onValueChange={field.onChange}
              />
            )}
          />
        )}
      </Field>
      <Field
        label={oidc ? text.issuer : text.metadata}
        error={problemText(errors.provider_url?.message, words)}
      >
        {(control) => (
          <Input
            {...control}
            {...api.form.register("provider_url")}
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
          />
        )}
      </Field>
      {oidc ? (
        <>
          <Field
            label={text.clientId}
            error={problemText(errors.client_id?.message, words)}
          >
            {(control) => (
              <Input
                {...control}
                {...api.form.register("client_id")}
                autoComplete="off"
                spellCheck={false}
              />
            )}
          </Field>
          <SsoSecretField {...{ api, secretSet, words }} />
        </>
      ) : null}
    </>
  );
}
// J5's connection fields (J5 §6.1): the protocol, the issuer or metadata address, and for OIDC the client ID and secret.
