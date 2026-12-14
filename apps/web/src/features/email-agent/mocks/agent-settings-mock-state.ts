import { appError } from "@/lib/errors";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";

import { isHostName } from "../lib/domain-rules";
import type {
  AgentSettings,
  AgentSettingsUpdate,
} from "../schemas/agent-settings-schema";
import type { FileRules, FileRulesUpdate } from "../schemas/file-rules-schema";
import type { Versioned } from "../services/agent-settings-service";
import {
  accessFor,
  etagOf,
  readableOrFail,
  writableOrFail,
} from "./agent-settings-mock-access";
import {
  agentSettingsProblems,
  failRead,
  failSave,
  resetChanged,
  variant,
} from "./agent-settings-problems";
import { agentSettingsFixtures, SEND_LABELS } from "./agent-settings.fixtures";
import { fileRulesFixtures } from "./file-rules.fixtures";

const mock = {
  agent: null as AgentSettings | null,
  fileRules: structuredClone(fileRulesFixtures.defaults),
};

const agentKeys = createMockIdempotency<Versioned<AgentSettings>>();
const ruleKeys = createMockIdempotency<Versioned<FileRules>>();

function savedAgent(): AgentSettings {
  if (mock.agent) return mock.agent;
  const chosen = variant();
  if (chosen === "agentSettingsObserve") return agentSettingsFixtures.observe;
  const held = ["agentSettingsReviewerFirst", "agentSettingsMfaRequired"];
  if (held.includes(chosen)) {
    return agentSettingsFixtures.reviewerFirst;
  }
  return agentSettingsFixtures.northRegion;
}

export function mockAgentSettings(
  workspaceId: string,
): Versioned<AgentSettings> {
  readableOrFail(workspaceId);
  failRead("agent");
  const saved = structuredClone(savedAgent());
  const data = { ...saved, ...accessFor(workspaceId, "agent_settings.manage") };
  return { data, version: etagOf(saved.version) };
}

const refused = (pointer: string) =>
  appError("validation", {
    status: 422,
    type: "/problems/validation",
    fields: { [pointer]: ["Not allowed."] },
  });

function applyRules(saved: AgentSettings, body: AgentSettingsUpdate) {
  return saved.release_rules.map((rule) => {
    const change = body.release_rules?.find(
      (each) => each.email_type === rule.email_type,
    );
    if (!change) return rule;
    if (!rule.editable) throw refused("release_rules");
    const labels =
      SEND_LABELS[rule.email_type as keyof typeof SEND_LABELS] ?? null;
    const rule_label = labels?.[change.reviewer_first ? 1 : 0];
    return {
      ...rule,
      reviewer_first: change.reviewer_first,
      rule_label: rule_label ?? rule.rule_label,
    };
  });
}

function needsFreshCheck(saved: AgentSettings, body: AgentSettingsUpdate) {
  if (variant() !== "agentSettingsMfaRequired") return false;
  return (body.release_rules ?? []).some(
    ({ email_type, reviewer_first }) =>
      !reviewer_first &&
      saved.release_rules.some(
        (rule) => rule.email_type === email_type && rule.reviewer_first,
      ),
  );
}

function nextAgent(saved: AgentSettings, body: AgentSettingsUpdate) {
  if (body.autonomy === "act_with_approval") throw refused("autonomy");
  const list = body.kpi_report_list_id
    ? saved.list_options.find(({ id }) => id === body.kpi_report_list_id)
    : saved.kpi_report_list;
  if (list === undefined) throw refused("kpi_report_list_id");
  body.inside_domains?.forEach((domain, index) => {
    if (!isHostName(domain)) throw refused(`/inside_domains/${index}`);
  });
  return {
    ...saved,
    autonomy: body.autonomy ?? saved.autonomy,
    confidence_floor_pct:
      body.confidence_floor_pct ?? saved.confidence_floor_pct,
    kpi_report_list: list,
    inside_domains: body.inside_domains ?? saved.inside_domains,
    release_rules: applyRules(saved, body),
    version: saved.version + 1,
  };
}

export function saveMockAgentSettings(
  workspaceId: string,
  body: AgentSettingsUpdate,
  key: string,
  ifMatch: string | null,
): Versioned<AgentSettings> {
  writableOrFail(workspaceId, "agent_settings.manage");
  failSave("agent");
  return agentKeys.run(key, body, () => {
    const saved = savedAgent();
    if (ifMatch !== etagOf(saved.version)) {
      throw structuredClone(agentSettingsProblems.contentChanged);
    }
    if (needsFreshCheck(saved, body)) {
      throw structuredClone(agentSettingsProblems.mfaRequired);
    }
    mock.agent = nextAgent(saved, body);
    return mockAgentSettings(workspaceId);
  });
}

export function mockFileRules(workspaceId: string): Versioned<FileRules> {
  readableOrFail(workspaceId);
  failRead("fileRules");
  const saved = structuredClone(mock.fileRules);
  const data = { ...saved, ...accessFor(workspaceId, "agent_settings.manage") };
  return { data, version: etagOf(saved.version) };
}

export function saveMockFileRules(
  workspaceId: string,
  body: FileRulesUpdate,
  key: string,
  ifMatch: string | null,
): Versioned<FileRules> {
  writableOrFail(workspaceId, "agent_settings.manage");
  failSave("fileRules");
  return ruleKeys.run(key, body, () => {
    const saved = mock.fileRules;
    if (ifMatch !== etagOf(saved.version)) {
      throw structuredClone(agentSettingsProblems.contentChanged);
    }
    const rules = saved.rules.map((rule) => {
      const sent = body.rules.find((row) => row.media_type === rule.media_type);
      return sent ? { ...rule, ...sent } : rule;
    });
    mock.fileRules = { ...saved, rules, version: saved.version + 1 };
    return mockFileRules(workspaceId);
  });
}

export function resetMockAgentSettings(): void {
  mock.agent = null;
  mock.fileRules = structuredClone(fileRulesFixtures.defaults);
  agentKeys.reset();
  ruleKeys.reset();
  resetChanged();
}
// Mock only: J10's Agent tab and attachment rules as the API holds them, saved with If-Match and a key, the variants' refusals.
