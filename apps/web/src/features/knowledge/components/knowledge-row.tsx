"use client";

import { useId, useState } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { TableCell } from "@/components/ui/table-cell";
import { TableRow } from "@/components/ui/table-row";

import type { DocumentView } from "../lib/knowledge-view";
import type { KnowledgeWords } from "../lib/knowledge-words";
import { KnowledgeCitations } from "./knowledge-citations";
import { KnowledgeDisclosure } from "./knowledge-disclosure";
import { KnowledgeDocumentCell } from "./knowledge-document-cell";

type KnowledgeRowProps = {
  workspaceId: string;
  view: DocumentView;
  words: KnowledgeWords;
  access: AccessWords;
};

export function KnowledgeRow(props: KnowledgeRowProps) {
  const { workspaceId, view, words, access } = props;
  const [open, setOpen] = useState(false);
  const panel = useId();
  const cited = view.citedNone ? "text-text-muted" : "tabular-nums";
  return (
    <>
      <TableRow data-knowledge-row={view.id}>
        <TableCell className="max-w-(--container-stat-grid) py-3 ps-card-inline whitespace-normal">
          <KnowledgeDocumentCell view={view} words={words} folded />
        </TableCell>
        <TableCell
          title={view.addedTip ?? undefined}
          className="max-desktop:hidden"
        >
          {view.added}
        </TableCell>
        <TableCell className={`${cited} max-laptop:hidden`}>
          {view.cited}
        </TableCell>
        <TableCell className="pe-3 text-end">
          <KnowledgeDisclosure
            open={open}
            controls={panel}
            openLabel={words.row.open}
            closeLabel={words.row.close}
            onToggle={() => setOpen((held) => !held)}
          />
        </TableCell>
      </TableRow>
      {open ? (
        <tr id={panel}>
          <td
            colSpan={4}
            className="border-b border-border px-card-inline py-3"
          >
            <KnowledgeCitations
              workspaceId={workspaceId}
              documentId={view.id}
              words={words}
              access={access}
            />
          </td>
        </tr>
      ) : null}
    </>
  );
}
// One document's row in D12's table (D12 §4): the document, added, cited in, and a disclosure that opens its citations beneath.
