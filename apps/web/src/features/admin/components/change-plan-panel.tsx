"use client";

import { useEffect, useId, useRef } from "react";
import { Controller } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { fillTemplate } from "@/lib/format";

import { useChangePlanForm } from "../hooks/use-change-plan-form";
import type { ChangeRequest } from "../hooks/use-plans-writes";
import type { PlansWords } from "../lib/plans-words";
import type { Subscription } from "../schemas/plans-schema";
import { ChangePlanSummary } from "./change-plan-summary";

type ChangePlanPanelProps = {
  subscription: Subscription;
  zone: string;
  words: PlansWords;
  onChange: (request: ChangeRequest) => Promise<boolean>;
  onClose: () => void;
};

export function ChangePlanPanel(props: ChangePlanPanelProps) {
  const { subscription, zone, words, onChange, onClose } = props;
  const { panel } = words;
  const titleId = useId();
  const frame = useRef<HTMLFormElement>(null);
  const methods = useChangePlanForm(panel, subscription.plan.id);
  const { control, handleSubmit, setError, watch, formState } = methods;
  const offers = subscription.available_plans;
  const chosen = offers.find((offer) => offer.id === watch("plan_id"));
  useEffect(() => {
    frame.current
      ?.querySelector<HTMLElement>("button[role='combobox']")
      ?.focus();
  }, []);
  const send = handleSubmit(async (values) => {
    const offer = offers.find((each) => each.id === values.plan_id);
    const onField = (message: string) => setError("plan_id", { message });
    const request = {
      planId: values.plan_id,
      planName: offer?.name ?? "",
      onField,
    };
    if (await onChange(request)) onClose();
  });
  const label = chosen
    ? fillTemplate(panel.submit, { plan: chosen.name })
    : panel.submitEmpty;
  return (
    <Card padding="screen" tone="tint" nested>
      <form
        ref={frame}
        aria-labelledby={titleId}
        noValidate
        onSubmit={(event) => void send(event)}
        className="flex flex-col gap-4"
      >
        <h3 id={titleId} className="sr-only">
          {panel.title}
        </h3>
        <Field label={panel.newPlan} error={formState.errors.plan_id?.message}>
          {(field) => (
            <Controller
              control={control}
              name="plan_id"
              render={({ field: { value, onChange: set } }) => (
                <Select
                  {...field}
                  options={offers.map((o) => ({ value: o.id, label: o.name }))}
                  value={value || undefined}
                  placeholder={panel.placeholder}
                  onValueChange={set}
                />
              )}
            />
          )}
        </Field>
        {chosen ? (
          <ChangePlanSummary
            offer={chosen}
            zone={zone}
            plan={words.plan}
            words={panel}
          />
        ) : null}
        <div className="flex flex-wrap gap-2 max-tablet:flex-col max-tablet:*:w-full">
          <Button
            type="submit"
            kind="primary"
            loading={formState.isSubmitting}
            disabled={formState.isSubmitting}
          >
            {label}
          </Button>
          <Button kind="tertiary" onClick={onClose}>
            {panel.cancel}
          </Button>
        </div>
      </form>
    </Card>
  );
}
// J18's change panel (J18 §4, §7): the New plan select, the chosen plan's price, cell limit and date, then Change to {plan} or Cancel.
