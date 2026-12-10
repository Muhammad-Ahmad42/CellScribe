import { now } from "@/lib/clock";
import { problemFixtures } from "@/lib/mock";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";

import type {
  SenderEntry,
  SenderEntryCreate,
  SenderEntryPage,
} from "../schemas/sender-entry-schema";
import { SENDERS_PAGE_SIZE } from "../services/sender-allowlist-service";
import {
  accessFor,
  readableOrFail,
  writableOrFail,
} from "./agent-settings-mock-access";
import {
  agentSettingsProblems,
  failRead,
  variant,
} from "./agent-settings-problems";
import { mockAllowedFromQuarantine } from "./quarantine-mock-state";
import { senderAllowlistFixtures } from "./sender-allowlist.fixtures";

const mock = {
  added: [] as SenderEntry[],
  removed: new Set<string>(),
  serial: 0,
  listeners: new Set<() => void>(),
};

const keys = createMockIdempotency<SenderEntry>();

const publish = () => [...mock.listeners].forEach((listener) => listener());

function base(): SenderEntry[] {
  const chosen = variant();
  if (chosen === "senderAllowlistLong") return senderAllowlistFixtures.long;
  if (chosen === "senderAllowlistEmpty") return senderAllowlistFixtures.empty;
  return senderAllowlistFixtures.northRegion;
}

function fromQuarantine(): SenderEntry[] {
  return mockAllowedFromQuarantine().map((entry) => ({
    ...entry,
    kind: entry.pattern.startsWith("@") ? "domain" : "address",
    note: null,
  }));
}

function allEntries(): SenderEntry[] {
  const seen = new Set<string>();
  return [...mock.added, ...fromQuarantine(), ...base()].filter((entry) => {
    if (seen.has(entry.pattern) || mock.removed.has(entry.id)) return false;
    seen.add(entry.pattern);
    return true;
  });
}

export function mockSenderPage(
  workspaceId: string,
  cursor: string | null,
): SenderEntryPage {
  readableOrFail(workspaceId);
  failRead("allowlist");
  const rows = allEntries();
  const from = Number(cursor ?? 0) || 0;
  const to = from + SENDERS_PAGE_SIZE;
  const { withheld_actions } = accessFor(
    workspaceId,
    "agent_settings.manage",
    "add",
  );
  return {
    data: structuredClone(rows.slice(from, to)),
    next_cursor: to < rows.length ? String(to) : null,
    withheld_actions,
  };
}

function made(body: SenderEntryCreate, by: { id: string; name: string }) {
  mock.serial += 1;
  const serial = String(mock.serial).padStart(4, "0");
  return {
    id: `019a8d55-6f70-7a8b-9c0d-2e3f4a5b${serial}`,
    pattern: body.pattern,
    kind: body.pattern.startsWith("@") ? "domain" : "address",
    note: body.note ?? null,
    added_by: by,
    added_at: new Date(now()).toISOString(),
  } satisfies SenderEntry;
}

export function addMockSender(
  workspaceId: string,
  body: SenderEntryCreate,
  key: string,
): SenderEntry {
  const member = writableOrFail(workspaceId, "agent_settings.manage");
  return keys.run(key, body, () => {
    const taken = allEntries().some(({ pattern }) => pattern === body.pattern);
    if (taken || variant() === "senderAlreadyAllowed") {
      throw structuredClone(agentSettingsProblems.senderAlreadyAllowed);
    }
    const entry = made(body, { id: member.userId, name: member.userName });
    mock.added.unshift(entry);
    publish();
    return entry;
  });
}

export function removeMockSender(workspaceId: string, entryId: string): void {
  writableOrFail(workspaceId, "agent_settings.manage");
  if (variant() === "senderRemoveFails") {
    throw structuredClone(problemFixtures.timeout);
  }
  if (!allEntries().some(({ id }) => id === entryId)) {
    throw structuredClone(agentSettingsProblems.notFound);
  }
  mock.removed.add(entryId);
  mock.added = mock.added.filter(({ id }) => id !== entryId);
  publish();
}

export function subscribeMockAllowlist(listener: () => void) {
  mock.listeners.add(listener);
  return () => mock.listeners.delete(listener);
}

export function resetMockAllowlist(): void {
  mock.added = [];
  mock.removed.clear();
  mock.serial = 0;
  keys.reset();
}
// Mock only: the allowlist as the API holds it, with F7's added senders, newest first at 50 a page; one added with its key, or removed.
