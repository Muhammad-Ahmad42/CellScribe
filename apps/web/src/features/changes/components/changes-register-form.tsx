"use client";

import { useId } from "react";

import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { circleAlertGlyph } from "@/components/ui/icons";

import {
  type ChangesRegisterConfig,
  useChangesRegister,
} from "../hooks/use-changes-register";
import type { RegisterField } from "../schemas/changes-register-schema";
import { ChangesDetailFields } from "./changes-detail-fields";
import { ChangesWhatFields } from "./changes-what-fields";
import { ChangesWhenFields } from "./changes-when-fields";

const PHONE = "max-tablet:w-full";

export function ChangesRegisterForm(props: ChangesRegisterConfig) {
  const { words } = props;
  const titleId = useId();
  const register = useChangesRegister(props);
  const { api, send, field } = register;
  const { errors } = api.form.formState;
  const errorOf = (name: RegisterField) => errors[name]?.message;
  const shared = { register, words, errorOf };
  const { form, failed } = words;
  return (
    <Card asChild padding="side">
      <form
        noValidate
        data-changes-register
        aria-labelledby={titleId}
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          void send.submit();
        }}
      >
        <div className="flex flex-col gap-stack-text">
          <h2 id={titleId} className="text-card-heading">
            {form.title}
          </h2>
          <p className="text-secondary text-text-muted">{form.line}</p>
        </div>
        {send.cause ? (
          <Banner tone="critical" icon={circleAlertGlyph} role="alert">
            <strong>{failed.lead}</strong> {send.cause} {failed.kept}
          </Banner>
        ) : null}
        <ChangesWhatFields {...shared} />
        <ChangesWhenFields {...shared} />
        <ChangesDetailFields {...shared} />
        <div className="flex flex-wrap justify-end gap-2 max-tablet:flex-col-reverse">
          <Button
            type="button"
            kind="tertiary"
            className={PHONE}
            onClick={() => void register.cancel()}
          >
            {form.cancel}
          </Button>
          <Button
            type="submit"
            kind="primary"
            className={PHONE}
            loading={send.busy}
          >
            {form.submit}
          </Button>
        </div>
        {field ? (
          <p className="text-meta text-text-muted">{form.fieldLine}</p>
        ) : null}
        <p role="status" className="sr-only">
          {register.heard}
        </p>
      </form>
    </Card>
  );
}
// D9's register form (D9 §4, §7, §8): the card with its title, the failure banner, the fields, Cancel and "Register change".
