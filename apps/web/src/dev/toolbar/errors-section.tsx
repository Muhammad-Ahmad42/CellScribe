"use client";

import { Button } from "@/components/ui/button";
import { clearReportedErrors } from "@/lib/errors";

import type { ToolbarWords } from "./toolbar-words";
import { useReportedErrors } from "./use-mock-controls";

export function ErrorsSection({ words }: { words: ToolbarWords }) {
  const reports = useReportedErrors();
  return (
    <section className="flex flex-col gap-2">
      <h3 className="m-0 text-label tracking-label text-text-muted">
        {words.sections.errors}
      </h3>
      {reports.length === 0 ? (
        <p className="m-0 text-meta text-text-muted">{words.noErrors}</p>
      ) : (
        <ol className="m-0 flex list-none flex-col gap-1 p-0 text-meta">
          {reports.map((report) => (
            <li key={report.key} className="flex flex-wrap gap-x-2">
              <span className="font-mono text-text-muted">{report.kind}</span>
              <span className="text-text">{report.title}</span>
              {report.traceId ? (
                <span className="font-mono text-text-muted">
                  {report.traceId}
                </span>
              ) : null}
            </li>
          ))}
        </ol>
      )}
      {reports.length ? (
        <Button
          size="sm"
          kind="tertiary"
          className="self-start"
          onClick={clearReportedErrors}
        >
          {words.clearErrors}
        </Button>
      ) : null}
    </section>
  );
}
// The toolbar's list of errors reported through lib/errors: kind, title and trace ID, newest first, with a way to clear it.
