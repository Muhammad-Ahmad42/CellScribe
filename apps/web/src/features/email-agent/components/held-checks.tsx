import { Pill } from "@/components/ui/pill";
import { fillTemplate } from "@/lib/format";

import { checkPills } from "../lib/held-checks";
import type { QuarantineWords } from "../lib/quarantine-words";
import type { QuarantinedEmail } from "../schemas/quarantine-schema";

type HeldChecksProps = { email: QuarantinedEmail; words: QuarantineWords };

export function HeldChecks({ email, words }: HeldChecksProps) {
  const results = email.checks.authentication.results;
  const line = results
    ? fillTemplate(words.checks.authLine, { ...results })
    : null;
  return (
    <section className="flex flex-col gap-2">
      <h4 className="text-label tracking-label text-text-muted">
        {words.panel.checks}
      </h4>
      <div className="flex flex-wrap gap-mark-row">
        {checkPills(email, words).map(({ key, tone, icon, label }) => (
          <Pill key={key} tone={tone} icon={icon}>
            {label}
          </Pill>
        ))}
      </div>
      {line ? (
        <span className="font-mono text-code text-text-muted">{line}</span>
      ) : null}
    </section>
  );
}
// The Checks section of the panel (F7 §4.2): the gate-check Pills, and the raw SPF, DKIM and DMARC results as a mono line in Mist.
