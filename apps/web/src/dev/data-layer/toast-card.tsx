"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/lib/toasts";

import type { DataWords } from "./data-words";

export function ToastCard({ words }: { words: DataWords["toast"] }) {
  const { show } = useToast();
  return (
    <Card padding="screen" className="flex flex-col items-start gap-3">
      <h2 className="m-0 text-label tracking-label text-text-muted">
        {words.heading}
      </h2>
      <Button
        size="sm"
        onClick={() => show({ tone: "status", message: words.message })}
      >
        {words.show}
      </Button>
    </Card>
  );
}
// The data page's toast example: one button that shows a status toast through the root toaster.
