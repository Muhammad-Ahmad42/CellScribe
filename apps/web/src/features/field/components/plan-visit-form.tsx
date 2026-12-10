"use client";

import { useEffect } from "react";

import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { circleAlertGlyph } from "@/components/ui/icons";

import { usePlanVisit, type PlanVisitConfig } from "../hooks/use-plan-visit";
import type { VisitsFormWords } from "../lib/visits-form-words";
import { PlanVisitFields } from "./plan-visit-fields";
import { PlanVisitTestFields } from "./plan-visit-test-fields";
import { PlanVisitWhenFields } from "./plan-visit-when-fields";
import { PlanVisitWhoField } from "./plan-visit-who-field";

export type PlanVisitFormProps = PlanVisitConfig & {
  formWords: VisitsFormWords;
  onSay: (message: string) => void;
  onCells: (ids: number[]) => void;
};

export function PlanVisitForm(props: PlanVisitFormProps) {
  const { formWords: words, workspaceId, zone, today, onSay, onCells } = props;
  const planning = usePlanVisit({ ...props, words });
  const { send } = planning;
  const cellKey = planning.values.cells.map(({ id }) => id).join(",");
  useEffect(() => {
    onCells(cellKey ? cellKey.split(",").map(Number) : []);
  }, [cellKey, onCells]);
  return (
    <Card asChild padding="screen" className="flex flex-col gap-4">
      <form
        noValidate
        data-visits-form
        aria-labelledby="plan-visit-title"
        onSubmit={(event) => {
          event.preventDefault();
          void send.submit();
        }}
      >
        <div className="flex flex-col gap-stack-text">
          <h2 id="plan-visit-title" className="text-card-heading">
            {words.title}
          </h2>
          <p className="text-meta text-text-muted">{words.line}</p>
        </div>
        {send.banner ? (
          <Banner tone="critical" icon={circleAlertGlyph} role="alert">
            {send.banner}
          </Banner>
        ) : null}
        <PlanVisitFields planning={planning} words={words} onSay={onSay} />
        <PlanVisitWhenFields {...{ planning, words, zone, today }} />
        <PlanVisitWhoField planning={planning} words={words} />
        <PlanVisitTestFields {...{ planning, words, workspaceId }} />
        <div className="flex flex-wrap justify-end gap-2">
          <Button kind="tertiary" onClick={() => void planning.cancel()}>
            {words.cancel}
          </Button>
          <Button kind="primary" type="submit" loading={send.busy}>
            {words.submit}
          </Button>
        </div>
      </form>
    </Card>
  );
}
// The plan form (K13 §4, §7): a card at the top of the list column with its fields, the failure banner and Cancel and "Plan visit".
