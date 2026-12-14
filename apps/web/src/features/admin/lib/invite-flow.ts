import { type AppError, needsFreshCheck } from "@/lib/errors";

import type {
  InvitationsSend,
  MembershipOptions,
} from "../schemas/invitation-schema";
import { problemOf } from "./invite-checks";
import { causeText } from "./invite-text";
import type { InviteWords } from "./invite-words";

export type RowProblem = {
  row: number;
  field: "email" | "role" | "workspaceIds";
  message: string;
};

export type SendBanner = {
  tone: "critical" | "warning";
  message: string;
  stop: "none" | "wait" | "forbidden" | "fresh";
};

const WAITING = new Set(["already_member", "invitation_waiting"]);

function placed(
  pointer: string,
  code: string | undefined,
  body: InvitationsSend,
  options: MembershipOptions | null,
): RowProblem | null {
  const [, rowText, part, indexText] = pointer.split(".");
  const row = Number(rowText);
  if (part === "role" && code === "role_not_offered") {
    return { row, field: "role", message: "roleListed" };
  }
  if (part === "email") return { row, field: "email", message: "emailFormat" };
  const id = body.invitations[row]?.workspace_ids[Number(indexText)];
  const name = options?.workspaces.find((each) => each.id === id)?.name ?? "";
  if (part === "workspace_ids" && code && WAITING.has(code)) {
    const key = code === "already_member" ? "alreadyMember" : "waiting";
    return { row, field: "email", message: problemOf(key, name) };
  }
  return null;
}

export function rowProblemsOf(
  error: AppError,
  body: InvitationsSend,
  options: MembershipOptions | null,
): RowProblem[] {
  return Object.keys(error.fields).flatMap((pointer) => {
    const found = placed(pointer, error.codes[pointer]?.[0], body, options);
    return found ? [found] : [];
  });
}

export function bannerOf(error: AppError, words: InviteWords): SendBanner {
  if (needsFreshCheck(error)) {
    return { tone: "warning", message: words.mfa, stop: "fresh" };
  }
  if (error.kind === "rate_limited") {
    return { tone: "warning", message: causeText(words, error), stop: "wait" };
  }
  if (error.kind === "permission") {
    return { tone: "critical", message: words.forbidden, stop: "forbidden" };
  }
  const timeout = error.cause === "timeout";
  const message = timeout ? words.timeout : words.sendFailed;
  return { tone: "critical", message, stop: "none" };
}
// A refused send, placed (O12 §8): the API's row errors under their rows, or the banner a time-out, 5xx, 429 or 403 shows.
