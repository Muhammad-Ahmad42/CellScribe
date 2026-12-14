export interface SeedAgentSetting {
  workspace: string;
  inside_domains: string[];
}

export interface SeedSender {
  id: string;
  workspace: string;
  pattern: string;
  kind: "address" | "domain";
  note: string | null;
  added_at: string;
}
export interface SeedListMember {
  address: string;
  name: string;
  added_at: string;
}

export interface SeedRecipientList {
  id: string;
  change_id: string;
  approval_id: string;
  workspace: string;
  name: string;
  created_by: string;
  approved_by: string;
  created_at: string;
  decided_at: string;
  members: SeedListMember[];
}

export interface SeedMailbox {
  id: string;
  workspace: string;
  address: string;
  state: "connected";
  state_since: string;
}
// The seed file's shapes for the email agent's settings, sender allow-list, approved recipient lists and mailboxes.
