"use client";

import { useId } from "react";

import { Card } from "@/components/ui/card";
import { Table } from "@/components/ui/table";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { fillTemplate, type ZoneClock, zoneOffset } from "@/lib/format";

import { fileViewOf } from "../lib/load-health-file-view";
import type { LoadHealthWords } from "../lib/load-health-words";
import type { LoadHealth } from "../schemas/load-health-schema";
import { LoadHealthFileCard } from "./load-health-file-card";
import { LoadHealthFileRow } from "./load-health-file-row";
import { LoadHealthReplace } from "./load-health-replace";

type LoadHealthFilesProps = {
  workspaceId: string;
  load: LoadHealth;
  period: string;
  clock: ZoneClock;
  words: LoadHealthWords;
};

export function LoadHealthFiles(props: LoadHealthFilesProps) {
  const { workspaceId, load, period, clock, words } = props;
  const titleId = useId();
  const { files } = words;
  const { columns } = files;
  const allowed = load.allowed_actions.includes("replace");
  const reason =
    load.withheld_actions.find((each) => each.action === "replace")?.reason ??
    null;
  const hint = fillTemplate(files.hint, {
    zone: clock.zone,
    offset: zoneOffset(clock.zone, clock.now).replace("UTC", ""),
  });
  const views = load.files.map((file) => fileViewOf(file, clock, words));
  const actionOf = (view: (typeof views)[number], block: boolean) =>
    view.replaceLoadId ? (
      <LoadHealthReplace
        {...{ workspaceId, period, allowed, reason, block }}
        fileName={view.name}
        loadId={view.replaceLoadId}
        words={words.replace}
      />
    ) : null;
  const head = (
    <>
      <TableHeadCell className="ps-card-inline">{columns.file}</TableHeadCell>
      <TableHeadCell>{columns.received}</TableHeadCell>
      <TableHeadCell numeric>{columns.rows}</TableHeadCell>
      <TableHeadCell numeric>{columns.slashZero}</TableHeadCell>
      <TableHeadCell numeric>{columns.nil}</TableHeadCell>
      <TableHeadCell numeric>{columns.health}</TableHeadCell>
      <TableHeadCell>{columns.state}</TableHeadCell>
      <TableHeadCell>
        <VisuallyHidden>{columns.actions}</VisuallyHidden>
      </TableHeadCell>
    </>
  );
  return (
    <Card asChild padding="none" className="flex flex-col overflow-hidden">
      <section aria-labelledby={titleId}>
        <div className="flex flex-col ps-card-inline pe-4 pt-card-head-start pb-3">
          <h2 id={titleId} className="text-card-heading">
            {files.title}
          </h2>
          <span className="text-meta text-text-muted">{hint}</span>
        </div>
        <Table
          framed={false}
          stickyHead
          caption={files.caption}
          minWidth="issues-table"
          head={head}
          className="max-tablet:hidden"
        >
          {views.map((view) => (
            <LoadHealthFileRow
              key={view.key}
              file={view}
              dash={words.summary.dash}
              action={actionOf(view, false)}
            />
          ))}
        </Table>
        <ul className="flex flex-col gap-2 px-4 pb-4 tablet:hidden">
          {views.map((view) => (
            <li key={view.key}>
              <LoadHealthFileCard
                file={view}
                words={files}
                dash={words.summary.dash}
                action={actionOf(view, true)}
              />
            </li>
          ))}
        </ul>
      </section>
    </Card>
  );
}
// E4's Files table (E4 §4, §10): a table frame with its title and zone hint, one row per file; cards under it on a phone.
