"use client";

import { useEffect, useId, useRef } from "react";

import { BannerGround } from "@/components/feedback/banner-ground";
import { FreshCheckBanner } from "@/components/feedback/fresh-check-banner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { fillTemplate } from "@/lib/format";

import { useConnectForm } from "../hooks/use-connect-form";
import { useFreshKeep } from "../hooks/use-fresh-keep";
import { useConnectSubmit } from "../hooks/use-connect-submit";
import type { ConnectRequest } from "../hooks/use-integration-writes";
import type { IntegrationsWords } from "../lib/integrations-words";
import type { IntegrationKindOption } from "../schemas/integrations-schema";
import { ConnectFields } from "./connect-fields";

type ConnectPanelProps = {
  title: string;
  options: readonly IntegrationKindOption[];
  words: IntegrationsWords;
  onConnect: (request: ConnectRequest) => Promise<boolean>;
  onClose: () => void;
};

export function ConnectPanel(props: ConnectPanelProps) {
  const { title, options, words, onConnect, onClose } = props;
  const nameId = useId();
  const frame = useRef<HTMLFormElement>(null);
  const methods = useConnectForm(words.connect, options);
  const check = useFreshKeep("admin.integrations.connect", methods, ["secret"]);
  const onFresh = () => check.setFresh(true);
  const submit = { methods, options, onConnect, onClose, onFresh };
  const onSubmit = useConnectSubmit(submit);
  const { isSubmitting } = methods.formState;
  useEffect(() => {
    frame.current?.querySelector<HTMLElement>("button, input")?.focus();
  }, []);
  return (
    <Card padding="screen" tone="tint" nested>
      <form
        ref={frame}
        aria-labelledby={nameId}
        noValidate
        onSubmit={onSubmit}
        className="flex flex-col gap-4"
      >
        <h3 id={nameId} className="sr-only">
          {fillTemplate(words.connect.panel, { category: title })}
        </h3>
        {check.fresh ? (
          <BannerGround>
            <FreshCheckBanner words={words.mfa} onVerify={check.verify} />
          </BannerGround>
        ) : null}
        <ConnectFields
          methods={methods}
          options={options}
          words={words.connect}
        />
        <div className="flex flex-wrap gap-2 max-tablet:*:w-full">
          <Button
            type="submit"
            kind="primary"
            loading={isSubmitting}
            disabled={isSubmitting}
          >
            {words.connect.submit}
          </Button>
          <Button kind="tertiary" onClick={onClose}>
            {words.connect.cancel}
          </Button>
        </div>
      </form>
    </Card>
  );
}
// The connect panel (J15 §4.6): the kind, its fields, Connect and Cancel; the input is kept, and the guard holds while it differs.
