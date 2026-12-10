"use client";

import {
  type AccessWords,
  causeLine,
} from "@/components/feedback/access-words";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { circleAlertGlyph } from "@/components/ui/icons";

import type { AccessForm } from "../hooks/use-access-form";
import type { WorkspaceAccessWords } from "../lib/workspace-access-words";

type AddMemberBannerProps = {
  words: WorkspaceAccessWords["form"];
  access: AccessWords;
  choices: AccessForm;
  failed: string | null;
};

export function AddMemberBanner(props: AddMemberBannerProps) {
  const { words, access, choices, failed } = props;
  const broken = [choices.options, choices.people].find(
    (read) => read.resource.status === "error",
  );
  if (broken) {
    return (
      <Banner tone="critical" icon={circleAlertGlyph} role="alert" compact>
        <span>
          {words.choicesFailed} {causeLine(broken.resource.error, access)}
        </span>{" "}
        <Button kind="tertiary" size="sm" onClick={broken.retry}>
          {access.retry}
        </Button>
      </Banner>
    );
  }
  if (!failed) return null;
  return (
    <Banner tone="critical" icon={circleAlertGlyph} role="alert" compact>
      {failed}
    </Banner>
  );
}
// The add form's banner slot (I2 §8): the choices that failed to load with Retry, or a failed add with the choices kept.
