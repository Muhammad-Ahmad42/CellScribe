"use client";

import { Card } from "@/components/ui/card";
import { pluralTemplate, type ZoneClock } from "@/lib/format";

import type { DevicesRead } from "../hooks/use-devices";
import { deviceView } from "../lib/devices-view";
import { DevicesBody, type DevicesBodyProps } from "./devices-body";

type DevicesPanelProps = Omit<
  DevicesBodyProps,
  "resource" | "rows" | "more" | "onRetry" | "onMore"
> & { clock: ZoneClock; read: DevicesRead };

export function DevicesPanel({ clock, read, ...rest }: DevicesPanelProps) {
  const { resource, more } = read;
  const list = resource.data;
  const rows = (list?.rows ?? []).map((row) =>
    deviceView(row, clock, rest.words),
  );
  return (
    <Card
      padding="none"
      className="flex flex-col overflow-hidden"
      aria-busy={resource.status === "loading" || undefined}
    >
      <DevicesBody
        {...rest}
        {...{ resource, rows, more }}
        onRetry={read.retry}
        onMore={read.showMore}
      />
      <p role="status" className="sr-only">
        {list ? pluralTemplate(rest.words.count, list.total) : ""}
      </p>
    </Card>
  );
}
// J16's card frame (J16 §4): the body, and the one polite line with the count of devices.
