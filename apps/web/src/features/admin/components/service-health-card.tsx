"use client";

import type { ReactNode } from "react";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { appError } from "@/lib/errors";

import type { PillSpec } from "../lib/service-health-pills";
import { ServiceHealthPill } from "./service-health-pill";

type HealthPart = { status: "ok" | "unavailable"; trace_id: string | null };

type ServiceHealthCardProps = {
  title: string;
  part: HealthPart;
  pill: PillSpec | null;
  errorTitle: string;
  access: PartErrorWords;
  onRetry: () => void;
  wide?: boolean;
  children: ReactNode;
};

export function ServiceHealthCard(props: ServiceHealthCardProps) {
  const { title, part, pill, errorTitle, access, onRetry, wide } = props;
  const failed = part.status === "unavailable";
  const error = appError("unavailable", {
    traceId: part.trace_id,
    cause: "timeout",
  });
  return (
    <Card
      asChild
      padding="screen"
      className={wide ? "flex flex-col gap-3" : "flex flex-col gap-card-tight"}
    >
      <section aria-label={title}>
        <CardHead title={title} level={wide ? 2 : 3} className="flex-wrap">
          {pill && !failed ? <ServiceHealthPill spec={pill} /> : null}
        </CardHead>
        {failed ? (
          <PartError
            nested
            title={errorTitle}
            error={error}
            access={access}
            onRetry={onRetry}
          />
        ) : (
          props.children
        )}
      </section>
    </Card>
  );
}
// One J21 health card (J21 §4.1): its title and pill, its body, or its own error with the reference when the part didn't answer.
