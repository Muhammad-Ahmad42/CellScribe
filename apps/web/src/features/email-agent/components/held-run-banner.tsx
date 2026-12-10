"use client";

import { Banner } from "@/components/ui/banner";
import { shieldAlertGlyph } from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import type { RunWords } from "../lib/run-words";
import { timedLine } from "../lib/timed-line";
import type { Email } from "../schemas/email-schema";
import { BannerLink } from "./banner-link";
import { TimedText } from "./timed-text";

type HeldRunBannerProps = {
  email: Email;
  words: RunWords;
  zone: string;
  workspaceId: string;
};

export function HeldRunBanner(props: HeldRunBannerProps) {
  const { email, words, zone, workspaceId } = props;
  const canQuarantine = useCan("quarantine.read");
  const { hold } = email;
  if (!hold) return null;
  const reason = words.holds[hold.reason];
  const timed = { zone, name: words.header.timeName };
  const href = hrefFor(
    "emailAgent.quarantine",
    { workspaceId },
    { email: email.id },
  );
  return (
    <Banner tone="warning" icon={shieldAlertGlyph} role="status">
      <strong className="font-semibold">
        <TimedText
          line={timedLine(words.banner.heldLead, hold.at)}
          {...timed}
        />
      </strong>{" "}
      {fillTemplate(words.banner.held, { reason })}
      {canQuarantine ? (
        <BannerLink href={href}>{words.banner.openQuarantine}</BannerLink>
      ) : null}
    </Banner>
  );
}
// F3's hold banner (F3 §8): "Held in quarantine at {time}", the reason, the note that no tools ran, and "Open in quarantine".
