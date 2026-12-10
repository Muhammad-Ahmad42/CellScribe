import type { AccessWords } from "@/components/feedback/access-words";
import { causeLine } from "@/components/feedback/access-words";
import { Banner } from "@/components/ui/banner";
import { circleXGlyph, triangleAlertGlyph } from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";

import type { ExportStatus } from "../lib/export-status";
import type { ReportsWords } from "../lib/reports-words";
import type { ReportFormat } from "../schemas/report-schema";

type ExportBannerProps = {
  id: string;
  status: ExportStatus;
  format: ReportFormat;
  words: ReportsWords["export"];
  access: AccessWords;
};

export function ExportBanner({
  id,
  status,
  format,
  words,
  access,
}: ExportBannerProps) {
  if (status.kind === "idle" || status.kind === "sending") return null;
  if (status.kind === "rate_limited") {
    const line = fillTemplate(words.rateLimited, {
      seconds: String(status.seconds),
    });
    return (
      <Banner id={id} tone="warning" icon={triangleAlertGlyph} role="alert">
        <strong className="font-semibold">{line}</strong>
      </Banner>
    );
  }
  const lead = status.kind === "failed" && (
    <strong className="font-semibold">
      {format === "xlsx" ? words.failedExcel : words.failedPdf}
    </strong>
  );
  const text =
    status.kind === "failed"
      ? causeLine(status.error, access)
      : {
          too_large: words.tooLarge,
          not_found: words.notFound,
          forbidden: words.forbidden,
        }[status.kind];
  return (
    <Banner id={id} tone="critical" icon={circleXGlyph} role="alert">
      {lead} {text}
    </Banner>
  );
}
// O9's banner slot (O9 §8): a failed export with its cause, too large, gone or not allowed in critical, rate limited in warning.
