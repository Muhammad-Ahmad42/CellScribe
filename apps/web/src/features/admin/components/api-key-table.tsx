"use client";

import { Tooltip } from "@/components/overlays/tooltip";
import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";
import { displayName, fillTemplate } from "@/lib/format";

import { createdText } from "../lib/api-keys-view";
import type { IntegrationsWords } from "../lib/integrations-words";
import type { ApiKey } from "../schemas/api-keys-schema";
import { ApiKeyExpiry } from "./api-key-expiry";
import { ApiKeyRevokeButton } from "./api-key-revoke-button";
import { ApiKeyScopes } from "./api-key-scopes";

type ApiKeyTableProps = {
  keys: ApiKey[];
  workspaceName: string;
  zone: string;
  words: IntegrationsWords["keys"];
  onRevoke: (key: ApiKey) => void;
};

export function ApiKeyTable(props: ApiKeyTableProps) {
  const { keys, workspaceName, zone, words, onRevoke } = props;
  const head = [words.name, words.scopes, words.expires, words.created]
    .map((label) => <TableHeadCell key={label}>{label}</TableHeadCell>)
    .concat(
      <TableHeadCell key="actions">
        <span className="sr-only">{words.actions}</span>
      </TableHeadCell>,
    );
  return (
    <Table
      minWidth="card-table"
      caption={fillTemplate(words.caption, { workspace: workspaceName })}
      head={head}
      className="max-tablet:hidden"
    >
      {keys.map((key) => {
        const name = displayName(key.name);
        return (
          <TableRow key={key.id}>
            <TableCell header className="max-w-approval-text">
              <Tooltip content={name} describes>
                <span
                  tabIndex={0}
                  className="block truncate font-semibold focus-visible:focus-ring"
                >
                  {name}
                </span>
              </Tooltip>
            </TableCell>
            <TableCell>
              <ApiKeyScopes scopes={key.scopes} />
            </TableCell>
            <TableCell className="whitespace-normal">
              <ApiKeyExpiry keyRow={key} zone={zone} words={words} />
            </TableCell>
            <TableCell className="whitespace-normal text-text-muted">
              {createdText(key, zone, words)}
            </TableCell>
            <TableCell>
              <ApiKeyRevokeButton
                keyRow={key}
                words={words}
                onRevoke={onRevoke}
              />
            </TableCell>
          </TableRow>
        );
      })}
    </Table>
  );
}
// J15's key table (J15 §4.7): name, scopes, expiry, who created it and when, and Revoke, in a scrolling card frame.
