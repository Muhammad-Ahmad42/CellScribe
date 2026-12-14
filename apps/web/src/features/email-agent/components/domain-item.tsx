import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { circleAlertGlyph, xGlyph } from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";

import type { AgentSettingsWords } from "../lib/agent-settings-words";

type DomainItemProps = {
  domain: string;
  words: AgentSettingsWords["agent"];
  error?: string;
  allowed: boolean;
  reasonId?: string;
  onRemove: () => void;
};

export function DomainItem(props: DomainItemProps) {
  const { domain, words, error, allowed, reasonId, onRemove } = props;
  const messageId = `${domain}-problem`;
  return (
    <li className="flex flex-col gap-field">
      <span
        className={`inline-flex h-control-sm items-center gap-2 rounded-full border bg-surface-1 ps-3 text-label text-text ${
          error ? "border-critical" : "border-border-strong"
        }`}
      >
        {domain}
        <IconButton
          icon={xGlyph}
          size="sm"
          label={fillTemplate(words.domainRemove, { domain })}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? messageId : reasonId}
          aria-disabled={allowed ? undefined : true}
          onClick={allowed ? onRemove : undefined}
        />
      </span>
      {error ? (
        <span
          id={messageId}
          className="flex items-start gap-field-error text-meta text-critical"
        >
          <Icon glyph={circleAlertGlyph} />
          {error}
        </span>
      ) : null}
    </li>
  );
}
// One company domain of J10's Agent tab (J10 §4): the host name with a labelled remove button, its refusal under it.
