"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

import type { KnowledgeAdd } from "../hooks/use-knowledge-add";
import type { KnowledgeWords } from "../lib/knowledge-words";
import { KnowledgeAddFields } from "./knowledge-add-fields";

type KnowledgeAddPanelProps = {
  words: KnowledgeWords;
  add: KnowledgeAdd;
  onClose: () => void;
};

export function KnowledgeAddPanel({
  words,
  add,
  onClose,
}: KnowledgeAddPanelProps) {
  const busy = add.progress !== null;
  const cancel = () => {
    add.cancel();
    onClose();
  };
  return (
    <Card
      asChild
      padding="screen"
      tone="tint"
      edge="primary"
      className="flex flex-col gap-4"
    >
      <form
        aria-label={words.form.title}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void add.submit();
        }}
      >
        <KnowledgeAddFields words={words} add={add} />
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" kind="primary" loading={busy}>
            {words.form.submit}
          </Button>
          <Button kind="tertiary" disabled={busy} onClick={cancel}>
            {words.form.cancel}
          </Button>
        </div>
      </form>
    </Card>
  );
}
// D12's add panel (D12 §4, Q3): an inline card with the three fields, "Add document" and "Cancel".
