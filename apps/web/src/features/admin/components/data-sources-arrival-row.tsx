"use client";

import { useRef, useState } from "react";

import { ActionButton } from "@/components/ui/action-button";
import { RuleRow } from "@/components/ui/rule-row";

import { actionLook } from "../lib/data-sources-actions";
import type { DataSourcesWords } from "../lib/data-sources-words";
import type { Source } from "../schemas/data-sources-schema";
import { DataSourcesArrivalForm } from "./data-sources-arrival-form";
import { ROW_CLASS } from "./data-sources-file-rows";

type ArrivalRowProps = {
  source: Source;
  words: DataSourcesWords;
  onSave: (source: Source, time: string) => Promise<boolean>;
};

export function DataSourcesArrivalRow({
  source,
  words,
  onSave,
}: ArrivalRowProps) {
  const [editing, setEditing] = useState(false);
  const change = useRef<HTMLButtonElement>(null);
  const look = actionLook(source, "set_usual_arrival", words);
  const close = () => {
    setEditing(false);
    requestAnimationFrame(() => change.current?.focus());
  };
  const value = editing ? (
    <DataSourcesArrivalForm
      initial={source.usual_arrival ?? ""}
      words={words}
      onCancel={close}
      onSave={async (time) => {
        if (await onSave(source, time)) close();
      }}
    />
  ) : (
    <span className="flex items-center justify-end gap-2">
      <span className="tabular-nums">
        {source.usual_arrival ?? words.rows.notSet}
      </span>
      <ActionButton
        ref={change}
        kind="tertiary"
        size="sm"
        className="-me-3"
        allowed={look.allowed}
        reason={look.reason}
        onClick={() => setEditing(true)}
      >
        {words.arrival.change}
      </ActionButton>
    </span>
  );
  return (
    <RuleRow
      described
      className={ROW_CLASS}
      item={words.rows.usualArrival}
      approver={value}
    />
  );
}
// The mailbox's "Usual arrival" row (J7 §7): the time with "Change", which turns into a time Input with Save and Cancel.
