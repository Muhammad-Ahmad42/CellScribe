import type { AuditWords } from "../lib/audit-words";
import type { AuditEventDetail } from "../schemas/audit-schema";
import { AuditDlRow } from "./audit-dl-row";
import { AuditEventSection } from "./audit-event-section";
import { AuditHashLine } from "./audit-hash-line";

type AuditEventProofProps = { detail: AuditEventDetail; words: AuditWords };

type Pair = [string, string | null];

const present = (pairs: Pair[]) =>
  pairs.filter((pair): pair is [string, string] => Boolean(pair[1]));

export function AuditEventProof({ detail, words }: AuditEventProofProps) {
  const copy = words.drawer;
  const { versions: v, hashes: h } = detail;
  const versions = v
    ? present([
        [copy.rules, v.rules],
        [copy.model, v.model],
        [copy.prompt, v.prompt],
        [copy.toolSchemas, v.tool_schemas],
      ])
    : [];
  const hashes = h
    ? present([
        [copy.inputFile, h.input_file],
        [copy.email, h.email],
        [copy.prompt, h.prompt],
        [copy.output, h.output],
      ])
    : [];
  return (
    <>
      {versions.length ? (
        <AuditEventSection title={copy.versions}>
          {versions.map(([label, value]) => (
            <AuditDlRow key={label} label={label}>
              <span className="font-mono text-code">{value}</span>
            </AuditDlRow>
          ))}
        </AuditEventSection>
      ) : null}
      {hashes.length ? (
        <AuditEventSection title={copy.hashes}>
          {hashes.map(([label, value]) => (
            <AuditHashLine
              key={label}
              label={label}
              spoken={label.toLowerCase()}
              hash={value}
              words={words}
            />
          ))}
        </AuditEventSection>
      ) : null}
    </>
  );
}
// The drawer's proof (J14 §4.3): "Versions" with each version in code text and "Hashes" with copy buttons, each only when present.
