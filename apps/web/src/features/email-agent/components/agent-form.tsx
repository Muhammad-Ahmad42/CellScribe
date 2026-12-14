"use client";

import { useId } from "react";

import { hrefFor } from "@/lib/navigation";
import type { ResourceStore } from "@/lib/store";

import { useAgentForm } from "../hooks/use-agent-form";
import type { AgentSettingsWords } from "../lib/agent-settings-words";
import { editAccess } from "../lib/settings-access";
import type { AgentSettings } from "../schemas/agent-settings-schema";
import { AgentLevelCard } from "./agent-level-card";
import { CompanyDomainsCard } from "./company-domains-card";
import { ConfidenceCard } from "./confidence-card";
import { ReleaseRulesCard } from "./release-rules-card";
import { SettingsChangedBanner } from "./settings-changed-banner";
import { SettingsFormActions } from "./settings-form-actions";

type AgentFormProps = {
  saved: AgentSettings;
  store: ResourceStore<AgentSettings>;
  workspaceId: string;
  words: AgentSettingsWords;
};

export function AgentForm(props: AgentFormProps) {
  const { saved, words, workspaceId } = props;
  const api = useAgentForm(props);
  const reasonId = useId();
  const { allowed, reason } = editAccess(saved);
  const { control } = api.form;
  const shared = { words: words.agent, control, allowed };
  const verify = () => {
    const { pathname, search } = window.location;
    const returnTo = `${pathname}${search}`;
    window.location.assign(hrefFor("auth.signIn", {}, { returnTo }));
  };
  return (
    <form
      noValidate
      data-agent-settings-form=""
      className="flex flex-col gap-4"
      onSubmit={api.submit}
    >
      <SettingsChangedBanner
        words={words.form}
        shown={api.save.banner === "changed"}
      />
      <AgentLevelCard {...shared} reasonId={reason ? reasonId : undefined} />
      <ConfidenceCard {...shared} />
      <ReleaseRulesCard
        {...shared}
        saved={saved}
        reasonId={reason ? reasonId : undefined}
        workspaceId={workspaceId}
      />
      <CompanyDomainsCard
        {...shared}
        errors={api.form.formState.errors.domains}
        reasonId={reason ? reasonId : undefined}
        onEdited={() => api.form.clearErrors("domains")}
      />
      {reason ? (
        <span id={reasonId} hidden>
          {reason}
        </span>
      ) : null}
      <SettingsFormActions
        words={words.form}
        banner={api.save.banner}
        busy={api.save.busy}
        dirty={api.dirty}
        allowed={allowed}
        reason={reason}
        onDiscard={api.discard}
        onVerify={verify}
      />
    </form>
  );
}
// J10's Agent tab form (J10 §4): level, floor, release rules, company domains, the changed banner and actions.
