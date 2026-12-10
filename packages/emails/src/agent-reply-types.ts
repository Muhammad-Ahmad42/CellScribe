import type { ReplyBlock } from "../components/reply-blocks.tsx";

export type ReplyWhy = "sender" | "list" | "sender_and_list";

export interface TopIssue {
  cell: string;
  kpi: string;
  value: number;
  unit: string;
  normal: number | null;
  impactCount: number;
  impactUnit: "failed" | "users" | "drops";
  causeFamily: string;
  confidencePct: number;
  actionTitle: string;
  noteState: "approved" | "pending";
}

export interface KpiReport {
  summary: { kind: "draft"; blocks: readonly ReplyBlock[] } | { kind: "fallback" };
  criticalCells: number;
  episodes: number;
  topIssues: readonly TopIssue[];
  health: { reported: number; expected: number };
  partial: { filesLoaded: number; filesExpected: number; day: string } | null;
  dataUsed: readonly string[];
  notChecked: readonly string[];
}

export interface AnalysisReply {
  findings: readonly ReplyBlock[];
  likelyCause: string;
  confidence: string;
  action: string;
  chart: { contentId: string; description: string } | null;
  dataUsed: readonly string[];
  notChecked: readonly string[];
}

export interface ReplyAttachment {
  name: string;
  bytes: number;
  mediaType: string;
}

interface ReplyBase {
  workspaceId: string;
  workspaceName: string;
  subject: string;
  why: ReplyWhy;
  listName: string | null;
  attachments: readonly ReplyAttachment[];
}

export type AgentReplyProps =
  | (ReplyBase & { kind: "kpi_report"; report: KpiReport; link: string })
  | (ReplyBase & { kind: "analysis_request"; analysis: AnalysisReply; link: string })
  | (ReplyBase & { kind: "complaint"; letter: readonly ReplyBlock[]; link: string })
  | (ReplyBase & { kind: "external"; letter: readonly ReplyBlock[] });
// M6 agent reply props: the reply kind, the draft's typed blocks, code's report and analysis lines, link and attachments.
