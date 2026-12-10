import { type SeedIssue, seedIssues } from "./team-workload-issues.fixtures";

const owners = new Map<string, string>();
const versions = new Map<string, number>();

const FIRST_VERSION = 3;

export function resetTeamWorkloadMemory() {
  owners.clear();
  versions.clear();
}

export const ownerOf = (issue: SeedIssue) =>
  owners.get(issue.id) ?? issue.owner;

export const versionOf = (issueId: string) =>
  versions.get(issueId) ?? FIRST_VERSION;

export function heldBy(owner: string): SeedIssue[] {
  return seedIssues
    .filter((issue) => ownerOf(issue) === owner)
    .sort((a, b) => b.hoursAgo - a.hoursAgo);
}

export function moveIssue(issueId: string, owner: string): number {
  const next = versionOf(issueId) + 1;
  owners.set(issueId, owner);
  versions.set(issueId, next);
  return next;
}

export const issueById = (issueId: string) =>
  seedIssues.find((issue) => issue.id === issueId) ?? null;
// Mock only: who holds each issue after a reassign, and each issue's triage version, kept until the page is reloaded.
