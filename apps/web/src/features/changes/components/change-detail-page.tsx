"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { InPlace } from "@/components/feedback/in-place";

import type { VerificationWords } from "../lib/verification-words";
import { ChangeDetailRead } from "./change-detail-read";

export type ChangeDetailPageProps = {
  workspaceId: string;
  changeId: string;
  page: string;
  words: VerificationWords;
  access: AccessWords;
};

const CHANGE_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function ChangeDetailPage(props: ChangeDetailPageProps) {
  const { workspaceId, changeId, access } = props;
  if (!CHANGE_ID.test(changeId)) {
    return <InPlace missing words={access} scope={{ workspaceId }} />;
  }
  return <ChangeDetailRead key={changeId} {...props} />;
}
// D10, Change verification (D10 §1 to §13): a change ID read in place of the route, or Page not found (A9) for anything else.
