"use client";

import { useEffect, useId, useRef } from "react";

import { BannerGround } from "@/components/feedback/banner-ground";
import { FreshCheckBanner } from "@/components/feedback/fresh-check-banner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

import type { CreateRequest } from "../hooks/use-api-key-writes";
import { useCreateKeyForm } from "../hooks/use-create-key-form";
import { useCreateKeySubmit } from "../hooks/use-create-key-submit";
import { useFreshKeep } from "../hooks/use-fresh-keep";
import type { IntegrationsWords } from "../lib/integrations-words";
import type { ApiKeyScope } from "../schemas/api-keys-schema";
import { CreateKeyFields } from "./create-key-fields";

type CreateKeyPanelProps = {
  scopes: ApiKeyScope[];
  today: string;
  maxDays: number;
  words: IntegrationsWords["create"];
  mfa: IntegrationsWords["mfa"];
  onCreate: (request: CreateRequest) => Promise<boolean>;
  onClose: () => void;
};

export function CreateKeyPanel(props: CreateKeyPanelProps) {
  const { scopes, today, maxDays, words, mfa, onCreate, onClose } = props;
  const nameId = useId();
  const frame = useRef<HTMLFormElement>(null);
  const methods = useCreateKeyForm(words, { today, maxDays });
  const check = useFreshKeep("admin.integrations.key", methods, []);
  const onFresh = () => check.setFresh(true);
  const onSubmit = useCreateKeySubmit({ methods, onCreate, onClose, onFresh });
  const { isSubmitting } = methods.formState;
  useEffect(() => {
    frame.current?.querySelector<HTMLElement>("input")?.focus();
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
          {words.panel}
        </h3>
        {check.fresh ? (
          <BannerGround>
            <FreshCheckBanner words={mfa} onVerify={check.verify} />
          </BannerGround>
        ) : null}
        <CreateKeyFields methods={methods} scopes={scopes} words={words} />
        <div className="flex flex-wrap gap-2 max-tablet:*:w-full">
          <Button
            type="submit"
            kind="primary"
            loading={isSubmitting}
            disabled={isSubmitting}
          >
            {words.submit}
          </Button>
          <Button kind="tertiary" onClick={onClose}>
            {words.cancel}
          </Button>
        </div>
      </form>
    </Card>
  );
}
// The create panel (J15 §4.7): name, scopes and expiry, Create key and Cancel; the input is kept, and the guard holds while it differs.
