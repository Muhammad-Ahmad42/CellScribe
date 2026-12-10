"use client";

import { useId } from "react";
import { Controller } from "react-hook-form";

import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { Switch } from "@/components/ui/switch";

import type { SsoForm } from "../hooks/use-sso-form";
import type { SsoWords } from "../lib/sso-words";
import type { SsoSettings } from "../schemas/sso-schema";
import { SsoDomainsField } from "./sso-domains-field";
import { SsoProtocolFields } from "./sso-protocol-fields";
import { SsoRedirectField } from "./sso-redirect-field";

type SsoConnectionCardProps = {
  api: SsoForm;
  settings: SsoSettings;
  words: SsoWords;
};

export function SsoConnectionCard(props: SsoConnectionCardProps) {
  const { api, settings, words } = props;
  const text = words.connection;
  const titleId = useId();
  const switchId = useId();
  return (
    <Card asChild padding="screen" className="flex flex-col gap-4">
      <section aria-labelledby={titleId}>
        <CardHead title={<span id={titleId}>{text.title}</span>} />
        <div className="flex items-center justify-between gap-3">
          <label htmlFor={switchId} className="text-label text-text">
            {text.enabled}
          </label>
          <Controller
            control={api.form.control}
            name="enabled"
            render={({ field }) => (
              <Switch
                id={switchId}
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            )}
          />
        </div>
        <SsoProtocolFields
          api={api}
          secretSet={settings.secret_set}
          words={words}
        />
        <SsoRedirectField address={settings.redirect_url} words={words} />
        <SsoDomainsField api={api} words={words} />
      </section>
    </Card>
  );
}
// J5's "Company sign-in" card (J5 §4): the switch, the connection fields, the redirect address to allow and the email domains.
