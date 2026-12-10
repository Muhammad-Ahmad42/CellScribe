"use client";

import { useState } from "react";

import { DockedPanel } from "@/components/overlays/docked-panel";
import { Button } from "@/components/ui/button";

type DockDemoProps = {
  start: boolean;
  words: Record<
    "title" | "summary" | "expand" | "collapse" | "close" | "body" | "action",
    string
  >;
};

export function DockDemo({ start, words }: DockDemoProps) {
  const [expanded, setExpanded] = useState(start);
  return (
    <DockedPanel
      title={words.title}
      summary={words.summary}
      expanded={expanded}
      onExpandedChange={setExpanded}
      expandLabel={words.expand}
      collapseLabel={words.collapse}
      closeLabel={words.close}
      onClose={() => setExpanded(false)}
      footer={<Button size="sm">{words.action}</Button>}
    >
      <p className="text-secondary">{words.body}</p>
    </DockedPanel>
  );
}
// A stateful DockedPanel for the additions page.
