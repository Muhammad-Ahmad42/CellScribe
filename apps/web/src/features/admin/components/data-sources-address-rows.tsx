"use client";

import { IconButton } from "@/components/ui/icon-button";
import { copyGlyph } from "@/components/ui/icons";
import { RuleRow } from "@/components/ui/rule-row";

import { useDataSourcesCopy } from "../hooks/use-data-sources-copy";
import { dayTime } from "../lib/data-sources-view";
import type { DataSourcesWords } from "../lib/data-sources-words";
import type { Source } from "../schemas/data-sources-schema";
import { ROW_CLASS } from "./data-sources-file-rows";

type AddressRowsProps = {
  mailbox: NonNullable<Source["mailbox"]>;
  zone: string;
  words: DataSourcesWords;
};

export function DataSourcesAddressRows(props: AddressRowsProps) {
  const { mailbox, zone, words } = props;
  const copy = useDataSourcesCopy(words.mailbox);
  const received = mailbox.last_received_at;
  const address = (
    <span className="flex items-center justify-end gap-1">
      <span className="wrap-anywhere">{mailbox.address}</span>
      <IconButton
        size="sm"
        icon={copyGlyph}
        label={words.mailbox.copy}
        onClick={() => void copy(mailbox.address)}
      />
    </span>
  );
  return (
    <>
      <RuleRow
        described
        className={ROW_CLASS}
        item={words.mailbox.address}
        approver={address}
      />
      <RuleRow
        described
        className={ROW_CLASS}
        item={words.mailbox.lastEmail}
        approver={
          <span className="tabular-nums">
            {received ? dayTime(received, zone) : words.rows.noFile}
          </span>
        }
      />
    </>
  );
}
// The mailbox's "Address" row with "Copy the address", and its "Last email" in the workspace's zone (J7 §8).
