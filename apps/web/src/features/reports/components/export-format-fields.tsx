"use client";

import { forwardRef, useId } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import { SegmentedControl } from "@/components/ui/segmented-control";

import type { ReportsWords } from "../lib/reports-words";
import type { ReportFormat, ReportTheme } from "../schemas/report-schema";

type ExportFormatFieldsProps = {
  words: ReportsWords["export"];
  format: ReportFormat;
  theme: ReportTheme;
  disabled: boolean;
  onFormat: (format: ReportFormat) => void;
  onTheme: (theme: ReportTheme) => void;
};

const LOOK_INDENT = "ps-[calc(var(--spacing-check-box)+var(--spacing-check))]";

export const ExportFormatFields = forwardRef<
  HTMLFieldSetElement,
  ExportFormatFieldsProps
>(function ExportFormatFields(props, ref) {
  const { words, format, theme, disabled, onFormat, onTheme } = props;
  const name = useId();
  const looks = [
    { value: "light", label: words.light },
    { value: "dark", label: words.dark },
  ];
  const rows = [
    { value: "xlsx", label: words.excel },
    { value: "pdf", label: words.pdf },
  ] as const;
  return (
    <fieldset
      ref={ref}
      disabled={disabled}
      className="m-0 min-w-0 border-0 p-0"
    >
      <legend className="mb-2 p-0 text-label tracking-label">
        {words.format}
      </legend>
      <div className="flex flex-col gap-stack-tight">
        {rows.map((row) => (
          <div key={row.value} className="flex flex-col gap-stack-tight">
            <Checkbox
              type="radio"
              name={name}
              value={row.value}
              label={row.label}
              checked={format === row.value}
              onChange={() => onFormat(row.value)}
              className="min-h-control-sm"
            />
            {row.value === "pdf" && format === "pdf" ? (
              <div className={`flex flex-col gap-stack-tight ${LOOK_INDENT}`}>
                <span className="text-label tracking-label">{words.look}</span>
                <SegmentedControl
                  aria-label={words.look}
                  options={looks}
                  value={theme}
                  onChange={(next) => onTheme(next as ReportTheme)}
                  className="self-start max-tablet:w-full max-tablet:*:flex-1"
                />
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </fieldset>
  );
});
// O9's choices (O9 §4): the Format radios, Excel and PDF, and under PDF the look segments, Light and Dark.
