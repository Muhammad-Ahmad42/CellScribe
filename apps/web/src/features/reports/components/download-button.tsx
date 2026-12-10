"use client";

import { Button } from "@/components/ui/button";
import { downloadGlyph } from "@/components/ui/icons";

import type { ReportFormat } from "../schemas/report-schema";

type DownloadButtonProps = {
  format: ReportFormat;
  label: string;
  name: string;
  pending: ReportFormat | null;
  size?: "sm" | "md";
  className?: string;
  onDownload: (format: ReportFormat) => void;
};

export function DownloadButton({
  format,
  label,
  name,
  pending,
  size = "sm",
  className,
  onDownload,
}: DownloadButtonProps) {
  const busy = pending === format;
  return (
    <Button
      kind="secondary"
      size={size}
      icon={downloadGlyph}
      loading={busy}
      aria-label={label === name ? undefined : name}
      className={className}
      onClick={() => {
        if (!busy) onDownload(format);
      }}
    >
      {label}
    </Button>
  );
}
// A report's download button (D1 §7, E6 §7): secondary with the download icon, which spins while its file is fetched.
