"use client";

import { Card } from "@/components/ui/card";

import { type SitesBodyProps, SitesBodyContent } from "./sites-body-content";

export function SitesBody(props: SitesBodyProps) {
  const { resource } = props.cells;
  const busy = resource.status === "loading" && !resource.data;
  return (
    <Card
      padding="none"
      className="overflow-hidden"
      aria-busy={busy || undefined}
    >
      <SitesBodyContent {...props} />
    </Card>
  );
}
// J9's table card (J9 §4.6): the frame, clipped, busy while the first page loads.
